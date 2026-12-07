/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { croppedImageUrl, periodStyleLine } from "@/lib/iiif";
import type { Scroll } from "@/lib/types";
import styles from "./ScrollCard.module.css";

export type CardScroll = Omit<Scroll, "fields" | "notes" | "description">;

/** Collection item card. `layout="list"` renders a horizontal row variant. */
export default function ScrollCard({ scroll, layout = "grid" }: { scroll: CardScroll; layout?: "grid" | "list" }) {
  const src = croppedImageUrl(scroll, 432 / 305, 960);
  const href = `/scroll/${scroll.uuid}/`;
  return (
    <article className={`${styles.card} ${layout === "list" ? styles.list : ""}`}>
      <Link href={href} className={styles.imageContainer} tabIndex={-1} aria-hidden>
        {src && <img src={src} alt="" loading="lazy" className={styles.image} />}
      </Link>
      <Link href={href} className={styles.metadata}>
        <h3 className={styles.title}>{scroll.title}</h3>
        <div className={styles.details}>
          {scroll.artists.length > 0 && <p>{scroll.artists.join("; ")}</p>}
          <p>{periodStyleLine(scroll)}</p>
          {scroll.institution && <p>{scroll.institution}</p>}
        </div>
      </Link>
    </article>
  );
}
