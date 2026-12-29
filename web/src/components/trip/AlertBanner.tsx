import Link from "next/link";
import { NavIcon } from "../nav/NavIcon";
import type { AlertItem } from "@/lib/trip/types";
import { alertDetails } from "@/lib/trip/alert-text";
import { soundStamp } from "@/lib/time/sound-time";
import styles from "./trip.module.css";

/** Route-matched WSF alerts - the same-day-truth surface. Cancellations
 * live in this free text until the today-refresh instrument proves the
 * schedule feed drops them (free-text sailing parsing is M3 scope).
 * Every alert carries its publish stamp: a delay notice from 9 AM means
 * something different at 5 PM. Text and body render only when they say
 * something the title did not (see alertDetails). */
export const ROUTE_ALERTS_ID = "route-alerts";
export const ALERT_ITEM_ID = (id: number) => `alert-${id}`;

export function AlertBanner({ alerts, mixed, signup }: { signup?: string; alerts: AlertItem[]; mixed?: boolean }) {
  if (alerts.length === 0) return null;
  const [first] = alerts;
  return (
    <details className={styles.alertBanner} id={ROUTE_ALERTS_ID} data-testid="alert-banner">
      <summary className={styles.alertSummary}>
        <span>{mixed && "WSF · "}{first!.title}</span>
        <span className={styles.alertCount}>
          {first!.published && <time dateTime={first!.published}>{soundStamp(first!.published)}</time>}
          {alerts.length > 1 && ` · +${alerts.length - 1} more`}
        </span>
      </summary>
      <div className={styles.alertBody}>
        {alerts.map((a) => {
          const details = alertDetails(a);
          return (
            <div key={a.id} id={ALERT_ITEM_ID(a.id)} className={styles.alertItem}>
              {signup && <Link prefetch={false} href={signup} className={styles.alertSignup} aria-label={`Sign up for alerts about ${a.title}`}>
                <NavIcon name="alerts" />
              </Link>}
              <h4>
                {a.title}
                {a.published && (
                  <time dateTime={a.published} className={styles.alertStamp}>
                    {soundStamp(a.published)}
                  </time>
                )}
              </h4>
              {details.map((detail) => (
                <p key={detail}>{detail}</p>
              ))}
            </div>
          );
        })}
      </div>
    </details>
  );
}
