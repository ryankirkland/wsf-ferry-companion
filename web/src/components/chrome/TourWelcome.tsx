import { useEffect, useRef, useState, useTransition } from "react";
import { useCrossingPicker } from "../trip/PairPicker";
import { WelcomeSound } from "./WelcomeSound";
import styles from "./welcome.module.css";

const greeting = "Welcome to Sound Ferries";
// Reserve the finished heading's space from the start. Screen readers get
// one complete accessible name and React never re-renders per letter.
const words = greeting.split(" ").map((word) => (
  <span key={word} aria-hidden="true">
    {Array.from(word, (letter, i) => (
      <span key={i} style={{ animationDelay: (greeting.indexOf(word) + i) * 42 + "ms" }}>{letter}</span>
    ))}
  </span>
));

type Field = "From" | "To";

export function TourWelcome({ initialSlug, skip, start }: {
  initialSlug?: string;
  skip: () => void;
  start: (slug: string) => void;
}) {
  const [pending, transition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [field, setField] = useState<Field | null>(null);
  const [returnTo, setReturnTo] = useState<Field | null>(null);
  const { departures, arrivals, from, to, chooseFrom, setTo } = useCrossingPicker(initialSlug);
  const origin = departures.find(([id]) => String(id) === from)?.[1];
  const destination = arrivals.find((a) => a.slug === to)?.name;

  useEffect(() => {
    const panel = dialog.current!;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    if (field) {
      const choice = panel.querySelector<HTMLElement>('[aria-pressed="true"]');
      choice?.scrollIntoView({ block: "nearest" });
      (choice ?? title.current)?.focus({ preventScroll: true });
    } else {
      const trigger = returnTo && panel.querySelector<HTMLElement>(`[data-field="${returnTo}"]`);
      (trigger || title.current)?.focus({ preventScroll: true });
      if (trigger && panel.scrollHeight > panel.clientHeight) {
        trigger.scrollIntoView({ block: "center" });
      }
    }
  }, [field, returnTo]);

  const options = field === "From"
    ? departures.map(([id, name]) => ({ value: String(id), name }))
    : arrivals.map(({ slug, name }) => ({ value: slug, name }));

  function dismiss() {
    dialog.current?.close();
    skip();
  }

  function pick(value: string) {
    if (field === "From") chooseFrom(value);
    else setTo(value);
    setField(null);
  }

  function trigger(label: Field, value: string | undefined, placeholder: string) {
    const disabled = label === "To" && !from;
    const current = !value && !disabled;
    return (
      <button data-field={label} className={styles.field} disabled={disabled || pending} data-current={current}
        onClick={() => { setReturnTo(label); setField(label); }}>
        <span>{label}</span>
        <strong>{value ?? placeholder}</strong>
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
          <path d="m7 4 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    );
  }

  return (
    <dialog className={styles.welcome} data-choosing={!!field} data-pending={pending} ref={dialog} aria-labelledby="welcome-title"
      onCancel={(event) => { event.preventDefault(); if (field) setField(null); else dismiss(); }}>
      <WelcomeSound />
      <div className={styles.content} key={field ?? "route"}>
        {field ? (
          <>
            <button className={styles.back} onClick={() => setField(null)}>← Back</button>
            <h2 id="welcome-title" ref={title} tabIndex={-1}>
              {field === "From" ? "Where are you leaving from?" : `Where to from ${origin}?`}
            </h2>
            <div className={styles.options}>
              {options.map(({name, value}) => (
                <button key={value} aria-pressed={value === (field === "From" ? from : to)}
                  onClick={() => pick(value)}>
                  {name}<span aria-hidden="true">{value === (field === "From" ? from : to) ? "✓" : "›"}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 id="welcome-title" ref={title} tabIndex={-1} aria-label={greeting}
              className={styles.title} data-type={!initialSlug && !returnTo}>
              {words[0]} {words[1]} <br />{words[2]} {words[3]}
            </h2>
            <p aria-live="polite">{!from ? "Let’s plan your first trip. Where will you board?" : !to
              ? "Where are you headed from " + origin + "?" : "Let’s check your next sailing."}</p>
            <div className={styles.fields} data-testid="pair-picker">
              {trigger("From", origin, "Choose a terminal")}
              {trigger("To", destination, "Choose a destination")}
              <button className={styles.start} disabled={!to} aria-disabled={pending || !to}
                onClick={() => { if (!pending) transition(() => start(to)); }}>
                {pending ? "Opening schedule…" : "Next sailings"}
              </button>
            </div>
          </>
        )}
      </div>
      {!field && <button className={styles.skip} onClick={dismiss}>Skip tour</button>}
    </dialog>
  );
}
