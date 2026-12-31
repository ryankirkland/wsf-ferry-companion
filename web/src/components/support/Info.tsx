import Link from "next/link";
import type { ReactNode } from "react";
import trip from "@/components/trip/trip.module.css";
import styles from "./support.module.css";

export function Info({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={trip.page}>
      <div className={trip.column}>
        <article className={styles.article}>
          <Link href="/" className={styles.home}>← Sound Ferries</Link>
          <h1 className="display">{title}</h1>
          {children}
          <nav aria-label="About and support">
            <Link href="/feedback/">Send feedback</Link>
            <Link href="/about/">About</Link>
            <Link href="/privacy/">Privacy</Link>
            <Link href="/terms/">Terms</Link>
          </nav>
        </article>
      </div>
    </main>
  );
}
