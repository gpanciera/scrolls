# East Asian Scroll Paintings Archive — prototype

Next.js static-export prototype of the EASPA Figma designs (Homepage, Collection Search,
Record Page). Data and images come live from UChicago OCHRE and the UChicago IIIF image
server; the image viewer is [Clover 4](https://clover.iiif.library.northwestern.edu/docs) (`@nulib/clover`).

```sh
npm install
npm run dev      # http://localhost:3000/scrolls/
npm run build    # static site in ./out (fetches OCHRE at build time)
```

Rebuild to pick up changes made in OCHRE.

The site is served from a subfolder, https://caea-test.lib.uchicago.edu/scrolls/, so
every URL starts with `/scrolls`. Upload the *contents* of `out/` into that folder. The
prefix is set once, as `BASE_PATH` in `lib/site.ts`: Next.js adds it to its own files,
fonts and links, and `asset()` adds it to plain `<img>` paths for files in `public/`.
To deploy somewhere else, change it there and rebuild. To preview the build locally,
serve it from a folder that holds `out/` under the name `scrolls`.

## Where the data comes from

| | OCHRE |
|---|---|
| Collection | Set `71edaabb-1916-4300-b317-6a14a23693e3` ("Scroll paintings"), linked from the website Collection element `3c87fcfd-…` |
| Each scroll | Resource fetched with `ochre-sdk` `fetchItem` (properties, periods, notes, copyright) |
| Images | IIIF Image API service from each item's thumbnail (`iiif-image.lib.uchicago.edu/ark:61001/…`) |
| Viewer manifest | OCHRE's ARK manifest when it resolves; otherwise generated at build time from the image service (`lib/iiif.ts`) |

Collection facets map to OCHRE properties: Source → *Holding institution*, Culture →
*Cultural context*, Period → item periods, Subject → *Subject*.

## Key files

- `lib/config.ts` — collection Set UUID and featured scrolls (with crop focus)
- `lib/ochre.ts` — build-time fetch + normalization to the `Scroll` model
- `lib/iiif.ts` — IIIF crop URLs and manifest generation
- `components/CollectionSearch.tsx` — client-side search, facets, sort, grid/list (state in the URL)
- `components/ScrollViewer.tsx` — Clover 4 `Canvas` + autoscroll controls (via its `onReady` handle)
- `public/figma/` — static assets exported from Figma

## Notes

- **No image downloads.** Scrolls are shown only as tiles in the viewer; the site does not
  link to OCHRE's download options (full-resolution TIFF), the IIIF `info.json`, or image
  URLs, and the permanent URL is shown as text, not a link. Cards and featured strips are
  small cropped JPEGs (≤960px / ≤2880px wide). The image server itself caps whole-image
  requests at 3000px (`maxWidth`/`maxHeight`); the 256px tiles are full resolution, as
  deep zoom requires. Real enforcement has to happen on the image server, not in this site.
- **Image dimensions** aren't in OCHRE; `lib/ochre.ts` reads them (and the IIIF level)
  from each image's `info.json` at build time. They're required for the viewer manifest
  (canvas size) and for computing crop regions.

- `app/globals.css` puts base resets in `@layer reset`, declared before Clover's
  `@layer clover`. Keep element-level resets (e.g. `button`) in that layer, or they will
  override Clover's styling.

- Fonts: Rothek and Geist are self-hosted from `public/fonts` (via `next/font/local`);
  DM Sans (eyebrow labels) comes from Google Fonts.
- The footer is ported from the CAEA website (logo: `components/UChicagoLogoNew.js`;
  breakpoints from its scTheme, listed in `components/Footer.module.css`).
- "About" and the language switcher are visual only.
