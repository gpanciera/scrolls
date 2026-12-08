/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import styles from "./ArrowLink.module.css";
import { asset } from "@/lib/site";

type Props = {
  href: string;
  children: React.ReactNode;
  variant?: "light" | "dark";
  className?: string;
};

/** "View all scrolls →" style link from the Figma design. */
export default function ArrowLink({ href, children, variant = "dark", className }: Props) {
  return (
    <Link href={href} className={`${styles.link} ${styles[variant]} ${className ?? ""}`}>
      <span>{children}</span>
      <span className={styles.icon} aria-hidden>
        <span className={styles.vector}>
          <img
            src={variant === "light" ? asset("/figma/arrow-white.svg") : asset("/figma/arrow-black.svg")}
            alt=""
            width={10.4667}
            height={7.8}
          />
        </span>
      </span>
    </Link>
  );
}
