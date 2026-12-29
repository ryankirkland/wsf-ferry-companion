"use client";

// The trip page orchestrator: four documents (index/day/fares/alerts) +
// the live fleet snapshot -> next ticket, later departures, fares,
// calendar. All joins are client-side per ADR-0005; the fleet join is
// the verified (VesselID, depart_ms) key inside computeSignal, and live
// drive-up space joins onto the same departures by depart_ms (both sides
// carry WSF's own scheduled departure instant).

import { googleEvent } from "@/lib/analytics/google";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CAPACITY_STALE_MS, TRIP_HORIZON_DAYS } from "@/config";
import { useFastFerry } from "@/hooks/use-fast-ferry";
import { FastNotices } from "./FastNotices";
import { useFleet } from "@/hooks/use-fleet";
import { useNow } from "@/hooks/use-now";
import { usePairStats } from "@/hooks/use-pair-stats";
import { useMode } from "@/hooks/use-mode";
import { useTripData } from "@/hooks/use-trip-data";
import { makeTripFetchers } from "@/lib/data/trip-data";
import { buildDayView, type GhostCancel } from "@/lib/trip/day";
import { ROUTES as PAIRS } from "@/lib/trip/routes";
import { computeSignal } from "@/lib/trip/signal";
import { alertForSlot } from "@/lib/trip/slot-alert";
import type { AlertItem, Sailing } from "@/lib/trip/types";
import { writeStorage, YOUR_RUN_KEY } from "@/lib/storage";
import { shiftDate, soundDate, soundStamp, soundTimeShort } from "@/lib/time/sound-time";
import { TerminalWeather, useTicketData } from "@/components/weather/TerminalWeather";
import { Reliability } from "@/components/stats/Reliability";
import { capacityFor, indexCapacity, slotKeyFor } from "@/lib/stats/reliability";
import { AlertBanner } from "./AlertBanner";
import { useRouteTour } from "@/components/chrome/RouteTour";
import { RiderSwitch, useRiderMode } from "./RiderMode";
import { ScheduleWarning } from "./ScheduleWarning";
import { useTripMemory } from "@/components/nav/TripMemory";
import { TravelDate } from "./TravelDate";
import { DepartureList, type DepartureItem } from "./DepartureList";
import { DriveUpNote, hasDriveUpCount } from "./DriveUp";
import { ticketFare } from "@/lib/trip/fare-options";
import { FaresPanel } from "./FaresPanel";
import styles from "./trip.module.css";

