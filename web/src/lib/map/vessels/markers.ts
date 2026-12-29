// VesselMarkerPool: DOM reuse keyed by vessel id, text updated only on
// change, one-snapshot grace before removal, glide interpolation toward
// each new fix. Stale vessels freeze at their last position - never
// plotted as live (PRD acceptance criterion), independently re-derived
// from age_s even if upstream disagrees.

import { fastFerryById } from "@/lib/data/fast-ferries";
import { vesselProfile } from "@/lib/data/vessel-profile";
import maplibregl, { type Map as MLMap, type Marker } from "maplibre-gl";
import { STALE_S } from "@/config";
import type { VesselFix, VesselState } from "@/lib/data/types";
import { asOf, soundClock } from "@/lib/time/sound-time";
import { departureLateMinutes } from "@/lib/vessel-timing";
import { planMooredLabels } from "./cluster";
import { getTerminalDims, getVesselDims } from "@/lib/data/dims";
import { VESSEL_ANCHOR_PX, vesselScaleForZoom } from "./anchor";
import { classIcon, classSvg, REFERENCE_FEET } from "./class-icons";
import { GlideLoop } from "./interpolate";
import { vesselHidden } from "@/lib/map/routes";

const MOVING_KN = 0.5; // docked boats drift 0.1-0.4 kn with noisy headings

interface Handle {
  marker: Marker;
  el: HTMLElement;
  nameEl: HTMLElement;
  routeEl: HTMLElement;
  depEl: HTMLElement;
  leftEl: HTMLElement;
  lateEl: HTMLElement;
  arrEl: HTMLElement;
  etaEl: HTMLElement;
  stateEl: HTMLElement;
  fix: VesselFix;
  lastState?: VesselState;
  flip: boolean;
  lat: number;
  lon: number;
  missedSnapshots: number;
  /** Last known route abbrevs - lets a filter change re-apply without
   *  waiting for the next snapshot. */
  routes: string[];
  /** Last known in-service flag, same reason. */
  insvc: boolean;
}

export interface MarkerPoolOptions {
  vesselClassName: string;
  reducedMotion: () => boolean;
  onClick?: (id: number) => void;
}

interface ClassInfo {
  klass: string;
  drawing: string | null;
}

export class VesselMarkerPool {
  private handles = new Map<number, Handle>();
  private glides: GlideLoop;
  private lastSnapshotAt: number | null = null;
  private preview?: string;
  private hiddenRoutes: ReadonlySet<string> = new Set();
  private hideOutOfService = false;
  // VesselID -> class info. Dims usually resolve after the first fleet
  // snapshot, so markers born before then get retrofitted.
  private classes = new Map<number, ClassInfo>();
  private terminalNames = new Map<number, string>();

  constructor(
    private map: MLMap,
    private opts: MarkerPoolOptions,
  ) {
    void getVesselDims()
      .then((dims) => {
        dims.forEach((d) => this.classes.set(d.id, { klass: d.class, drawing: d.drawing }));
        this.handles.forEach((h, id) => {
          if (!h.el.dataset.vesselClass) this.applyClassIcon(h.el, id);
        });
      })
      .catch(() => undefined); // fallback icons are fine without dims

    // Terminal names for the "-> Seattle ~5:15" status label; until they
    // resolve the label falls back to the bare arrival time.
    void getTerminalDims()
      .then((terms) => {
        terms.forEach((t) => this.terminalNames.set(t.id, t.name));
        this.handles.forEach((h) => this.updateTip(h, h.fix, h.lastState ?? h.fix.state));
      })
      .catch(() => undefined);

    this.glides = new GlideLoop((id, lat, lon) => {
      const h = this.handles.get(id);
      if (h) {
        h.lat = lat;
        h.lon = lon;
        h.marker.setLngLat([lon, lat]);
      }
    });
  }

