import { expect, it } from "vitest";
import { commonFares, estimateFare, fareAmount, ticketFare } from "@/lib/trip/fare-options";
import fares from "../../public/dev-fixtures/fares-14-5.json";

it("uses the published price for the selected direction and vehicle, counting the driver once", () => {
  expect(estimateFare(fares.one_way, 178, 0)).toBe("$16.30");
  expect(estimateFare(fares.one_way, 168, 2)).toBe("$27.15");
  expect(estimateFare(fares.round_trip, 178, 1)).toBe("$39.70");
  expect(estimateFare(fares.round_trip, null, 2)).toBe("$14.20");
  expect(estimateFare([], 178, 0)).toBeNull();
  expect(estimateFare([], null, 1)).toBeNull();
  expect(estimateFare(fares.one_way, null, 0)).toBeNull();
});

it("uses line item IDs, preserving free passenger fares and unknown vehicle prices", () => {
  const rows = [...fares.one_way].reverse();
  expect(commonFares(rows, false).map((f) => f.id)).toEqual([1, 2, 3]);
  expect(commonFares(rows, true)[0]?.id).toBe(178);
  expect(ticketFare(rows, false)).toContain("$7.10");
  expect(ticketFare([], true)).toBeNull();
  expect(fareAmount("0.00")).toBe("Free");
  expect(fareAmount("10.00")).toBe("$10.00");
});
