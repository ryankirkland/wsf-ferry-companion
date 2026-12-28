import type { Model } from "./passengerRoutes";
import { fleet, standard } from "./fleet";
export function profileFor(model: Model) {
  return "design" in model
    ? {
        ...standard,
        longitudinal: model.lengthM / 100,
        transverse: model.beamM / 24,
        bridge: model.design === "finest" || model.design === "solano" ? 9 : 7,
      }
    : fleet[model.slug];
}
