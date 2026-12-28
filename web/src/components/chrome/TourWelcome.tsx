import { useEffect, useRef, useState } from "react";
import { useCrossingPicker } from "../trip/PairPicker";
import { brand } from "./Brand";
import styles from "./welcome.module.css";

type Field = "From" | "To";

export function TourWelcome({ initialSlug, skip, start }: {
  initialSlug?: string;
  skip: () => void;
  start: (slug: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [field, setField] = useState<Field | null>(null);
  const returnTo = useRef<Field | null>(null);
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
      const trigger = returnTo.current && panel.querySelector<HTMLElement>(`[data-field="${returnTo.current}"]`);
      (trigger || title.current)?.focus({ preventScroll: true });
    }
  }, [field]);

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
      <button data-field={label} className={styles.field} disabled={disabled} data-current={current}
        onClick={() => { returnTo.current = label; setField(label); }}>
        <span>{label}</span>
        <strong>{value ?? placeholder}</strong>
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
          <path d="m7 4 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    );
  }

  return (
    <dialog className={styles.welcome} ref={dialog} aria-labelledby="welcome-title"
      onCancel={(event) => { event.preventDefault(); if (field) setField(null); else dismiss(); }}>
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
          {brand}
          <h2 id="welcome-title" ref={title} tabIndex={-1}>Welcome to Sound Ferries</h2>
          <p aria-live="polite">{!from ? "Tap From to choose where you’ll board." : !to
            ? "Tap To to choose where you’re going." : "Tap Next sailings to see your schedule."}</p>
          <div className={styles.fields} data-testid="pair-picker">
            {trigger("From", origin, "Choose a terminal")}
            {trigger("To", destination, "Choose a destination")}
            <button className={styles.start} disabled={!to} onClick={() => { dialog.current?.close(); start(to); }}>Next sailings</button>
          </div>
          <button className={styles.skip} onClick={dismiss}>Skip tour</button>
        </>
      )}
    </dialog>
  );
}
