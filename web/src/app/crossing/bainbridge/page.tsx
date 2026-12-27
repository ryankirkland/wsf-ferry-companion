import { publicPage } from "@/lib/site-metadata";
import points from "./course.json";
import type { Point } from "../course";
import { Stage } from "../Stage";

export const metadata = publicPage(
  "/crossing/bainbridge/",
  "Seattle to Bainbridge Island in 3D | Sound Ferries",
  "Follow a reported Seattle and Bainbridge Island ferry through Eagle Harbor or explore a simulated crossing in either daylight or darkness.",
);
export default function Bainbridge() {
  return <Stage points={points as Point[]} island />;
}
