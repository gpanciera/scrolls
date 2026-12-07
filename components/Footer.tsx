import { FaFacebookF, FaInstagram, FaTwitter } from "react-icons/fa";
import styles from "./Footer.module.css";
import SvgUChicagoLogoNew from "./UChicagoLogoNew";

/*
 * CAEA site footer, ported from the CAEA website's styled-components footer.
 * External links use plain anchors (next/link is for in-site navigation).
 */

const OTHER_LINKS = [
  { href: "mailto:caea@uchicago.edu", label: "Email Us" },
  { href: "https://eepurl.com/huJ6Ef", label: "Newsletter" },
  { href: "https://arthistory.uchicago.edu/", label: "Department of Art History" },
  { href: "https://directory.uchicago.edu/", label: "University Directory" },
  { href: "https://visit.uchicago.edu/", label: "Visiting UChicago" },
  { href: "https://accessibility.uchicago.edu/", label: "Accessibility" },
];

const SOCIAL_LINKS = [
  { href: "https://www.facebook.com/cartesia.at.uchicago/", label: "Facebook", Icon: FaFacebookF },
  { href: "https://twitter.com/uchicarteasia", label: "Twitter", Icon: FaTwitter },
  { href: "https://www.instagram.com/uchicagocarteasia/", label: "Instagram", Icon: FaInstagram },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <p className={styles.centerInfo}>
        Established in 2003 by the Department of Art History and directed by Wu Hung, the Center for the Art of
        East Asia (CAEA) aims to facilitate and support teaching and research in the rapidly growing field of East
        Asian art at the University of Chicago.
      </p>

      <div className={styles.main}>
        <div className={styles.logo}>
          <a href="https://www.uchicago.edu" aria-label="University of Chicago" target="_blank" rel="noreferrer">
            <SvgUChicagoLogoNew aria-hidden focusable="false" />
          </a>
        </div>

        <address className={styles.address}>
          <a href="https://caea.uchicago.edu" target="_blank" rel="noreferrer">
            <strong>Center for the Art of East Asia</strong>
          </a>
          <p>The University of Chicago</p>
          <p>Cochrane-Woods Art Center</p>
          <p>5540 South Greenwood Ave.</p>
          <p>Chicago, IL 60637</p>
        </address>

        <nav className={styles.otherLinks} aria-label="Center for the Art of East Asia">
          {OTHER_LINKS.map(({ href, label }) => (
            <a key={href} href={href} target="_blank" rel="noreferrer">
              {label}
            </a>
          ))}
        </nav>

        <div className={styles.social}>
          {SOCIAL_LINKS.map(({ href, label, Icon }) => (
            <a key={href} href={href} aria-label={label} target="_blank" rel="noreferrer">
              <Icon aria-hidden />
            </a>
          ))}
        </div>
      </div>

      {/* Static export: the year is fixed when the site is built. */}
      <p className={styles.copyright}>© {new Date().getFullYear()} The University of Chicago</p>
    </footer>
  );
}
