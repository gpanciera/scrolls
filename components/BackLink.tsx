"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./BackLink.module.css";
import { asset } from "@/lib/site";

/** sessionStorage key holding the last Collection Search URL (query, filters, view). */
export const RETURN_KEY = "easpa:collection-return";

/**
 * "← Back to results" on record pages. Returns to the reader's last search, filters
 * and all; falls back to the full collection when they arrived some other way
 * (homepage, a shared link).
 */
export default function BackLink({ className }: { className?: string }) {
  const [href, setHref] = useState("/collection/");
  const [hasResults, setHasResults] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem(RETURN_KEY);
    if (saved) {
      /* eslint-disable react-hooks/set-state-in-effect -- read browser-only storage after hydration */
      setHref(saved);
      setHasResults(true);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, []);

  return (
    <Link href={href} className={`${styles.link} ${className ?? ""}`}>
      <span className={styles.icon} aria-hidden>
        <img src={asset("/figma/arrow-black.svg")} alt="" width={10.4667} height={7.8} />
      </span>
      <span>{hasResults ? "Back to results" : "Browse the collection"}</span>
    </Link>
  );
}
