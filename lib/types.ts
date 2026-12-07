export type MetadataField = {
  label: string;
  values: string[];
};

/** A scroll painting, normalized from an OCHRE Resource for the UI. */
export type Scroll = {
  uuid: string;
  title: string;
  ark: string | null;
  /** IIIF Image API service base, e.g. https://iiif-image.lib.uchicago.edu/ark:61001/xxx/file.vaf.tif */
  imageService: string | null;
  /** Image dimensions and IIIF compliance level, read from the image server's info.json at build time. */
  width: number | null;
  height: number | null;
  imageProfile: string | null;
  artists: string[];
  institution: string | null;
  culture: string[];
  style: string[];
  periods: string[];
  /** Sortable start year, derived from the OCHRE "Date" property (e.g. "1300/1399"). */
  startYear: number | null;
  subjects: string[];
  genres: string[];
  description: string | null;
  notes: string[];
  copyright: string | null;
  /** IIIF manifest URL listed in OCHRE (may not resolve). */
  manifestHref: string | null;
  persistentUrl: string;
  /** Full metadata for the record page, in OCHRE order. */
  fields: MetadataField[];
};
