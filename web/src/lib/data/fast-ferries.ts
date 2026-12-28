// Kitsap Transit's Our Ferry Fleet. IDs are local, negative so a WSDOT
// VesselID can never open a Fast Ferry card or select the wrong 3D model.
const designs = {
  "rich-passage": [72, 28, 118, 12, 34, 37, 4],
  reliance: [75, 27, 118, 12, 34, 37, 4],
  finest: [114, 33, 349, 10, 30, 32, 2],
  enetai: [128, 37, 250, 26, 35, 37, 2],
  solano: [126, 38, 250, 23, 30, 32, 2],
} as const;

function boat(id: number, slug: string, name: string, design: keyof typeof designs, built: number) {
  const [lengthFt, beamFt, passengers, bikes, cruiseKn, maxKn, engines] = designs[design];
  return {
    id, slug, name, design, built, lengthFt, beamFt, passengers, bikes, cruiseKn, maxKn, engines,
    lengthM: lengthFt * 0.3048, beamM: beamFt * 0.3048,
    profile: `/kitsap/${design}.svg`,
  };
}

export const fastFerries = [
  boat(-401, "rich-passage-1", "Rich Passage 1", "rich-passage", 2010),
  boat(-402, "reliance", "Reliance", "reliance", 2019),
  boat(-403, "lady-swift", "Lady Swift", "reliance", 2019),
  boat(-404, "finest", "Finest", "finest", 1996),
  boat(-405, "enetai", "Enetai", "enetai", 2020),
  boat(-406, "commander", "Commander", "enetai", 2021),
  boat(-407, "solano", "Solano", "solano", 2004),
];
export type FastFerry = ReturnType<typeof boat>;
export const fastFerryById = new Map(fastFerries.map(f => [f.id, f]));
