"use client";

import { useKitsap } from "@/hooks/use-kitsap";
import { useEffect, useRef } from "react";
import { STALE_S } from "@/config";
import { LoadingVeil } from "@/components/chrome/LoadingVeil";
import { useRouteTour } from "./chrome/RouteTour";
import { routeForPair } from "@/lib/map/routes";
import { PAIRS } from "@/lib/trip/pairs";
import { RoutePanel } from "@/components/RoutePanel";
import { StalenessBanner } from "@/components/chrome/StalenessBanner";
import { useMapController } from "@/hooks/use-map-controller";
import type { VesselFix } from "@/lib/data/types";
import type { FleetUpdate } from "@/lib/data/fleet-poller";
import type { Mode } from "@/lib/time/sound-time";
import styles from "./map.module.css";

export function MapView({
  mode,
  fast,
  fleet,
  ambient = false,
  onVesselClick,
  onLoadingChange,
}: {
  mode: Mode;
  fast: VesselFix[];
  fleet: FleetUpdate;
  ambient?: boolean;
  onLoadingChange?: (loading: boolean) => void;
  onVesselClick?: (id: number) => void;
}) {
  const tour = useRouteTour();
  const beta = !!useKitsap();
  const containerRef = useRef<HTMLDivElement>(null);
  const { controllerRef, state, retry } = useMapController(
    containerRef,
    mode,
    ambient,
    styles.term!,
    styles.vm!,
    onVesselClick,
  );

  useEffect(() => {
    if (fleet.snapshot) controllerRef.current?.applySnapshot(fleet.snapshot.vessels);
  }, [fleet.snapshot, state.ready, controllerRef]);

  useEffect(() => {
    if (state.ready) {
      controllerRef.current?.setKitsapEnabled(beta);
      controllerRef.current?.applyFastFerries(fast);
    }
  }, [beta, fast, state.ready, controllerRef]);

  const preview = tour?.step === "routes" && tour.result ? routeForPair(PAIRS[tour.slug]!) : undefined;
  useEffect(() => {
    if (state.ready) controllerRef.current?.previewRoute(preview);
  }, [controllerRef, preview, state.ready]);

  const hasPreview = preview && fleet.feedState === "live" && fleet.snapshot?.vessels.some(v =>
    v.insvc && v.routes.includes(preview.abbrev) && v.age_s <= STALE_S && (v.state === "underway" || v.state === "docked"));
  const guideRoute = tour?.step === "map" ? routeForPair(PAIRS[tour.slug]!) : undefined;
  useEffect(() => {
    if (!state.ready) return;
    controllerRef.current?.guideBoat(guideRoute, fleet.feedState === "live" ? fleet.snapshot?.vessels : undefined);
  }, [controllerRef, state.ready, guideRoute, fleet.feedState, fleet.snapshot]);

  // The live page owns a persistent loader. Ambient mounts this view directly.
  useEffect(() => {
    onLoadingChange?.(!state.ready && !state.failed);
  }, [onLoadingChange, state.ready, state.failed]);

  return (
    <div className={styles.wrap}>
      <div ref={containerRef} className={styles.map} data-testid="map-container" data-ready={state.ready || undefined}
        data-lesson={tour?.step === "map" || undefined} data-filtered={hasPreview || undefined} />
      {(!onLoadingChange || state.failed) && (
        <LoadingVeil gone={state.ready && !state.failed} failed={state.failed} onRetry={retry} />
      )}
      {state.ready && <StalenessBanner feedState={fleet.feedState} lastGoodAt={fleet.lastGoodAt} />}
      {state.ready && !ambient && (
        <RoutePanel
          fast={fast}
          noBoat={!!preview && !hasPreview}
          key={tour?.step === "routes" || tour?.step === "map" ? "tour" : "normal"}
          tourSlug={tour?.step === "routes" || tour?.step === "map" ? tour.slug : undefined}
          onChange={(hidden) => controllerRef.current?.setHiddenRoutes(hidden)}
          onOosChange={(hide) => controllerRef.current?.setHideOutOfService(hide)}
        />
      )}
      {state.degraded && (
        <p className={styles.degraded}>Having trouble drawing the Sound - still trying.</p>
      )}
    </div>
  );
}
