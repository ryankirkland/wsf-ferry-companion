"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Ref } from "react";
import styles from "./guide.module.css";

const supportPages = new Set(["/about/", "/feedback/", "/privacy/", "/terms/", "/mcp/"]);

export function ConstructionNotice({ replay, onReplay }: { replay: Ref<HTMLButtonElement>; onReplay: () => void }) {
  const path = usePathname().replace(/\/?$/, "/");
  return (
    <div className={styles.footer} data-testid="construction-notice">
      {!supportPages.has(path) && (
        <>
          <Link href="/about/" prefetch={false}>
            <span className={styles.fullSource}>About · WSDOT data &amp; sources</span>
            <span className={styles.briefSource}>About</span>
          </Link>
          <Link href={"/feedback/?from=" + encodeURIComponent(path)} prefetch={false}>Feedback</Link>
        </>
      )}
      <button ref={replay} onClick={onReplay}>Quick tour</button>
    </div>
  );
}