export function TripView({ slug, heading }: { slug: string; heading: React.ReactNode }) {
  useMode(); // keeps the Sound-time day/dusk/night stamp alive on this page
  const entry = PAIRS[slug]!; // the server page 404s unknown slugs
  const params = useSearchParams();
  const now = useNow(30_000);
  const today = soundDate(new Date(now));

  // ?date= bounded to [today, today+13]; anything else shows today + a note.
  const requested = params.get("date");
  const maxDate = shiftDate(today, TRIP_HORIZON_DAYS - 1);
  const inRange =
    requested !== null &&
    /^\d{4}-\d{2}-\d{2}$/.test(requested) &&
    requested >= today &&
    requested <= maxDate &&
    Number.isFinite(Date.parse(requested)) &&
    new Date(requested).toISOString().startsWith(requested);
  const date = inRange ? requested : today;
  const rangeNote =
    requested !== null && !inRange
      ? requested < today
        ? "Past sailings aren't browsable - showing today."
        : `Schedules are published ${TRIP_HORIZON_DAYS} days out - showing today.`
      : null;

  const [, remember] = useTripMemory();
  const fromFastFerry = !!entry.fast && params.get("mode") === "walk";
  const queryForDay = (day: string, walking = fromFastFerry) => {
    const query = new URLSearchParams();
    if (day !== today) query.set("date", day);
    if (walking) query.set("mode", "walk");
    return query.size ? "?" + query : "";
  };
  const hrefForDay = (day: string) => `/trip/${slug}/${queryForDay(day)}`;
  const selectedHref = hrefForDay(date);
  useEffect(() => {
    remember(selectedHref);
  }, [remember, selectedHref]);

  const trip = useTripData(entry, date, !entry.fastOnly);
  const ticketData = useTicketData();
  const tour = useRouteTour();
  const rider = useRiderMode(fromFastFerry);
  const fleet = useFleet(!entry.fastOnly);
  const stats = usePairStats(entry.dep, entry.arr, !entry.fastOnly);

  // Remember this as "your run" for the picker.
  useEffect(() => {
    writeStorage(YOUR_RUN_KEY, slug);
  }, [slug]);

  const dayView = useMemo(() => {
    if (trip.day) return buildDayView(trip.day, trip.prevDay);
    // Just after midnight the upstream server-day can lag ~1 h, so today's
    // file may not exist yet - yesterday's post-midnight tail is the truth.
    if (trip.prevDay) {
      return buildDayView({ ...trip.prevDay, sailings: [], adjustments: [] }, trip.prevDay);
    }
    return null;
  }, [trip.day, trip.prevDay]);

  const wsfItems: DepartureItem[] = useMemo(() => {
    if (!dayView) return [];
    return dayView.sailings.map((sailing) => {
      const fix = fleet.snapshot?.vessels.find((v) => v.id === sailing.vessel_id) ?? null;
      const cancelledReason = dayView.cancelReason.get(sailing.depart_ms) ?? null;
      const signal = computeSignal({
        sailing,
        cancelled: cancelledReason !== null,
        fix,
        depTerminalId: entry.dep,
        nowMs: now,
      });
      return {
        sailing,
        signal,
        cancelledReason,
        cancelNote: dayView.rowNotes.get(sailing.depart_ms) ?? null,
      };
    });
  }, [dayView, fleet.snapshot, entry.dep, now]);

  // Drive-up space for THIS run, keyed by departure. The feed is
  // current-state only, so it speaks about today and only today - a future
  // date shows no space at all rather than today's lot under tomorrow's
  // sailings (the list and the note are both gated on isToday below).
  const capacityView = useMemo(
    () => capacityFor(stats.capacity, entry.dep, entry.arr, now, CAPACITY_STALE_MS),
    [stats.capacity, entry.dep, entry.arr, now],
  );
  const capacityBySailing = useMemo(
    () => indexCapacity(capacityView.sailings ?? []),
    [capacityView],
  );

  const indexPair = trip.index?.pairs.find((p) => p.dep === entry.dep && p.arr === entry.arr) ?? null;
  // A guided comparison must not overwrite the rider's saved preference.
  const lesson = tour?.step === "schedule" ? tour.result : undefined;
  const mode = lesson === "passenger" || lesson === "drive" ? "walk"
    : lesson === "vehicle" ? "drive" : rider.mode;
  const driving = !entry.fastOnly && mode === "drive";
  const fast = useFastFerry(entry, date, now, driving);
  const items = fast && !fast.loading
    ? [...wsfItems, ...fast.items].sort((a, b) => a.sailing.depart_ms - b.sailing.depart_ms)
    : wsfItems;

  // How many cards will actually print a number. The note says "none of the
  // sailings above are showing space" instead of stamping a reading time over
  // a page with no numbers on it - see DriveUp.tsx.
  const driveUpRows = useMemo(
    () =>
      wsfItems.filter(
        (i) =>
          i.cancelledReason === null &&
          i.signal.state !== "departed" &&
          i.signal.state !== "gone" &&
          i.sailing.loading_rule !== 1 &&
          hasDriveUpCount(capacityBySailing.get(i.sailing.depart_ms)),
      ),
    [wsfItems, capacityBySailing],
  );

  const nextIndex = items.findIndex(
    (i) => !i.sailing.fast?.warning && i.cancelledReason === null && i.signal.state !== "departed" && i.signal.state !== "gone",
  );
  const isToday = date === today;
  const next = nextIndex >= 0 ? items[nextIndex]! : null;

  // Which departure "your sailing" means: the next one today, or the first operating boat
  // of the day when browsing ahead. Slot identity is Sound-local HH:MM,
  // exactly how the stats contract keys it.
  const focusMs = next?.sailing.fast ? undefined : next?.sailing.depart_ms;
  const yourSlot = focusMs !== undefined ? slotKeyFor(focusMs) : null;
  const complete = (entry.fastOnly || (!!trip.day && !trip.failed && !trip.overnightFailed)) &&
    (!fast || (fast.known && !fast.loading));
  const exhausted = complete && (items.length === 0 || (isToday && nextIndex === -1));

  const crossingMin = trip.day?.crossing_min ?? indexPair?.crossing_min ?? null;
  const routeId = indexPair?.route_id ?? null;
  const matchedAlerts = useMemo(
    () =>
      (trip.alerts?.alerts ?? []).filter(
        (a) => a.all_routes || (routeId !== null && a.route_ids.includes(routeId)),
      ),
    [trip.alerts, routeId],
  );

  // Cancelled slots WSF already removed from the schedule link to the
  // bulletin that explains them, when one mentions the slot (or the tide).
  const alertForGhost = useCallback(
    (ghost: GhostCancel) => alertForSlot(ghost, matchedAlerts),
    [matchedAlerts],
  );

  const [faresOpen, setFaresOpen] = useState(false);
  const setDate = (day: string) => {
    // Only the client reads the day. Starting a route transition here can
    // race an immediate tap on Alerts and cause a full document reload.
    if (day !== date) googleEvent("change_date", { day_type: day === today ? "today" : "future" });
    const href = hrefForDay(day);
    remember(href);
    window.history.replaceState(null, "", href);
    if (tour?.step === "schedule" || tour?.step === "dates") tour.pickDay(day);
  };

  const openFares = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Safari does not focus a button on tap. Give the native dialog a
    // stable return target without moving the rider's current departure.
    event.currentTarget.focus({ preventScroll: true });
    setFaresOpen(true);
    googleEvent("view_fares", { rider_mode: driving ? "drive" : "walk" });
  };
  const showTicketFares = !!trip.fares && !!next && !next.sailing.fast &&
    (driving ? next.sailing.loading_rule !== 1 && !indexPair?.passenger_only : next.sailing.loading_rule !== 2) &&
    !(isToday && capacityBySailing.get(next.sailing.depart_ms)?.cancelled);
  const separateFares = trip.fares && !showTicketFares && (
    <button data-guide="fares" className={styles.swap} aria-haspopup="dialog" onClick={openFares}>
      {fast ? "WSF fares" : "Fares"}
    </button>
  );
  const comparing = lesson === "passenger" || lesson === "vehicle";
  const scene = (
    <TerminalWeather data={ticketData} dep={entry.dep} arr={entry.arr}
      sailing={next?.sailing} nowMs={now} />
  );
  const stamp = capacityView.asOfMs === null ? null
    : soundStamp(new Date(capacityView.asOfMs).toISOString(), new Date(now));

  return (
    <>
        {(next || isToday) && <div className={styles.crossing} data-testid="crossing-weather">{scene}</div>}
        <FastNotices day={fast} />
        {!isToday && matchedAlerts.length > 0 && (
          <p className={styles.rangeNote}>Current alerts may not apply to this date.</p>
        )}
        <AlertBanner alerts={matchedAlerts} mixed={!!fast}
          signup={indexPair?.route_id != null ? `/alerts/?dep=${entry.dep}&arr=${entry.arr}` : undefined} />
        {!entry.fastOnly && <ScheduleWarning trip={trip} mixed={!!fast} />}
        {entry.fastOnly ? <p className={styles.rangeNote}>Kitsap Fast Ferry (beta) · Passengers only</p> : <RiderSwitch mode={mode} choose={(mode) => {
          if (tour?.step === "schedule" && trip.fares) {
            tour.showResult(mode === "walk" || indexPair?.passenger_only ? "passenger" : "vehicle");
            return;
          }
          rider.choose(mode);
          if (fromFastFerry) window.history.replaceState(null, "", `/trip/${slug}/${queryForDay(date, false)}`);
          if (tour?.step === "schedule") tour.go("dates");
        }} />}
        <div className={styles.itinerary} data-itinerary="">
          {heading}
          {entry.mate && (
            <Link className={styles.swapRoute}
              href={`/trip/${entry.mate}${queryForDay(date)}`}
              aria-label={`⇄ ${entry.arrName} → ${entry.depName} (Swap)`}>
              ⇄ Swap
            </Link>
          )}
          <TravelDate today={today} selected={date} onSelect={setDate} />
        </div>
        {comparing && separateFares}
        {rangeNote && <p className={styles.rangeNote}>{rangeNote}</p>}

        {!entry.fastOnly && !trip.daySettled && !dayView && <p className={styles.rangeNote}>Loading sailings…</p>}

        {exhausted && !fast ? (
          <EmptyDay
            entry={entry}
            date={date}
            isToday={isToday}
            items={items}
            ghosts={dayView?.ghosts ?? []}
            alertForGhost={alertForGhost}
            nowMs={now}
            crossingMin={crossingMin}
            onTomorrow={() => setDate(shiftDate(today, 1))}
          />
        ) : (
          (items.length > 0 || !!dayView?.ghosts.length) && (
            <DepartureList
              key={date + mode}
              items={items}
              nextIndex={isToday ? (nextIndex < 0 ? items.length : nextIndex) : 0}
              board={{
                fromSeattle: entry.depName === "Seattle", mixed: !!fast && !entry.fastOnly, featured: next?.sailing, mode: driving ? "drive" : "walk",
                incomplete: !complete, stamp, stale: capacityView.stale, today: isToday,
                hasCounts: isToday && driving && !indexPair?.passenger_only && driveUpRows.length > 0,
                firstCount: driveUpRows[0]?.sailing.depart_ms,
                fareHint: trip.fares && date === trip.fares.trip_date ? ticketFare(trip.fares.one_way, driving) : null,
                onFares: showTicketFares ? openFares : undefined,
              }}
              crossingMin={crossingMin}
              capacity={isToday ? capacityBySailing : undefined}
              routePassengerOnly={indexPair?.passenger_only ?? false}
              ghosts={dayView?.ghosts}
              alertForGhost={alertForGhost}
              nowMs={now}
            />
          )
        )}

        {fast && complete && items.length === 0 && <p>No sailings scheduled this day.</p>}
        {fast && isToday && complete && nextIndex < 0 && (
          <button className={styles.allFares} onClick={() => setDate(shiftDate(today, 1))}>See tomorrow’s schedule</button>
        )}
        <div className={styles.routeActions}
          data-tour-day={tour?.step === "dates" && tour.result === date && (entry.fastOnly || trip.daySettled) && !fast?.loading ? date : undefined}
          data-incomplete={!complete || undefined}>
          {fast && <a className={styles.swap} href="https://www.kitsaptransit.com/rider-resources/fares">Fast Ferry fares (beta) ↗</a>}
          {!comparing && separateFares}
          {driving && !indexPair?.passenger_only && indexPair?.reservable && (
            <a
              href="https://secureapps.wsdot.wa.gov/ferries/reservations/vehicle/default.aspx"
              className={styles.swap}
              target="_blank"
              rel="noopener noreferrer"
            >
              Reserve a vehicle spot ↗
            </a>
          )}
          {indexPair?.route_id != null && (
            <Link aria-label={fast ? "Get WSF alerts" : "Get alerts for this run"} href={`/alerts?dep=${entry.dep}&arr=${entry.arr}`} className={styles.swap}>
              <span className={styles.reverseLabel}>{fast ? "Get WSF alerts" : "Get alerts for this run"}</span>
              <span className={styles.mobileChange}>{fast ? "WSF alerts" : "Get alerts"}</span>
            </Link>
          )}
        </div>
        {/* What the drive-up numbers on those cards mean, and - when there
            are none - which absence is the true one. Only today: the feed
            has nothing to say about a future date. */}
        {driving && !indexPair?.passenger_only && isToday && !exhausted && items.length > 0 && (
          <DriveUpNote
            view={capacityView}
            stamp={stamp}
            depName={entry.depName}
            shown={driveUpRows.length}
          />
        )}

        {!entry.fastOnly && <Reliability operator={fast ? "WSF" : undefined} stats={stats.stats} yourSlot={yourSlot} settled={stats.settled} />}

        {trip.fares && faresOpen && (
          <FaresPanel fares={trip.fares} viewDate={date}
            driving={driving && !indexPair?.passenger_only}
            route={`${entry.depName} → ${entry.arrName}`} guided={tour?.step === "schedule"} onClose={() => {
              setFaresOpen(false);
              if (tour?.step !== "schedule") return;
              if (!driving && !indexPair?.passenger_only) tour.showResult("drive");
              else tour.go("dates");
            }} />
        )}

    </>
  );
}

