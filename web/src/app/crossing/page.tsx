import type { Metadata } from "next";
import { Stage } from "./Stage";
export const metadata: Metadata = {
  title: "Bremerton to Seattle · Sound Ferries",
  description: "A simulated voyage aboard MV Kitsap across Puget Sound.",
};
export default function Crossing() {
  return <Stage />;
}
