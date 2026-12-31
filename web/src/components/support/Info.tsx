import { WelcomeSound } from "../chrome/WelcomeSound";
import Link from "next/link";
import type { ReactNode } from "react";
import trip from "@/components/trip/trip.module.css";
import styles from "./support.module.css";

const headings = {
  mcp: <>Sound Ferries <span>for AI</span></>,
  terms: "Terms of use",
  privacy: "Privacy",
  about: <>About <span>Sound Ferries</span></>,
  feedback: <>Send <span>feedback</span></>,
};

export function Info({ page, children }: { page: keyof typeof headings; children: ReactNode }) {
  const illustrated = page === "mcp" || page === "about" || page === "feedback";
  const feedback = "/feedback/?from=" + encodeURIComponent(`/${page}/`);
  return (
    <main className={trip.page}>
      <div className={trip.column}>
        <article className={styles.article} data-illustrated={illustrated}>
          {illustrated ? (
            <header className={styles.hero}>
              <WelcomeSound compact />
              <h1>{headings[page]}</h1>
            </header>
          ) : (
            <>
              <Link href="/" className={styles.home}>← Sound Ferries</Link>
              <h1 className="display">{headings[page]}</h1>
            </>
          )}
          {children}
          <nav aria-label="About and support">
            {page !== "feedback" && <Link href={feedback}>Send feedback</Link>}
            {page !== "about" && <Link href="/about/">About</Link>}
            {page !== "privacy" && <Link href="/privacy/">Privacy</Link>}
            {page !== "terms" && <Link href="/terms/">Terms</Link>}
          </nav>
        </article>
      </div>
    </main>
  );
}