  applySnapshot(vessels: VesselFix[]): void {
    const now = performance.now();
    const gap = this.lastSnapshotAt ? Math.min(now - this.lastSnapshotAt, 20_000) : 0;
    this.lastSnapshotAt = now;
    const seen = new Set<number>();
    const labels = planMooredLabels(vessels);

    for (const fix of vessels) {
      seen.add(fix.id);
      const state: VesselState = fix.age_s > STALE_S ? "stale" : fix.state;
      let handle = this.handles.get(fix.id);
      if (!handle) {
        handle = this.create(fix);
        this.handles.set(fix.id, handle);
      }
      handle.missedSnapshots = 0;
      this.updateState(handle, fix, state, labels.hidden.has(fix.id), labels.companions.get(fix.id) ?? 0);

      if (!fix.fast && state === "stale") {
        this.glides.cancel(fix.id); // frozen at last position, never live
        continue;
      }
      if (gap > 0 && !fix.fast && !this.opts.reducedMotion() && state === "underway") {
        this.glides.set(fix.id, {
          fromLat: handle.lat,
          fromLon: handle.lon,
          toLat: fix.lat,
          toLon: fix.lon,
          start: now,
          duration: gap,
        });
      } else {
        this.glides.cancel(fix.id);
        handle.lat = fix.lat;
        handle.lon = fix.lon;
        handle.marker.setLngLat([fix.lon, fix.lat]);
      }
    }

    // One snapshot of grace for transient upstream omissions.
    for (const [id, handle] of this.handles) {
      if (seen.has(id)) continue;
      handle.missedSnapshots += 1;
      if (handle.fix.fast || handle.missedSnapshots > 1) {
        this.glides.cancel(id);
        handle.marker.remove();
        this.handles.delete(id);
      }
    }
  }

  // Adjacent berths can project to the same pixel at Sound scale. Keep
  // the reported coordinate at the end of a short leader, with each boat
  // tappable. Release the offset as soon as there is room at higher zoom.
  separateFrom(wsf: VesselMarkerPool, terminals: readonly Marker[]): void {
    if (!this.handles.size) return;
    const scale = vesselScaleForZoom(this.map.getZoom());
    const occupied: { x: number; y: number; halfWidth: number }[] = [];
    const spacing = Math.max(30, 17 * scale);
    const place = (h: Handle, movable: boolean) => {
      if (h.el.matches(".svc-off, .route-off")) return;
      const { x, y } = this.map.project([h.fix.lon, h.fix.lat]);
      const halfWidth = parseFloat(h.el.style.width) * scale / 2;
      let dx = 0, dy = 0;
      if (movable) {
        for (let step = 0; step < 12; step++) {
          if (!occupied.some(p => Math.abs(x + dx - p.x) < p.halfWidth + halfWidth + 4 &&
            Math.abs(y + dy - p.y) < spacing - 1)) break;
          dx = (step % 2 ? 1 : -1) * Math.max(24, 26 * scale);
          dy = (step % 4 >= 2 ? 1 : -1) * (1 + Math.floor(step / 4)) * spacing;
        }
        if (h.marker.getOffset().y !== dy || h.marker.getOffset().x !== dx) {
          h.marker.setOffset([dx, dy]);
          h.el.classList.toggle("offset", dy !== 0);
          h.el.style.setProperty("--leader-length", Math.hypot(dx, dy) + "px");
          h.el.style.setProperty("--leader-angle", Math.atan2(-dy, -dx) + "rad");
        }
      }
      occupied.push({ x: x + dx, y: y + dy, halfWidth });
    };
    // A terminal dot can otherwise cover a stationary boat at its berth.
    for (const terminal of terminals) {
      if (terminal.getElement().classList.contains("route-off")) continue;
      const { x, y } = this.map.project(terminal.getLngLat());
      occupied.push({ x, y, halfWidth: 6 });
    }
    wsf.handles.forEach(h => place(h, false));
    for (const h of [...this.handles.values()].sort((a, b) => b.fix.id - a.fix.id)) place(h, true);
  }

  snapAll(): void {
    this.glides.snapAll();
  }

  /** Route filter: hidden boats keep their handles (glide state, DOM
   *  reuse) and simply stop rendering - a filter toggle must not churn
   *  the pool's bookkeeping. */
  private hidden(routes: string[]) {
    return this.preview ? !routes.includes(this.preview) : vesselHidden(routes, this.hiddenRoutes);
  }

