/**
 * Where the site is served from: https://caea-test.lib.uchicago.edu/scrolls/. Next.js
 * prefixes its own files, fonts and <Link> hrefs with this (next.config.ts `basePath`);
 * plain <img> paths to files in public/ need `asset()`. Change it here only.
 */
export const BASE_PATH = "/scrolls";

/** A file in public/, at its served URL: `asset("/figma/close.svg")`. */
export const asset = (path: string) => `${BASE_PATH}${path}`;
