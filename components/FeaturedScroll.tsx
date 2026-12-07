/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { croppedImageUrl, periodStyleLine } from "@/lib/iiif";
import type { Scroll } from "@/lib/types";
import styles from "./FeaturedScroll.module.css";

/** Full-width featured scroll: a 300px-tall strip of the painting with metadata below. */
export default function FeaturedScroll({ scroll, focusX }: { scroll: Scroll; focusX?: number }) {
  const src = croppedImageUrl(scroll, 1440 / 300, 2880, focusX);
  return (
    <Link href={`/scroll/${scroll.uuid}/`} className={styles.item}>
      <div className={styles.centered}>
        <div className={styles.viewport}>
          {src && <img src={src} alt="" loading="lazy" className={styles.image} />}
        </div>
        <div className={styles.metadata}>
          <p className={styles.title}>{scroll.title}</p>
          <div className={styles.details}>
            {scroll.artists.length > 0 && <p>{scroll.artists.join("; ")}</p>}
            <p>{periodStyleLine(scroll)}</p>
            {scroll.institution && <p>{scroll.institution}</p>}
          </div>
        </div>
      </div>
    </Link>
  );
}
