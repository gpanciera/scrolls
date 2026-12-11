import "server-only";
import { fetchItem, type Property, type PropertyValueContent, type Resource } from "ochre-sdk";
import { COLLECTION_SET_UUID, LANGUAGES } from "./config";
import type { MetadataField, Scroll } from "./types";

/*
 * Build-time data access. Everything here runs during `next build` (static export),
 * so the generated site is plain HTML/JSON with images served live from the
 * UChicago IIIF image server.
 */

const LANG = "eng";

function valueText(value: PropertyValueContent): string {
  const label = value.label?.getText(LANG)?.trim();
  if (label) return label;
  return String(value.content ?? "").trim();
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

/** Every value of every property (at any depth) whose variable label matches. */
function valuesOf(properties: Property[], variableLabel: string): string[] {
  const out: string[] = [];
  const walk = (props: Property[]) => {
    for (const p of props) {
      if (p.variable.label.getText(LANG) === variableLabel) {
        out.push(...p.values.map(valueText));
      }
      walk(p.properties);
    }
  };
  walk(properties);
  return unique(out);
}

/**
 * Flatten OCHRE's nested properties into label/value rows. Grouping properties
 * (e.g. "Feature: Agent") only organise their children, so they are skipped and
 * their children are listed instead. Repeated variables (e.g. two "Artist"
 * properties) are merged into one row.
 */
function flattenFields(properties: Property[]): MetadataField[] {
  const rows = new Map<string, string[]>();
  const walk = (props: Property[]) => {
    for (const p of props) {
      if (p.properties.length > 0) {
        walk(p.properties);
        continue;
      }
      const label = p.variable.label.getText(LANG);
      rows.set(label, unique([...(rows.get(label) ?? []), ...p.values.map(valueText)]));
    }
  };
  walk(properties);
  return [...rows].map(([label, values]) => ({ label, values }));
}

function parseStartYear(date: string | undefined): number | null {
  if (!date) return null;
  const match = /^-?\d{1,4}/.exec(date);
  return match ? Number(match[0]) : null;
}

type IiifInfo = { width: number; height: number; profile?: string };

async function fetchImageInfo(service: string): Promise<IiifInfo | null> {
  try {
    const res = await fetch(`${service}/info.json`);
    if (!res.ok) return null;
    const info = (await res.json()) as IiifInfo;
    return { width: info.width, height: info.height, profile: info.profile };
  } catch {
    return null;
  }
}

/* 
  Converts one OCHRE record, as ochre-sdk returns it, into this app's own Scroll type (lib/types.ts). Every page and component uses Scroll, so this is the only function that needs to know how OCHRE structures its data.

  1. Image service. It takes the thumbnail URL from OCHRE and strips the request off the end (/full/.../default.jpg). What's left is the IIIF image service address. If there's no thumbnail, it builds the address from the ARK id instead.
  2. Image size. It requests that service's info.json to get the pixel width and height and the server's IIIF profile. OCHRE doesn't store these, and both the viewer manifest and the image crops need them.
  3. Text fields. It reads the title, periods, notes, description and copyright in English (LANG).
  4. Facet fields. It pulls specific properties by label into typed fields, such as Artist, Holding institution, Cultural context and Subject. The collection search filters and sorts on these.
  5. Display list. It builds fields, the ordered label/value list shown on the record page. That's the title, all the record's properties (flattenFields), then Period, Summary, Notes, Credit Line and Permanent URL, with empty entries dropped.
*/
async function toScroll(item: Resource): Promise<Scroll> {
  const props = item.properties;
  const title = item.identification.label.getText(LANG);
  const ark = valuesOf(props, "ARK id")[0] ?? null;
  
  // console.log("🚀 ~ ark:", ark);

  // OCHRE thumbnail is a IIIF Image API URL; strip the request to get the service base. If no thumbnail, build url from ARK id instead
  const imageService =
    item.image?.href?.replace(/\/full\/[^/]+\/\d+\/default\.\w+$/, "") ??
    (ark ? `https://iiif-image.lib.uchicago.edu/${ark}/file.vaf.tif` : null);
  
  // console.log("🚀 ~ imageService:", imageService);
  
  const info = imageService ? await fetchImageInfo(imageService) : null;

  const periods = item.periods.map((p) => p.identification.label.getText(LANG));
  const notes = item.notes.map((n) => n.content.getText(LANG)).filter(Boolean);
  const description = item.description?.getText(LANG) || null;
  const copyright = item.copyright?.getText(LANG) || null;

  const fields: MetadataField[] = [
    { label: "Title", values: [title] },
    ...flattenFields(props),
  ];
  if (periods.length) fields.push({ label: "Period", values: periods });
  if (description) fields.push({ label: "Summary", values: [description] });
  if (notes.length) fields.push({ label: "Notes", values: notes });
  if (copyright) fields.push({ label: "Credit Line", values: [copyright] });
  // Images are only presented as tiles in the viewer: no image, info.json or download
  // links (OCHRE's downloadOptions include the full-resolution TIFF). The permanent URL
  // is shown for citation but not linked, since its landing page can offer downloads.
  fields.push({ label: "Permanent URL", values: [item.persistentUrl ?? ""] });

  return {
    uuid: item.uuid,
    title,
    ark,
    imageService,
    width: info?.width ?? null,
    height: info?.height ?? null,
    imageProfile: info?.profile ?? null,
    artists: valuesOf(props, "Artist"),
    institution: valuesOf(props, "Holding institution")[0] ?? null,
    culture: valuesOf(props, "Cultural context"),
    style: valuesOf(props, "Style"),
    periods,
    startYear: parseStartYear(valuesOf(props, "Date")[0]),
    subjects: valuesOf(props, "Subject"),
    genres: valuesOf(props, "Genre"),
    description,
    notes,
    copyright,
    manifestHref: item.href,
    persistentUrl: item.persistentUrl ?? "",
    fields: fields.filter((f) => f.values.some(Boolean)),
  };
}

async function loadCollection(): Promise<Scroll[]> {
  const set = await fetchItem(COLLECTION_SET_UUID, {
    category: "set",
    containedItemCategory: "resource",
    languages: [...LANGUAGES],
  });
  if (set.error != null) throw new Error(`Failed to fetch OCHRE set: ${set.error}`);
  
  // console.log("🚀 ~ set:", set);

  // The Set listing carries abridged items; fetch each full record for its properties.
  const uuids = set.item.items.map((i) => i.uuid);
  return Promise.all(
    uuids.map(async (uuid) => {
      const res = await fetchItem(uuid, { category: "resource", languages: [...LANGUAGES] });
      // console.log("🚀 ~ res:", res);
      if (res.error != null) throw new Error(`Failed to fetch OCHRE item ${uuid}: ${res.error}`);
      return toScroll(res.item as Resource);
    }),
  );
}

// Memoised per build worker so each page doesn't refetch the collection.
let collectionPromise: Promise<Scroll[]> | null = null;

export function getCollection(): Promise<Scroll[]> {
  // only run loadCollection if we haven't already done so
  collectionPromise ??= loadCollection();
  return collectionPromise;
}

export async function getScroll(uuid: string): Promise<Scroll | undefined> {
  return (await getCollection()).find((s) => s.uuid === uuid);
}
