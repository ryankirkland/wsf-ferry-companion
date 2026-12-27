"use client";

import { useEffect, useRef, useState } from "react";
import type { PairFares } from "@/lib/trip/types";
import { commonFares, fareAmount } from "@/lib/trip/fare-options";
import { FareEstimate } from "./FareEstimate";
import styles from "./fares.module.css";

export function FaresPanel({ fares, viewDate, route, driving, onClose }: {
  fares: PairFares;
  viewDate: string;
  route: string;
  driving: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [direction, setDirection] = useState<"one_way" | "round_trip">("one_way");
  const [view, setView] = useState<"common" | "estimate" | "all">("common");
  const items = fares[direction];
  const common = commonFares(items, driving);
  const canExpand = common.length > 0 && common.length < items.length;
  const shown = view === "all" || !canExpand ? items : common;
  const canEstimate = common.some((f) => f.id === 1) &&
    (!driving || common.some((f) => f.id === 178 || f.id === 168));
  const retrieved = fares.retrieved_at.slice(0, 10);

  useEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    return () => panel.close();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} data-testid="fares-panel"
      aria-labelledby="fare-title"
      onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <div className={styles.sheet}>
        <header>
          <div>
            <h2 id="fare-title">Fares</h2>
            <p>{route}</p>
          </div>
          <button className={styles.done} onClick={() => dialog.current?.close()}>Done</button>
        </header>
        <div className={styles.content}>
          <div className={styles.toggle} role="group" aria-label="Fare direction">
            {(["one_way", "round_trip"] as const).map((key) => (
              <button key={key} aria-pressed={direction === key} onClick={() => {
                setDirection(key);
                if (view === "all") setView("common");
              }}>
                {key === "one_way" ? "One-way" : "Round trip"}
              </button>
            ))}
          </div>
          {viewDate !== fares.trip_date && (
            <p className={styles.warning}>Prices are for {fares.trip_date}. They may differ on your travel date.</p>
          )}
          {(canEstimate || canExpand) && (
            <div className={styles.actions}>
              {canEstimate && (
                <button className={styles.more} aria-expanded={view === "estimate"}
                  onClick={() => setView(view === "estimate" ? "common" : "estimate")}>
                  {view === "estimate" ? "Back to fares" : "Estimate my total"}
                </button>
              )}
              {canExpand && !(view === "estimate" && canEstimate) && (
                <button className={styles.more} aria-expanded={view === "all"}
                  onClick={() => setView(view === "all" ? "common" : "all")}>
                  {view === "all" ? "Show common fares" : `All fares (${items.length})`}
                </button>
              )}
            </div>
          )}
          {view === "estimate" && canEstimate ? (
            <FareEstimate items={common} driving={driving} />
          ) : items.length === 0 ? (
            <p>No {direction === "round_trip" ? "round-trip" : "one-way"} fares are published for this crossing.</p>
          ) : (
            <table aria-label={direction === "one_way" ? "One-way fares" : "Round trip fares"}>
              <tbody>
                {shown.map((f) => (
                  <tr key={f.id}>
                    <th scope="row">{f.label}</th>
                    <td>{fareAmount(f.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {fares.collection && <p>{fares.collection}</p>}
          <p className={styles.source}>Fares for travel {fares.trip_date}, retrieved {retrieved}.</p>
        </div>
      </div>
    </dialog>
  );
}
