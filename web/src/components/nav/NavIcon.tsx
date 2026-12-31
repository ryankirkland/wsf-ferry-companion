const icons = {
  map: <path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16" />,
  schedule: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m4 0h3M7 17h3"/></>,
  alerts: <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 6 2.5 8H3.5C3.5 15 6 15 6 9ZM10 20q2 2 4 0M12 2v1"/>,
  tour: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/></>,
  scenic: <path d="M2 15 9 5l5 7 3-4 5 7M6 10l3 1 2-2M2 19q2.5-2 5 0t5 0 5 0 5 0"/>,
  ambient: <><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8m-4-4v4M6 13a6 6 0 0 1 12 0"/></>,
  mcp: <path d="m10 4 2.4 6.6L19 13l-6.6 2.4L10 22l-2.4-6.6L1 13l6.6-2.4L10 4ZM19 2v6m-3-3h6"/>,
  about: <><circle cx="12" cy="12" r="9"/><path d="M11 11h1v5m-1 0h2m-1-9h.01"/></>,
  feedback: <path d="M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2ZM8 9h8m-8 4h5"/>,
  account: <><circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></>,
  more: <path strokeWidth="3.8" d="M5 12h.01M12 12h.01M19 12h.01"/>,
};

export function NavIcon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}
