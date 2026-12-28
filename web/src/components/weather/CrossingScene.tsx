import { vesselProfile } from "@/lib/data/vessel-profile";
import Image from "next/image";
import { useId, useState } from "react";
import type { VesselDim } from "@/lib/data/dims";
import { autoMode, soundHour } from "@/lib/time/sound-time";
import styles from "./scene.module.css";

const palette = {
  day: ["#387fb2", "#d4e9de", "#537f94", "#215769", "#367f92"],
  dusk: ["#564d7b", "#ffbd82", "#886579", "#403e58", "#555471"],
  night: ["#09182f", "#465f86", "#263e60", "#122641", "#163554"],
};
const drops = Array.from({ length: 52 }, (_, i) => [i * 97 % 320, 29 + (i * i * 7 + i * 43) % 47] as const);
const trees = Array.from({ length: 31 }, (_, i) => {
  const y = 47 + (i * 11 % 13) + i * .57;
  return <path key={i} d={`M${i * 4} ${y}l-6 19h12z`} />;
});

function Profile({ vessel }: { vessel: VesselDim }) {
  const [failed, setFailed] = useState(false);
  const profile = vesselProfile(vessel.drawing);
  if (failed || !profile) return null;
  return (
    <Image
      className={styles.profile}
      src={profile.src}
      alt={`${vessel.name}, ${vessel.class}-class profile`}
      fill unoptimized
      onError={() => setFailed(true)}
    />
  );
}

// The landscape is illustrative. Fast Ferries use a generic passenger catamaran.
// The sailing's Pacific hour is independent of the map's theme override.
export function CrossingScene({ atMs, token, vessel, fast }: {
  atMs: number;
  token?: string;
  vessel?: VesselDim;
  fast?: boolean;
}) {
  const id = useId();
  const mode = autoMode(soundHour(new Date(atMs)));
  const [sky, horizon, ridge, land, sea] = palette[mode];
  const overcast = ["cloudy", "rain", "showers", "snow", "sleet", "tstorm", "fog", "smoke"].includes(token ?? "");
  const rain = ["rain", "showers", "sleet", "tstorm"].includes(token ?? "");
  const mist = token === "smoke" || token === "fog";
  return (
    <div className={styles.scene} data-sky={mode} data-weather={token ?? "unknown"}>
      <svg viewBox="0 0 320 104" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor={sky} />
            <stop offset=".78" stopColor={horizon} />
          </linearGradient>
        </defs>
        <rect width="320" height="104" fill={`url(#${id})`} />
        {overcast && <rect width="320" height="80" fill="#3c5269" opacity=".52" />}
        {token && !overcast && (mode === "night" ? (
          <path fill="#fdf1c9" d="M261 30a10 10 0 1 0 12 12 11 11 0 0 1-12-12" />
        ) : <circle cx="259" cy={mode === "day" ? 37 : 50} r="10" fill="#ffdf9a" />)}
        {token && token !== "clear" && (
          <path fill="#d4e0eb" opacity=".32" d="M0 39q20-18 35-10 25-22 53 2 19-5 30 8zM151 41q24-21 41-12 14-24 45-4 21-19 42-9 21-11 41 2v23z"/>
        )}
        <path fill={ridge} d="M0 41l36 11 33-4 23 12 41-12 34 15 24-5 21 3 25-10 10 4 30-7 43 12v27H0"/>
        <g fill={land}>
          {trees}
          <path d="M0 55l53 10 36 2 58 14H0zM192 80l72-15 56-7v24H192z"/>
          <path d="M217 76V61h8v-8h8v18h5V59h6v11h6V54h8v14h4V57h9v12h12V59h6v-7h8v15h9V48h10v20h6v12z"/>
        </g>
        {mode !== "day" && <path stroke="#ffdda1" strokeDasharray="2 4" d="M219 64h12m21-5h6m6 2h6m20-5h6m12-1h7"/>}
        {rain && <g stroke="white" opacity=".48" strokeWidth=".8">{drops.map(([x,y]) => <path key={x} d={`M${x} ${y}l-3 6`} />)}</g>}
        {token === "snow" && drops.map(([x,y]) => <circle key={x} cx={x} cy={y} r="1.2" fill="white" />)}
        {token === "tstorm" && <path fill="#ffe387" d="M66 29h8l-9 12h6L54 58l6-13h-5z"/>}
        {token === "wind" && <path stroke="white" opacity=".65" fill="none" d="M19 34h45q9 0 6-6M28 40h54q12 0 10 8M210 42h37"/>}
        {mist && <rect y="27" width="320" height="54" fill={token === "smoke" ? "#d6b597" : "#c2d4da"} opacity=".62"/>}
        <path fill={sea} d="M0 80h320v24H0z"/>
        <path stroke="#a5d9df" opacity=".55" d="M0 85h61m-42 6h67m168-4h66M75 97h38m100-2h43m-105 5h48m70-3h46M4 100h56M98 89h127"/>
      </svg>
      {fast ? <Image className={styles.profile} src="/fleet-art/fast-ferry.svg" alt="" fill unoptimized /> : vessel && <Profile key={vessel.id} vessel={vessel} />}
    </div>
  );
}
