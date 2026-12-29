import Link from "next/link";
import { useRouteTour } from "../chrome/RouteTour";

export function LiveLink({ href }: { href: string }) {
  const tour = useRouteTour();
  return <Link prefetch={false} data-guide="follow" href={href} onNavigate={event => {
    if (tour?.step !== "routes" || !tour.result) return;
    event.preventDefault();
    tour.follow(href);
  }}>Follow in 3D</Link>;
}
