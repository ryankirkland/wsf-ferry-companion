import { publicPage } from "@/lib/site-metadata";
import route from "../../../public/crossing/course.json";
import type { Point } from "./course";
import { Stage } from "./Stage";
export const metadata = publicPage(
  "/crossing/",
  "Bremerton to Seattle scenic crossing | Sound Ferries",
  "A simulated voyage aboard MV Kitsap across Puget Sound.",
);
export default function Crossing() {
  return <Stage points={route.points as Point[]} />;
}
