import type { Scroll } from "./types";

/**
 * IIIF Image API URL for a crop of the scroll at the given aspect ratio, centred
 * horizontally on `focusX` (0–1). Handscrolls can be 100,000+ px wide, so we ask the
 * image server for just the region we need rather than scaling the whole painting.
 */
export function croppedImageUrl(
  scroll: Pick<Scroll, "imageService" | "width" | "height">,
  aspect: number,
  maxWidth: number,
  focusX = 0.5,
): string | null {
  const { imageService: service, width: w, height: h } = scroll;
  if (!service) return null;
  if (!w || !h) return `${service}/full/${maxWidth},/0/default.jpg`;

  let rw = w;
  let rh = h;
  if (w / h > aspect) rw = Math.round(h * aspect);
  else rh = Math.round(w / aspect);
  const x = Math.round(Math.min(Math.max(w * focusX - rw / 2, 0), w - rw));
  const y = Math.round((h - rh) / 2);
  const size = `!${maxWidth},${Math.round(maxWidth / aspect)}`;
  return `${service}/${x},${y},${rw},${rh}/${size}/0/default.jpg`;
}

/**
 * Strip the vocabulary qualifiers OCHRE puts on concept labels, e.g.
 * "Japanese (culture or style)" or "Ming (culture, period, and styles)".
 */
export function displayTerm(term: string): string {
  return term.replace(/\s*\((?:culture|period|style)[^)]*\)\s*$/i, "");
}

/** Second metadata line used on cards: "14th century CE | Asian | Japanese | Kamakura". */
export function periodStyleLine(scroll: Pick<Scroll, "periods" | "style">): string {
  return [...scroll.periods, ...scroll.style.map(displayTerm)].join(" | ");
}

/**
 * Build a IIIF Presentation 3 manifest for Clover. OCHRE lists an ARK manifest URL
 * for each scroll, but most of them don't resolve yet, so we generate one from the
 * IIIF image service (which works for every scroll).
 */
export function buildManifest(scroll: Scroll) {
  // Fragment ids on the item's permanent URL: valid URIs that point back at the OCHRE record.
  const id = `${scroll.persistentUrl}#manifest`;
  const canvasId = `${scroll.persistentUrl}#canvas-1`;
  const service = scroll.imageService!;
  return {
    "@context": "http://iiif.io/api/presentation/3/context.json",
    id,
    type: "Manifest",
    label: { en: [scroll.title] },
    items: [
      {
        id: canvasId,
        type: "Canvas",
        width: scroll.width ?? 1000,
        height: scroll.height ?? 1000,
        items: [
          {
            id: `${canvasId}-page`,
            type: "AnnotationPage",
            items: [
              {
                id: `${canvasId}-painting`,
                type: "Annotation",
                motivation: "painting",
                target: canvasId,
                body: {
                  id: `${service}/full/max/0/default.jpg`,
                  type: "Image",
                  format: "image/jpeg",
                  width: scroll.width ?? undefined,
                  height: scroll.height ?? undefined,
                  service: [{ id: service, type: "ImageService3", profile: scroll.imageProfile ?? "level1" }],
                },
              },
            ],
          },
        ],
      },
    ],
  };
}

/** Use OCHRE's listed manifest when it actually resolves; otherwise generate one. */
export async function resolveManifest(scroll: Scroll): Promise<object | null> {
  if (scroll.manifestHref) {
    try {
      const res = await fetch(scroll.manifestHref);
      if (res.ok && res.headers.get("content-type")?.includes("json")) {
        const text = await res.text();
        if (text.trim().startsWith("{")) return JSON.parse(text);
      }
    } catch {
      // fall through to the generated manifest
    }
  }
  if (!scroll.imageService) return null;
  return buildManifest(scroll);
}
