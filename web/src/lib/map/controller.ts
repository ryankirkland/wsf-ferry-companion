// PaperSoundMap: the one class that owns the imperative MapLibre surface.
// React never touches maplibregl directly - see hooks/use-map-controller.

import maplibregl, { type Map as MLMap, type Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import { DECLUTTER_ZOOM, FIT_PADDING, SOUND_BOUNDS, STALE_S } from "@/config";
import type { VesselFix } from "@/lib/data/types";
import type { Mode } from "@/lib/time/sound-time";
import { setupLayers } from "./layers";
import { PAL } from "./palettes";
import { dedupePlaceLabels, quietenPlaceLabels, recolor } from "./recolor";
import {
  addTerminalMarkers,
  LABEL_ALL_ZOOM,
  servedTerminals,
  suppressedTownNames,
} from "./terminals";
import { servedTerminalIds } from "@/lib/data/pairs-served";
import { getTerminalDims } from "@/lib/data/dims";
import { getWeather, nowRow } from "@/lib/data/weather";
import { glyphMarkup } from "@/lib/weather-glyphs";
import { type RouteDef, readHiddenRoutes, readHideOutOfService, terminalHidden } from "@/lib/map/routes";
import { vesselScaleForZoom } from "./vessels/anchor";
import { VesselMarkerPool } from "./vessels/markers";

// Below this width the expanded attribution and the boat FAB fight for
// the same bottom-left corner.

export interface ControllerOptions {
  styleUrl: string;
  ambient: boolean;
  terminalClassName: string;
  vesselClassName: string;
  onVesselClick?: (id: number) => void;
}

export type ControllerEvent = "ready" | "error";

export class PaperSoundMap {
  private map: MLMap;
  private mode: Mode = "day";
  private recolorDirty = false;
  private resizeObserver: ResizeObserver;
  private resizeTimer: number | undefined;
  private guided?: { marker: HTMLElement; fix: VesselFix };
  private focusedTerminals?: number[];
  private terminalMarkers: Marker[] = [];
  // Stored preference read once at construction; the panel updates it
  // live via setHiddenRoutes. Ambient reads the same store - no panel,
  // same filter.
  private hiddenRoutes: ReadonlySet<string> = readHiddenRoutes();
  private hideOutOfService = readHideOutOfService();
  private weatherTimer?: number;
  private beta = false;
  private fastPool: VesselMarkerPool | null = null;
  private vesselPool: VesselMarkerPool | null = null;
  private pendingFleet: VesselFix[] | null = null;
  private reducedMotion: MediaQueryList;
  private listeners: Record<string, Set<(detail?: unknown) => void>> = {};
  private destroyed = false;
  private tileErrorTimes: number[] = [];

  constructor(container: HTMLElement, opts: ControllerOptions) {
    this.map = new maplibregl.Map({
      container,
      style: opts.styleUrl,
      center: [-122.48, 47.685],
      zoom: 10.35,
      // Full zoom-out is the whole Sound, not the whole planet: the
      // label system (staggered triangle included) is designed to stay
      // legible down to exactly this floor, and a world view serves no
      // ferry rider (owner's 2026-08-20 walk: Fauntleroy/Vashon/
      // Southworth must survive full zoom-out).
      minZoom: 8,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: true },
    });
    this.map.touchZoomRotate.disableRotation();

    // MapLibre opens the compact attribution by default, laying credit
    // lines along the bottom edge. Collapse it to the "i" at every width
    // (owner's walk, 2026-08-19): the credits stay one tap away, which is
    // what compact mode is for, and the bottom edge belongs to the map.
    this.map.once("load", () => {
      container
        .querySelector(".maplibregl-ctrl-attrib")
        ?.classList.remove("maplibregl-compact-show");
    });

    // Ambient used to disable every interaction handler ("inert wall
    // display") - the owner's walk found that surprising rather than calm
    // (2026-08-19). The map now pans and zooms everywhere; ambient keeps
    // its 24 h guarantees, and the daily reload / visibility refit still
    // recenter a wandered wall display.

    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    this.map.on("load", () => {
      try {
        setupLayers(this.map);
        const matched = quietenPlaceLabels(this.map);
        if (process.env.NODE_ENV !== "production" && matched === 0) {
          console.warn("place-label layers matched 0 - style fork changed?");
        }
        // Terminals arrive with the dim: async, so the map is interactive
        // first and a dim outage costs labels, never the map.
        void Promise.all([getTerminalDims(), servedTerminalIds()])
          .then(([dims, servedIds]) => {
            if (this.destroyed) return;
            const terminals = servedTerminals([...dims.values()], servedIds);
            this.terminalMarkers = addTerminalMarkers(
              this.map,
              opts.terminalClassName,
              terminals,
            );
            dedupePlaceLabels(this.map, suppressedTownNames(terminals));
            this.applyTerminalRouteFilter();
            this.arrangeFerries();
            if (this.focusedTerminals) this.fitSound();
            this.syncLabelZoom();
            // Weather chips ride the terminal markers; refreshed on the
            // contract's cadence. Weather failing to load costs chips,
            // never the map.
            void this.syncWeather();
            this.weatherTimer = window.setInterval(() => void this.syncWeather(), 10 * 60_000);
          })
          .catch(() => undefined);
        const markerOptions = {
          vesselClassName: opts.vesselClassName,
          reducedMotion: () => this.reducedMotion.matches,
          onClick: opts.ambient ? undefined : opts.onVesselClick,
        };
        this.vesselPool = new VesselMarkerPool(this.map, markerOptions);
        this.fastPool = new VesselMarkerPool(this.map, markerOptions);
        this.fastPool.setHiddenRoutes(this.hiddenRoutes);
        this.vesselPool.setHiddenRoutes(this.hiddenRoutes);
        this.vesselPool.setHideOutOfService(this.hideOutOfService);
        if (this.pendingFleet) {
          this.vesselPool.applySnapshot(this.pendingFleet);
          this.pendingFleet = null;
        }
        recolor(this.map, PAL[this.mode]);
        this.fitSound();
        this.emit("ready");
      } catch (err) {
        this.emit("error", { fatal: true, err });
      }
    });

    // ONE permanent idle listener + a dirty flag (the prototype re-registered
    // once("idle") per setMode - a leak under React). styledata also wipes
    // paints (tile settling, style reloads), so it re-arms the flag.
    this.map.on("zoom", () => this.syncLabelZoom());

    this.map.on("styledata", () => {
      this.recolorDirty = true;
    });
    this.map.on("idle", () => {
      if (this.recolorDirty) {
        this.recolorDirty = false;
        recolor(this.map, PAL[this.mode]);
      }
    });

    this.map.on("error", (e) => {
      const fatal = !this.map.isStyleLoaded() && !this.map.getStyle();
      if (fatal) {
        this.emit("error", { fatal: true, err: e.error });
        return;
      }
      // Rolling 60 s window; persistent tile trouble surfaces once.
      const now = Date.now();
      this.tileErrorTimes = this.tileErrorTimes.filter((t) => now - t < 60_000);
      this.tileErrorTimes.push(now);
      if (this.tileErrorTimes.length === 8) this.emit("error", { fatal: false, err: e.error });
      if (process.env.NODE_ENV !== "production") console.warn("map error:", e.error);
    });

    // Let gestures finish before recovering a lost tour marker. Preserve
    // the chosen zoom and leave ordinary map exploration alone.
    this.map.on("moveend", () => {
      if (!this.guided || document.querySelector('[data-testid="vessel-card"]')) return;
      const { lon, lat } = this.guided.fix;
      const { x, y } = this.map.project([lon, lat]);
      const { clientWidth: w, clientHeight: h } = container;
      if (w > 120 && h > 120 && (x < 56 || y < 40 || x > w - 56 || y > h - 40)) {
        this.map.easeTo({ center: [lon, lat], duration: 350 });
      }
    });
    // MapLibre can coalesce wheel deltas into zoom frames without an originalEvent.
    const teach = (detail: string) => {
      if (container.dataset.lesson) container.dispatchEvent(new CustomEvent("tour-gesture", { bubbles: true, detail }));
    };
    this.map.on("wheel", ({ originalEvent }) => {
      if (originalEvent.deltaY) teach(originalEvent.deltaY < 0 ? "in" : "out");
    });
    let previousZoom = this.map.getZoom();
    this.map.on("dragstart", () => {
      teach("drag");
    });
    this.map.on("zoom", event => {
      const zoom = this.map.getZoom();
      if (container.dataset.lesson && event.originalEvent && Math.abs(zoom - previousZoom) > 0.001) {
        teach(zoom > previousZoom ? "in" : "out");
      }
      previousZoom = zoom;
      this.syncZoomPresentation();
    });
    this.syncZoomPresentation();

    // The canvas can be born tiny (hidden/small panel) - re-measure on
    // resize and on visibility regain.
    this.resizeObserver = new ResizeObserver(() => {
      window.clearTimeout(this.resizeTimer);
      this.resizeTimer = window.setTimeout(() => {
        this.map.resize();
        this.fitSound();
      }, 120);
    });
    this.resizeObserver.observe(container);
    document.addEventListener("visibilitychange", this.onVisibility);

    if (process.env.NODE_ENV !== "production") {
      (window as unknown as Record<string, unknown>)._psMap = this.map;
    }
  }

  private onVisibility = () => {
    if (!document.hidden && !this.destroyed) {
      this.fastPool?.snapAll();
      this.vesselPool?.snapAll(); // rAF was suspended; resync instantly
      this.map.resize();
      this.fitSound();
    }
  };

  private arrangeFerries(): void {
    if (this.vesselPool) this.fastPool?.separateFrom(this.vesselPool, this.terminalMarkers);
  }

  // Separate clocks keep Kitsap refreshes from restarting WSF glides
  // or counting as another missed WSF snapshot.
  applyFastFerries(vessels: VesselFix[]): void {
    this.fastPool?.applySnapshot(vessels);
    this.arrangeFerries();
  }

  applySnapshot(vessels: VesselFix[]): void {
    if (this.vesselPool) this.vesselPool.applySnapshot(vessels);
    else this.pendingFleet = vessels;
    this.arrangeFerries();
  }

  /** Route filter (owner's ask: "the others become noise"): hidden
   *  routes' boats and their exclusive terminals stop rendering via the
   *  route-off class - pool bookkeeping and marker DOM stay intact, so
   *  toggling is instant and reversible. Applies to ambient too: a wall
   *  display of YOUR routes is the point. */
  setKitsapEnabled(enabled: boolean): void {
    if (this.beta === enabled) return;
    this.beta = enabled;
    this.applyTerminalRouteFilter();
  }

  setHiddenRoutes(hidden: ReadonlySet<string>): void {
    this.hiddenRoutes = hidden;
    this.fastPool?.setHiddenRoutes(hidden);
    this.vesselPool?.setHiddenRoutes(hidden);
    this.applyTerminalRouteFilter();
    this.arrangeFerries();
  }

  // Use a real, visible marker. Keep the same boat across polls and
  // leave the camera alone while the rider pans or zooms.
  guideBoat(route?: RouteDef, fleet?: VesselFix[]): void {
    if (!route && !this.guided) return;
    const boats = route && fleet?.filter(v => v.insvc && v.routes.includes(route.abbrev)
      && v.age_s <= STALE_S && (v.state === "underway" || v.state === "docked"));
    const current = boats?.find(v => v.id === this.guided?.fix.id);
    if (current && this.guided && this.guided.marker.getClientRects().length) {
      this.guided.fix = current;
      return;
    }
    if (this.guided) {
      delete this.guided.marker.dataset.guide;
      this.guided = undefined;
      if (!route) this.fitSound();
    }
    const fix = boats?.find(v => v.state === "underway") ?? boats?.[0];
    if (!fix) return;
    const marker = this.map.getContainer().querySelector<HTMLElement>(`[data-vessel="${fix.id}"]`);
    if (!marker?.getClientRects().length) return;
    this.guided = { marker, fix };
    marker.dataset.guide = "map";
    this.map.easeTo({ center: [fix.lon, fix.lat], zoom: 11, duration: 550 });
  }

  // The walkthrough temporarily isolates assigned boats. It must never
  // change the rider's independent out-of-service preference.
  previewRoute(route?: RouteDef): void {
    if (this.focusedTerminals === route?.terminals) return;
    this.focusedTerminals = route?.terminals;
    this.vesselPool?.setHiddenRoutes(this.hiddenRoutes, route?.abbrev);
    this.fitSound();
  }

  setHideOutOfService(hide: boolean): void {
    this.hideOutOfService = hide;
    // Only WSF publishes service status. A missing GTFS assignment is inconclusive.
    this.vesselPool?.setHideOutOfService(hide);
    this.arrangeFerries();
  }

  private applyTerminalRouteFilter(): void {
    for (const marker of this.terminalMarkers) {
      const el = marker.getElement();
      const id = Number(el.dataset.terminal);
      el.classList.toggle("route-off", terminalHidden(id, this.hiddenRoutes, this.beta));
    }
  }

  /** Minor terminals name themselves only when there is room for the
   *  names; the dots never leave. */
  private syncLabelZoom(): void {
    this.map.getContainer().classList.toggle("labels-far", this.map.getZoom() < LABEL_ALL_ZOOM);
  }

  /** Vessel presentation follows the zoom: label declutter below
   *  DECLUTTER_ZOOM, and the continuous boat scale (--vm-scale, consumed
   *  by the .vm CSS) so boats grow as the rider leans in instead of
   *  shrinking against the scenery. */
  private syncZoomPresentation(): void {
    const zoom = this.map.getZoom();
    const el = this.map.getContainer();
    el.classList.toggle("z-lo", zoom < DECLUTTER_ZOOM);
    el.style.setProperty("--vm-scale", vesselScaleForZoom(zoom).toFixed(3));
    this.arrangeFerries();
  }

  fitSound(): void {
    if (this.guided) {
      const { lon, lat } = this.guided.fix;
      this.map.jumpTo({ center: [lon, lat], zoom: 11 });
      return;
    }
    // Use the same terminal positions as the markers, including after
    // rotation or a late terminal response. Leave room for the tour and dock.
    const ids = this.focusedTerminals;
    if (ids) {
      const points = this.terminalMarkers.filter(m => ids.includes(Number(m.getElement().dataset.terminal)));
      if (points.length >= 2) {
        const bounds = new maplibregl.LngLatBounds();
        for (const point of points) bounds.extend(point.getLngLat());
        const vertical = Math.min(136, Math.floor(this.map.getContainer().clientHeight * .32));
        this.map.fitBounds(bounds, {
          padding: { top: vertical, bottom: vertical, left: 80, right: 80 }, maxZoom: 12, duration: 0,
        });
        return;
      }
    }
    this.map.fitBounds(SOUND_BOUNDS, { padding: FIT_PADDING, duration: 0 });
  }

  setMode(mode: Mode): void {
    this.mode = mode;
    recolor(this.map, PAL[mode]);
    this.recolorDirty = true; // idle handler re-applies after paint churn
  }

  getMap(): MLMap {
    return this.map;
  }

  on(event: ControllerEvent, cb: (detail?: unknown) => void): () => void {
    (this.listeners[event] ??= new Set()).add(cb);
    return () => this.listeners[event]?.delete(cb);
  }

  private emit(event: ControllerEvent, detail?: unknown): void {
    this.listeners[event]?.forEach((cb) => cb(detail));
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.resizeObserver.disconnect();
    window.clearTimeout(this.resizeTimer);
    window.clearInterval(this.weatherTimer);
    this.fastPool?.destroy();
    this.vesselPool?.destroy();
    this.terminalMarkers.forEach((m) => m.remove());
    this.listeners = {};
    this.map.remove();
  }

  /** Icon + temperature beside each terminal name (owner's pick from the
   *  density options). Chips follow the label's own declutter rules via
   *  CSS; missing weather removes the chip, never fakes one. */
  private async syncWeather(): Promise<void> {
    const doc = await getWeather();
    if (this.destroyed) return;
    for (const marker of this.terminalMarkers) {
      const el = marker.getElement();
      const t = doc?.terminals[el.dataset.terminal ?? ""];
      const row = nowRow(t);
      let chip = el.querySelector<HTMLElement>(".wx");
      if (!row) {
        chip?.remove();
        continue;
      }
      if (!chip) {
        chip = document.createElement("em");
        chip.className = "wx";
        el.prepend(chip); // top of the stack: chip over name over dot
      }
      // The glyph is ours (a lookup into a static table - see
      // weather-glyphs.ts), so it may be markup. The temperature is NWS's
      // raw JSON value and must not be: `!== null` alone lets a string
      // through, and a string is markup. Build it as text.
      chip.replaceChildren();
      chip.insertAdjacentHTML("afterbegin", glyphMarkup(row[2], 26));
      if (Number.isFinite(Number(row[1]))) {
        const temp = document.createElement("b");
        temp.textContent = `${Number(row[1])}°`;
        chip.append(temp);
      }
    }
  }
}
