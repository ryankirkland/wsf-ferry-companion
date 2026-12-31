import { ChoicePicker } from "../ChoicePicker";
import styles from "./trip.module.css";

export function TerminalPicker({ label, placeholder, value, options, disabled, onSelect }: {
  label: "From" | "To";
  placeholder: string;
  value: string;
  options: [string, string][];
  disabled?: boolean;
  onSelect: (value: string) => void;
}) {
  const display = options.find(([id]) => id === value)?.[1] ?? placeholder;
  return (
    <div className={styles.terminal}>
      <span>{label}</span>
      <ChoicePicker label={`${label}, ${display}`} title={label === "From" ? "Departure terminal" : "Destination"}
        choices={options.map(([id, text]) => ({ id, text }))} value={value} disabled={disabled} onSelect={onSelect}
        trigger={<>{display}<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
          <path d="m4 7 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg></>} />
    </div>
  );
}