  setHiddenRoutes(hidden: ReadonlySet<string>, preview?: string): void {
    this.preview = preview;
    this.hiddenRoutes = hidden;
    for (const h of this.handles.values()) {
      h.el.classList.toggle("route-off", this.hidden(h.routes));
    }
  }

  /** Out-of-service toggle: tied-up boats (insvc false, yard included)
   *  report no routes, so the route filter can never reach them. */
  setHideOutOfService(hide: boolean): void {
    this.hideOutOfService = hide;
    for (const h of this.handles.values()) {
      h.el.classList.toggle("svc-off", hide && !h.insvc);
    }
  }

  destroy(): void {
    this.glides.stop();
    this.handles.forEach((h) => h.marker.remove());
    this.handles.clear();
  }

  get size(): number {
    return this.handles.size;
  }

  private applyClassIcon(el: HTMLElement, id: number): void {
    const fast = fastFerryById.get(id);
    if (fast) {
      el.dataset.vesselClass = fast.design;
      el.dataset.operator = "kitsap";
      // A 72-foot boat at WSF scale would be just 11 px. Keep size
      // differences visible within a narrower range for passenger boats.
      el.style.width = `${Math.round(24 + fast.lengthFt * 0.16)}px`;
      const image = document.createElement("img");
      image.alt = "";
      image.draggable = false;
      image.src = fast.profile;
      image.onerror = () => { image.onerror = null; image.src = "/kitsap/fast-ferry.svg"; };
      el.querySelector(".boat")!.replaceChildren(image);
      return;
    }
    const info = this.classes.get(id);
    const icon = classIcon(info?.klass);
    if (info?.klass) el.dataset.vesselClass = info.klass;
    // Real relative lengths: a 460' Jumbo Mark II reads wider than a 274'
    // Kwa-di Tabil at the same zoom (VESSEL_ANCHOR_PX on the longest class).
    el.style.width = `${((VESSEL_ANCHOR_PX * icon.feet) / REFERENCE_FEET).toFixed(1)}px`;
    const slot = el.querySelector<HTMLElement>(".boat");
    if (!slot) return;
    // Preserve a visible marker if the class is unknown or its SVG fails.
    const profile = info && vesselProfile(info.drawing);
    if (profile) {
      const img = document.createElement("img");
      img.src = profile.src;
      img.width = profile.width;
      img.height = profile.height;
      img.alt = "";
      img.draggable = false;
      img.addEventListener("error", () => {
        slot.innerHTML = classSvg(icon);
      });
      slot.replaceChildren(img);
    } else {
      slot.innerHTML = classSvg(icon);
    }
  }

