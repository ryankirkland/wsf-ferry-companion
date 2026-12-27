import { publicPage } from "@/lib/site-metadata";
import route from "../../../public/crossing/course.json";
import type { Point } from "./course";
import { Stage } from "./Stage";
export const metadata = publicPage(
  "/crossing/",
  "Bremerton to Seattle scenic crossing | Sound Ferries",
  "Choose a Washington State ferry for a simulated crossing or follow a live Seattle and Bremerton sailing.",
);
export default function Crossing() {
  return <Stage points={route.points as Point[]} />;
}
