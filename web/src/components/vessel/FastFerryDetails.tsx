import { useNow } from "@/hooks/use-now";
import { currentFastPosition } from "@/lib/data/fast-positions";
import { passengerScene } from "@/app/crossing/passengerLive";
import Link from "next/link";
import { LiveLink } from "./LiveLink";
import Image from "next/image";
import type { FastFerry } from "@/lib/data/fast-ferries";
import type { VesselFix } from "@/lib/data/types";
import { soundClock } from "@/lib/time/sound-time";
import styles from "./vessel-card.module.css";

export function FastFerryDetails({ boat, fix }: { boat: FastFerry; fix: VesselFix }) {
  const { service, inferred, at, speed, heading } = fix.fast!;
  const now = useNow(1000);
  const crossing = passengerScene(fix, now)?.line;
  const stale = !currentFastPosition(fix, now);
  return <>
    <p className={styles.klass}>Kitsap Fast Ferry (beta) · Passenger catamaran</p>
    <p className={styles.run}>
      {stale ? "Current route unconfirmed" : service ? `Confirmed route · ${service.depName} → ${service.arrName}`
        : inferred ? `Inferred from GPS · ${inferred.depName} → ${inferred.arrName}`
        : fix.fast?.routeMissing ? "No route reported" : "Current route unconfirmed"}
    </p>
    {inferred && !stale && <p className={styles.klass}>Passenger sailing unconfirmed</p>}
    <p className={styles.status}>
      {stale ? "Last known position" : speed === null ? "Speed unavailable" :
        speed < 1 ? "Stationary" : `${speed} kn${heading === null ? "" : " · " + Math.round(heading) + "°"}`}
      {" · GPS "}{soundClock(new Date(at * 1000))}
    </p>
    {crossing && <LiveLink href={crossing.path+"?vessel="+boat.id+"&v=3&live=1"} />}
    <figure className={styles.drawing} data-testid="class-drawing">
      <Image src={boat.profile} width={360} height={116} unoptimized
        alt={`Illustrated side profile of ${boat.name}`} />
    </figure>
    <p className={styles.facts}>
      {boat.lengthFt} ft long · {boat.beamFt} ft beam · Built {boat.built}<br />
      {boat.passengers} passengers · {boat.bikes} bicycles · {boat.cruiseKn} kn cruise
    </p>
    <p className={styles.klass}>
      {service ? <Link href={`/trip/${service.slug}/?mode=walk`}>View sailing schedule</Link> :
        <a href="https://www.kitsaptransit.com/service/fast-ferry">Fast Ferry schedules ↗</a>}
    </p>
  </>;
}
