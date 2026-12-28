import { useEffect, useState } from "react";
import { getVesselDims, type VesselDim } from "@/lib/data/dims";
import { aqiTone, currentAqi, getWeather, hourFor, type WeatherDoc } from "@/lib/data/weather";
import { autoMode, soundHour, soundStamp } from "@/lib/time/sound-time";
import type { Sailing } from "@/lib/trip/types";
import { CrossingScene } from "./CrossingScene";
import { WeatherIcon } from "./WeatherIcon";
import styles from "./weather.module.css";
import scene from "./scene.module.css";

const STALE_FORECAST_MS = 12 * 3_600_000;

export function useTicketData() {
  const [weather, setWeather] = useState<WeatherDoc | null>(null);
  const [vessels, setVessels] = useState<Map<number, VesselDim>>();
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void getWeather().then((doc) => {
        if (alive && doc) setWeather(doc);
      });
    };
    refresh();
    const timer = window.setInterval(refresh, 30 * 60_000);
    void getVesselDims().then((dims) => {
      if (alive) setVessels(dims);
    }).catch(() => { /* A missing roster leaves the water empty. */ });
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);
  return { weather, vessels };
}

export function TerminalWeather({ data, dep, arr, sailing, nowMs }: {
  data: ReturnType<typeof useTicketData>;
  dep: number;
  arr: number;
  sailing?: Sailing;
  nowMs: number;
}) {
  const at = sailing?.depart_ms ?? nowMs;
  const assigned = sailing && data.vessels?.get(sailing.vessel_id);
  const vessel = assigned && assigned.name.toLowerCase() === sailing?.vessel.trim().toLowerCase()
    ? assigned : undefined;
  const ends = [dep, arr].flatMap((id) => {
    const wx = data.weather?.terminals[String(id)];
    const row = hourFor(wx, at);
    return wx && row ? [{ wx, row, id, aqi: currentAqi(wx, nowMs) }] : [];
  });
  const token = ends.find((e) => e.id === dep)?.row[2];
  const art = sailing && <CrossingScene atMs={at} token={token} vessel={vessel} fast={!!sailing.fast} />;
  if (!ends.length) return art;
  const stalest = Math.min(...ends.map(({ wx }) => Date.parse(wx.as_of ?? "")).filter(Number.isFinite));
  const night = autoMode(soundHour(new Date(at))) === "night";
  return (
    <>
      <details className={scene.weather}>
        <summary aria-label={sailing ? "Show weather at departure and current air quality" : "Show terminal weather"}>
          {art}
          <span className={scene.labels}>
            {ends.map(({ id, wx, row }) => (
              <span key={id} data-testid={`wx-${wx.name}`}>
                {night && ["clear", "mostly-clear", "partly"].includes(row[2])
                  ? <span aria-hidden>☾</span> : <WeatherIcon token={row[2]} size={18} />}
                {wx.name}{row[1] !== null && ` ${row[1]}°F`}
              </span>
            ))}
          </span>
        </summary>
        <div className={scene.conditions}>
          <strong>{sailing ? "Forecast at departure" : "Current forecast"}</strong>
          {ends.map(({ id, wx, row, aqi }) => (
            <p key={id}>
              {wx.name} · {row[6]}
              {row[3] >= 15 && ` · ${row[3]}% chance of precipitation`}
              {row[4] !== null && ` · Wind ${row[5] ?? ""} ${row[4]} mph`}
              {aqi && <> <span className={`${styles.aqi} ${styles[`aqi-${aqiTone(aqi.aqi)}`]}`}>
                Current AQI {aqi.aqi} {aqi.category}
              </span> {aqi.pollutant} · {aqi.site ?? aqi.area}</>}
            </p>
          ))}
        </div>
      </details>
      {nowMs - stalest > STALE_FORECAST_MS && (
        <p className={scene.stale} data-testid="weather-stale">
          Forecast published {soundStamp(new Date(stalest).toISOString(), new Date(nowMs))} may be out of date.
        </p>
      )}
    </>
  );
}
