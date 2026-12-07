import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import localFont from "next/font/local";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";

// Self-hosted from public/fonts. Next preloads every file listed here on every page,
// so list only the weights the site uses (a preloaded file that goes unused makes
// the browser warn). Rothek: Normal (400) only.
const rothek = localFont({
  variable: "--font-rothek",
  src: [{ path: "../public/fonts/Rothek/rothek-normal.woff2", weight: "400", style: "normal" }],
});
// Static weights rather than the variable Geist[wght].woff2: the brackets in that
// filename get percent-encoded in the preload link but not in the @font-face URL, so
// the browser fetched it twice and warned that the preload went unused.
const geist = localFont({
  variable: "--font-geist",
  src: [
    { path: "../public/fonts/Geist/webfonts/Geist-ExtraLight.woff2", weight: "200", style: "normal" },
    { path: "../public/fonts/Geist/webfonts/Geist-Regular.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/Geist/webfonts/Geist-SemiBold.woff2", weight: "600", style: "normal" },
  ],
});
// Bold is only used by the collection page's "Show all", so it isn't preloaded.
const geistBold = localFont({
  variable: "--font-geist-bold",
  src: [{ path: "../public/fonts/Geist/webfonts/Geist-Bold.woff2", weight: "700", style: "normal" }],
  preload: false,
});
// Only the homepage's eyebrow labels use DM Sans, so don't preload it everywhere.
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], weight: ["600"], preload: false });

export const metadata: Metadata = {
  title: {
    default: "East Asian Scroll Paintings Archive",
    template: "%s | East Asian Scroll Paintings Archive",
  },
  description:
    "An open research archive preserving East Asian scroll and screen paintings in high resolution.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${geistBold.variable} ${dmSans.variable} ${rothek.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
