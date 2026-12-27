import type { FareItem } from "./types";

// WSF line item identities are stable across routes. Never infer prices
// from row position, the reverse trip or a multiple of a one-way fare.
const passengerIds = [1, 2, 3];
const driverIds = [178, 168, 13];

export function commonFares(items: FareItem[], driving: boolean) {
  const ids = driving ? [...driverIds, ...passengerIds] : passengerIds;
  return ids.flatMap((id) => items.filter((item) => item.id === id));
}

export function fareAmount(amount: string) {
  return /^0+(?:\.0+)?$/.test(amount) ? "Free" : `$${amount}`;
}

export function ticketFare(items: FareItem[], driving: boolean) {
  const item = items.find(({ id }) => id === (driving ? 178 : 1));
  if (!item) return null;
  return `${driving ? "Standard car + driver" : "Adult"} · ${fareAmount(item.amount)}`;
}

// Keep the arithmetic in cents and use only the selected direction's
// published prices. Unsupported fare formats leave the table usable.
export function estimateFare(items: FareItem[], vehicle: number | null, adults: number) {
  function cents(id: number) {
    const amount = items.find((item) => item.id === id)?.amount;
    if (!amount || !/^\d+(?:\.\d{1,2})?$/.test(amount)) return NaN;
    const [whole, fraction = ""] = amount.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }
  if (!Number.isInteger(adults) || adults < (vehicle === null ? 1 : 0)) return null;
  const total = (vehicle === null ? 0 : cents(vehicle)) + (adults ? cents(1) * adults : 0);
  return Number.isSafeInteger(total) ? fareAmount((total / 100).toFixed(2)) : null;
}