  private create(fix: VesselFix): Handle {
    const el = document.createElement("div");
    el.className = this.opts.vesselClassName;
    el.dataset.vessel = String(fix.id);
    // Route timing lives inside a hover tip. Click still opens the full
    // card; touch has no hover and goes straight there.
    el.innerHTML = `<div class="boat"></div><div class="wake"></div><div class="tip"><div class="nm"></div><div class="tipRoute"><div class="tipEndpoint"><div class="tipPlace dep"></div><div class="tipWhen left"></div><div class="tipLate"></div></div><div class="tipArrow">→</div><div class="tipEndpoint tipDestination"><div class="tipPlace arr"></div><div class="tipWhen eta"></div></div></div><div class="st"></div></div>`;
    this.applyClassIcon(el, fix.id);
    const nameEl = el.querySelector<HTMLElement>(".nm")!;
    const routeEl = el.querySelector<HTMLElement>(".tipRoute")!;
    const depEl = el.querySelector<HTMLElement>(".dep")!;
    const leftEl = el.querySelector<HTMLElement>(".left")!;
    const lateEl = el.querySelector<HTMLElement>(".tipLate")!;
    const arrEl = el.querySelector<HTMLElement>(".arr")!;
    const etaEl = el.querySelector<HTMLElement>(".eta")!;
    const stateEl = el.querySelector<HTMLElement>(".st")!;
    nameEl.textContent = fix.name;

    if (this.opts.onClick) {
      el.setAttribute("aria-label", "View ferry " + fix.name);
      el.tabIndex = 0;
      el.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          el.click();
        }
      });
      el.style.pointerEvents = "auto";
      el.style.cursor = "pointer";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        this.opts.onClick?.(fix.id);
      });
    }

    const marker = new maplibregl.Marker({ element: el, anchor: "center" })
      .setLngLat([fix.lon, fix.lat])
      .addTo(this.map);
    return {
      marker,
      el,
      nameEl,
      routeEl,
      depEl,
      leftEl,
      lateEl,
      arrEl,
      etaEl,
      stateEl,
      fix,
      flip: false,
      lat: fix.lat,
      lon: fix.lon,
      missedSnapshots: 0,
      routes: fix.routes,
      insvc: fix.insvc,
    };
  }

  private updateState(
    handle: Handle,
    fix: VesselFix,
    state: VesselState,
    labelHidden: boolean,
    companions: number,
  ): void {
    handle.el.classList.toggle("lbl-off", labelHidden);
    handle.fix = fix;
    handle.routes = fix.routes;
    handle.insvc = fix.insvc;
    handle.el.classList.toggle("route-off", this.hidden(fix.routes));
    handle.el.classList.toggle("svc-off", this.hideOutOfService && !fix.insvc);
    const nameText = companions > 0 && !fix.fast ? `${fix.name} +${companions}` : fix.name + (fix.fast ? " (beta)" : "");
    if (nameText !== handle.nameEl.textContent) handle.nameEl.textContent = nameText;

    if (handle.lastState !== state) {
      handle.el.classList.toggle("moving", state === "underway" && fix.speed >= MOVING_KN);
      handle.el.classList.toggle("muted", state === "yard");
      handle.el.classList.toggle("stale", state === "stale");
      handle.lastState = state;
    }

    // Flip only with real way on - docked headings are dock-orientation noise.
    if (fix.speed >= MOVING_KN && fix.fast?.heading !== null) {
      const flip = fix.heading > 180; // westbound; sprite faces east
      if (flip !== handle.flip) {
        handle.flip = flip;
        handle.el.classList.toggle("flip", flip);
      }
    }

    this.updateTip(handle, fix, state);
  }

  private updateTip(handle: Handle, fix: VesselFix, state: VesselState): void {
    if (fix.fast) {
      const { service, inferred, speed, at } = fix.fast;
      const direction = state === "stale" ? undefined : service ?? inferred;
      handle.routeEl.hidden = !direction;
      this.setText(handle.depEl, direction?.depName ?? "");
      this.setText(handle.arrEl, direction?.arrName ?? "");
      const motion = speed === null ? "Speed unknown" : speed < 1 ? "Stationary" : speed + " kn";
      this.setText(handle.stateEl, "Fast Ferry (beta) · " + (direction ? service ? "Confirmed · " : "Inferred · " : "") +
        (state === "stale" ? asOf(new Date(at * 1000)) : motion));
      return;
    }
    const arr = fix.arr != null ? (this.terminalNames.get(fix.arr) ?? `Terminal ${fix.arr}`) : null;
    handle.routeEl.hidden = arr === null;
    this.setText(handle.depEl, this.terminalNames.get(fix.dep) ?? `Terminal ${fix.dep}`);
    this.setText(handle.arrEl, arr ?? "");
    this.setText(handle.leftEl, fix.left ? `Left at ${soundClock(new Date(fix.left))}` : "");
    this.setText(handle.etaEl, fix.eta ? `Est. arrival ${soundClock(new Date(fix.eta))}` : "");
    const lateMin = departureLateMinutes(fix);
    this.setText(handle.lateEl, lateMin === null ? "" : `${lateMin} min late`);

    let stateText = "";
    if (state === "stale") stateText = asOf(new Date(Date.now() - fix.age_s * 1000));
    if (state === "yard") stateText = "Resting";
    if (state === "docked") stateText = "At dock";
    this.setText(handle.stateEl, stateText);
  }

  private setText(el: HTMLElement, text: string): void {
    if (el.textContent !== text) el.textContent = text;
  }
}
