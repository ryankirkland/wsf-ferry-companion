import styles from "./Brand.module.css";

// Static across fleet updates. Keep the name as text for headings and links.
export const brand = (
  <span className={styles.brand}>
    <svg aria-hidden="true" viewBox="0 0 100 82" fill="currentColor">
      <path d="M49 1q1-2 2 0v9h5q2 0 2 2v4q0 2-2 2h-3l1 6h-8l1-6h-3q-2 0-2-2v-4q0-2 2-2h5z" />
      <path fill="var(--paper)" d="M44 12h5v3h-5zm7 0h5v3h-5z" />
      <path fill="var(--paper)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
        d="M5 72l7-18h4l4-12h5l-3-11h56l-3 11h5l4 12h4l7 18L85 79H15z" />
      <path fill="var(--accent)" d="M18 32l6-8q26-2 52 0l6 8zM15 43q0-2 3-2h64q3 0 3 2v1H15zM12 53h13v3H11zm63 0h13l1 3H75z" />
      <path d="M27 33h8l1 6h-7zm10 0h7v6h-6zm9 0h8v6h-8zm10 0h7l-1 6h-6zm9 0h8l-2 6h-7zM21 46h8v5H19zm10 0h8v5h-8zm10 0h8v5h-8zm10 0h8v5h-8zm10 0h8v5h-8zm10 0h8l2 5H71zM15 58h5v5h-6zm7 0h4v5h-4zm52 0h4v5h-4zm6 0h5l1 5h-6z" />
      <path d="M1 70h17l9 5V60q0-5 5-5h36q5 0 5 5v15l9-5h17q2 0 0 3l-9 8H10l-9-8q-2-3 0-3" />
      <path fill="var(--paper)" fillRule="evenodd"
        d="M42 77v-6l3-6h10l3 6v6h-3v-2H45v2zm3-7h10l-1.5-3h-7zM44 73a1 1 0 1 0 2 0 1 1 0 1 0-2 0m10 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0" />
    </svg>
    <span>Sound<br />Ferries</span>
  </span>
);
