import { useState } from "react";
import type { FareItem } from "@/lib/trip/types";
import { estimateFare } from "@/lib/trip/fare-options";
import styles from "./fares.module.css";

export function FareEstimate({ items, driving }: { items: FareItem[]; driving: boolean }) {
  const vehicles = items.filter((f) => f.id === 178 || f.id === 168);
  const [selected, setSelected] = useState<number>();
  const vehicle = vehicles.find((f) => f.id === selected)?.id ?? vehicles[0]?.id;
  const [adults, setAdults] = useState(driving ? 0 : 1);
  if (!items.some((f) => f.id === 1) || (driving && !vehicle)) return null;
  const total = estimateFare(items, driving && vehicle ? vehicle : null, adults);
  return (
    <div className={styles.estimate}>
      {driving && (
        <label>Vehicle (driver included)
          <select value={vehicle} onChange={(e) => setSelected(Number(e.target.value))}>
            {vehicles.map((f) => <option key={f.id} value={f.id}>{f.id === 178 ? "Standard, under 22 ft" : "Small, under 14 ft"}</option>)}
          </select>
        </label>
      )}
      <label>{driving ? "Additional adults" : "Adults"} (19 to 64)
        <select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
          {Array.from({ length: 10 }, (_, i) => i + (driving ? 0 : 1)).map((n) =>
            <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <output>Estimated total <strong>{total ?? "Unavailable"}</strong></output>
      <p>Standard adult fares only. Discounts and surcharges may change the total.</p>
    </div>
  );
}
