/* eslint-disable @next/next/no-img-element */
import ArrowLink from "@/components/ArrowLink";
import FeaturedScroll from "@/components/FeaturedScroll";
import HeroScroll from "@/components/HeroScroll";
import { FEATURED_SCROLLS, HERO_SCROLL } from "@/lib/config";
import { getCollection } from "@/lib/ochre";
import styles from "./page.module.css";
import { asset } from "@/lib/site";

export default async function Home() {
  const collection = await getCollection();
  const featured = FEATURED_SCROLLS.flatMap(({ uuid, focusX }) => {
    const scroll = collection.find((s) => s.uuid === uuid);
    return scroll ? [{ scroll, focusX }] : [];
  });
  // Fall back to the first scrolls in the collection if the featured list is stale.
  const items = featured.length > 0 ? featured : collection.slice(0, 3).map((scroll) => ({ scroll, focusX: 0.5 }));
  const hero = collection.find((s) => s.uuid === HERO_SCROLL.uuid);

  return (
    <>
      <section className={styles.hero}>
        {hero?.imageService ? (
          <HeroScroll
            service={hero.imageService}
            label={hero.title}
            start={HERO_SCROLL.start}
            secondsPerScreen={HERO_SCROLL.secondsPerScreen}
            poster={asset("/figma/hero.png")}
          />
        ) : (
          <img src={asset("/figma/hero.png")} alt="" className={styles.heroImage} />
        )}
        <div className={styles.overlay} aria-hidden />
        <div className={styles.intro}>
          <div className={styles.titleBlock}>
            <p className={`eyebrow ${styles.heroEyebrow}`}>Center for the Art of East Asia</p>
            <h1 className={styles.heroTitle}>East Asian Scroll Paintings Archive</h1>
          </div>
          <div className={styles.introText}>
            <p className={styles.lede}>
              An open research archive preserving East Asian scroll and screen paintings in high resolution
            </p>
            <div className={styles.heroLinkRow}>
              <ArrowLink href="/collection/" variant="light">
                View all scrolls
              </ArrowLink>
            </div>
          </div>
        </div>
      </section>

      <div className={styles.spacer} />

      <div className={styles.collectionHeader}>
        <div>
          <p className="eyebrow">Digital Collection</p>
          <h2 className={`headline-med ${styles.h2}`}>Featured Scrolls</h2>
        </div>
        <ArrowLink href="/collection/">View all scrolls</ArrowLink>
      </div>

      <section className={styles.featured}>
        {items.map(({ scroll, focusX }) => (
          <FeaturedScroll key={scroll.uuid} scroll={scroll} focusX={focusX} />
        ))}
      </section>

      <div className={styles.bottomSpacer} />
    </>
  );
}
