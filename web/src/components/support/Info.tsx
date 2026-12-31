import { WelcomeSound } from "../chrome/WelcomeSound";
import Link from "next/link";
import type { ReactNode } from "react";
import trip from "@/components/trip/trip.module.css";
import styles from "./support.module.css";

const headings = {
  mcp: <>Sound Ferries <span>for AI</span></>,
  about: <>About <span>Sound Ferries</span></>,
  feedback: <>Send <span>feedback</span></>,
};

type InfoProps = { children: ReactNode } & (
  | { page: keyof typeof headings; title?: never }
  | { title: string; page?: never }
);

export function Info({ title, page, children }: InfoProps) {
  return (
    <main className={trip.page}>
      <div className={trip.column}>
        <article className={styles.article} data-illustrated={!!page}>
          {page ? (
            <header className={styles.hero}>
              <WelcomeSound compact />
              <h1>{headings[page]}</h1>
            </header>
          ) : (
            <>
              <Link href="/" className={styles.home}>← Sound Ferries</Link>
              <h1 className="display">{title}</h1>
            </>
          )}
          {children}
          <nav aria-label="About and support">
            {page !== "feedback" && <Link href="/feedback/">Send feedback</Link>}
            {page !== "about" && <Link href="/about/">About</Link>}
            <Link href="/privacy/">Privacy</Link>
            <Link href="/terms/">Terms</Link>
          </nav>
        </article>
      </div>
    </main>
  );
}
