import { useId, useRef, type ReactNode } from "react";
import styles from "./account/alerts.module.css";

type Choice = { id: string; text: string; section?: string };

export function ChoicePicker({ title, label, trigger, choices, value, preferred, onSelect, disabled, alerts }: {
  title: string;
  label: string;
  trigger: ReactNode;
  choices: Choice[];
  value: string;
  preferred?: string;
  onSelect: (value: string) => void;
  disabled?: boolean;
  alerts?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  function open(event: React.MouseEvent<HTMLButtonElement>) {
    event.currentTarget.focus({ preventScroll: true });
    const panel = dialog.current!;
    panel.showModal();
    const current = panel.querySelector<HTMLButtonElement>("[data-preferred]")
      ?? panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?? panel.querySelector<HTMLButtonElement>("button[value]");
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
      <button type="button" className={alerts ? styles.filterButton : undefined}
        disabled={disabled} data-guide={alerts ? "alerts" : undefined}
        aria-haspopup="dialog" aria-label={label} onClick={open}>
        {trigger}
      </button>
      <dialog className={styles.routePicker} ref={dialog} aria-labelledby={heading}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <header>
            <h2 id={heading}>{title}</h2>
            <button type="button" aria-label={alerts ? "Close route filter" : "Close"} onClick={() => dialog.current?.close()}>×</button>
          </header>
          <div className={styles.routeChoices}>
            {choices.map(({ id, text, section }) => (
              <div key={id}>
                {section && <h3>{section}</h3>}
                <button type="button" data-guide={alerts ? "alertRoute" : undefined}
                  data-preferred={preferred === id || undefined} value={id} aria-pressed={value === id}
                  onClick={() => {
                    onSelect(id);
                    dialog.current?.close();
                  }}>
                  {text}{preferred === id && <small>Your crossing</small>}
                  {value === id && <span aria-hidden="true">✓</span>}
                </button>
              </div>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
