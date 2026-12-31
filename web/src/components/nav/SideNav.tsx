"use client";

// Persistent navigation for every page that isn't the map (owner's walk,
// 2026-08-19: "the sidebar menu should stay displayed on any page that
// isn't the map"). Wide screens get this fixed rail in the column's left
// margin; narrow screens keep the boat-button drawer, rendered by the
// shared root layout.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useReplayTour, useTourAlertsNavigation } from "../chrome/RouteTour";
import { brand } from "@/components/chrome/Brand";
import styles from "./nav.module.css";

const LINKS = [
  { href: "/trip", label: "Sailing schedule" },
  { href: "/alerts", label: "Ferry Alerts" },
  { href: "/ambient", label: "Ambient mode" },
  { href: "/crossing", label: "Scenic crossing" },
  { href: "/account", label: "Account" },
  { href: "/mcp/", label: "Sound Ferries MCP" },
  { href: "/about/", label: "About" },
];

export function SideNav() {
  const replay = useReplayTour();
  const tourAlerts = useTourAlertsNavigation();
  const pathname = usePathname();
  return (
    <nav className={styles.sideNav} aria-label="Site">
      <Link href="/">{brand}</Link>
      <Link href="/" data-guide="homeDesktop" className={styles.sideNavBack}>
        ← Back to map
      </Link>
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          data-guide={l.href === "/alerts" ? "serviceDesktop" : undefined}
          onNavigate={l.href === "/alerts" ? tourAlerts : undefined}
          aria-current={pathname === l.href || pathname.startsWith(`${l.href}/`) ? "page" : undefined}
        >
          {l.label}
        </Link>
      ))}
      {replay && <button onClick={event => replay(event.currentTarget)}>Quick tour</button>}
    </nav>
  );
}