/** No boats left (or none scheduled): say so plainly and preview tomorrow. */
function EmptyDay({
  entry,
  date,
  isToday,
  items,
  ghosts,
  alertForGhost,
  nowMs,
  crossingMin,
  onTomorrow,
}: {
  entry: (typeof PAIRS)[string];
  date: string;
  isToday: boolean;
  items: DepartureItem[];
  ghosts: GhostCancel[];
  alertForGhost: (ghost: GhostCancel) => AlertItem | null;
  nowMs: number;
  crossingMin: number | null;
  onTomorrow: () => void;
}) {
  const [peek, setPeek] = useState<Sailing[] | null>(null);

  useEffect(() => {
    if (!isToday) return;
    const fetchers = makeTripFetchers();
    let alive = true;
    void fetchers.day(entry.dep, entry.arr, shiftDate(date, 1)).then((doc) => {
      if (alive && doc) setPeek(doc.sailings.filter((s) => !s.after_midnight).slice(0, 3));
    });
    return () => {
      alive = false;
    };
  }, [entry.dep, entry.arr, date, isToday]);

  return (
    <div>
      {/* Ghosts render even with no sailings: a day WSF cancelled outright
          must still list what it cancelled, not just say "no sailings". */}
      {(items.length > 0 || ghosts.length > 0) && (
        <DepartureList
          items={items}
          nextIndex={items.length}
          crossingMin={crossingMin}
          ghosts={ghosts}
          alertForGhost={alertForGhost}
          nowMs={nowMs}
        />
      )}
      <div className={styles.emptyDay} data-testid="empty-day">
        <h3 className="display">{items.length > 0 ? "No more sailings today" : "No sailings this day"}</h3>
        {isToday && peek && peek.length > 0 && (
          <>
            <p>Tomorrow starts:</p>
            <div className={styles.tomorrowPeek}>
              {peek.map((s) => (
                <span key={s.depart_ms}>
                  {soundTimeShort(s.depart_ms)} · {s.vessel}
                </span>
              ))}
            </div>
          </>
        )}
        {isToday && (
          <p>
            <button className={styles.allFares} onClick={onTomorrow}>
              {"See tomorrow's schedule"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
