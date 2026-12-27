"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

// Only keep the current trip across client-side tab switches. A new page
// load starts fresh. The existing saved crossing remains in the picker.
const TripContext = createContext<[string, Dispatch<SetStateAction<string>>] | null>(null);

export function TripMemory({ children }: { children: ReactNode }) {
  const trip = useState("/trip");
  return <TripContext.Provider value={trip}>{children}</TripContext.Provider>;
}

export function useTripMemory() {
  const trip = useContext(TripContext);
  if (!trip) throw new Error("TripMemory is missing");
  return trip;
}
