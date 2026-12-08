import Link from "next/link";
import styles from "./Header.module.css";

export default function Header() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.home}>
        East Asian Scroll Paintings Archive [INTERNAL PROTOTYPE]
      </Link>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/collection/" className={styles.link}>
          Collection
        </Link>
        {/* About page and translations are not part of this prototype. */}
        <span className={styles.link} aria-disabled="true">
          About
        </span>
        <span className={styles.lang}>
          <span aria-current="true">Eng</span>
          {"  |  "}
          <span lang="zh">中文</span>
          {"  |  "}
          <span lang="ja">日本語</span>
        </span>
      </nav>
    </header>
  );
}
