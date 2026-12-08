/**
 * OCHRE identifiers for the East Asian Scroll Paintings Archive.
 *
 * COLLECTION_SET_UUID is the "Scroll paintings" Set. It was found by following the
 * links of the website "Collection" element (3c87fcfd-0964-445a-a679-c7360c070404),
 * which points at this Set as its data source.
 */
export const COLLECTION_SET_UUID = "71edaabb-1916-4300-b317-6a14a23693e3";

/**
 * Scrolls shown in the homepage "Featured Scrolls" section, in order. `focusX` is the
 * horizontal centre of the cropped strip (0 = left edge, 1 = right edge), so the crop
 * can land on the painting rather than on colophons or mounting.
 */
export const FEATURED_SCROLLS: { uuid: string; focusX?: number }[] = [
  { uuid: "c0e2e083-d251-4d23-8c88-b3b247ff3b85", focusX: 0.72 }, // Invitation to Reclusion at Jingxi
  { uuid: "d904706b-99b0-4dc5-a543-dc7902d9b998" }, // Awaiting Crossing at the Mountain Pass in Summer
  { uuid: "f02682fd-3a78-410f-bc87-fd9c047b43ca" }, // Eighteen Songs of a Nomad Flute
];

export const LANGUAGES = ["eng"] as const;

/**
 * The homepage hero: a live, tiled view of one scroll that drifts slowly leftward (the
 * direction a handscroll is read). `start` is the opening view in the image's own pixels:
 * its left edge and the band of the painting the hero shows top to bottom. The width
 * follows the hero's shape. These numbers frame the procession with banners from the
 * Figma hero image (the 15th song).
 */
export const HERO_SCROLL = {
  uuid: "f02682fd-3a78-410f-bc87-fd9c047b43ca", // Eighteen Songs of a Nomad Flute
  start: { x: 42500, y: 1322, height: 1172 },
  /** Seconds to drift one hero-width. (The record page viewer's autoscroll has its own
   * speed, SECONDS_PER_SCREEN in components/ScrollViewer.tsx.) */
  secondsPerScreen: 120,
};
