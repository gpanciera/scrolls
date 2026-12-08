"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import { displayTerm } from "@/lib/iiif";
import { RETURN_KEY } from "./BackLink";
import ScrollCard, { type CardScroll } from "./ScrollCard";
import styles from "./CollectionSearch.module.css";
import { asset, BASE_PATH } from "@/lib/site";

type SearchScroll = CardScroll & { searchText: string };

type FacetKey = "source" | "culture" | "period" | "subject";

type FacetDef = {
  key: FacetKey;
  label: string;
  values: (s: SearchScroll) => string[];
  order: "count" | "alpha";
  showCounts: boolean;
  /** Number of options shown before "Show all". */
  limit?: number;
};

const FACETS: FacetDef[] = [
  { key: "source", label: "Source", values: (s) => (s.institution ? [s.institution] : []), order: "count", showCounts: true },
  { key: "culture", label: "Culture", values: (s) => s.culture.map(displayTerm), order: "count", showCounts: true },
  { key: "period", label: "Period", values: (s) => s.periods, order: "count", showCounts: true },
  { key: "subject", label: "Subject", values: (s) => s.subjects, order: "alpha", showCounts: false, limit: 15 },
];

type Scope = "all" | "title" | "artist";
type SortKey = "title" | "date-asc" | "date-desc" | "artist";
type Layout = "grid" | "list";
type Filters = Record<FacetKey, string[]>;

const EMPTY_FILTERS: Filters = { source: [], culture: [], period: [], subject: [] };

const SORTS: Record<SortKey, { label: string; compare: (a: SearchScroll, b: SearchScroll) => number }> = {
  title: { label: "Title", compare: (a, b) => a.title.localeCompare(b.title) },
  "date-asc": { label: "Date (oldest)", compare: (a, b) => (a.startYear ?? 9999) - (b.startYear ?? 9999) },
  "date-desc": { label: "Date (newest)", compare: (a, b) => (b.startYear ?? -9999) - (a.startYear ?? -9999) },
  artist: { label: "Artist", compare: (a, b) => (a.artists[0] ?? "~").localeCompare(b.artists[0] ?? "~") },
};

function matchesQuery(s: SearchScroll, query: string, scope: Scope): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack =
    scope === "title"
      ? s.title
      : scope === "artist"
        ? s.artists.join(" ")
        : [s.title, ...s.artists, s.institution, ...s.culture, ...s.style, ...s.periods, ...s.subjects, ...s.genres, s.searchText].join(" ");
  const text = haystack.toLowerCase();
  return q.split(/\s+/).every((term) => text.includes(term));
}

function matchesFilters(s: SearchScroll, filters: Filters, except?: FacetKey): boolean {
  return FACETS.every((f) => {
    if (f.key === except) return true;
    const selected = filters[f.key];
    if (selected.length === 0) return true;
    const values = f.values(s);
    return selected.some((v) => values.includes(v));
  });
}

/* ---------- URL state (static export: no server, so sync to the query string) ---------- */

function readUrlState() {
  const p = new URLSearchParams(window.location.search);
  const filters: Filters = { ...EMPTY_FILTERS };
  for (const f of FACETS) filters[f.key] = p.getAll(f.key);
  return {
    query: p.get("q") ?? "",
    scope: (p.get("scope") as Scope) || "all",
    sort: (p.get("sort") as SortKey) || "title",
    layout: (p.get("view") as Layout) || "grid",
    filters,
  };
}

function writeUrlState(state: { query: string; scope: Scope; sort: SortKey; layout: Layout; filters: Filters }) {
  const p = new URLSearchParams();
  if (state.query) p.set("q", state.query);
  if (state.scope !== "all") p.set("scope", state.scope);
  if (state.sort !== "title") p.set("sort", state.sort);
  if (state.layout !== "grid") p.set("view", state.layout);
  for (const f of FACETS) state.filters[f.key].forEach((v) => p.append(f.key, v));
  const qs = p.toString();
  const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", url);
  // Lets a record page's Back link return to these exact results.
  // Saved without the base path: the back link is a <Link>, which adds it again.
  const route = url.startsWith(BASE_PATH) ? url.slice(BASE_PATH.length) || "/" : url;
  sessionStorage.setItem(RETURN_KEY, route);
}

/* ---------- Component ---------- */

export default function CollectionSearch({ scrolls }: { scrolls: SearchScroll[] }) {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [sort, setSort] = useState<SortKey>("title");
  const [layout, setLayout] = useState<Layout>("grid");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [optionsOpen, setOptionsOpen] = useState(false);
  // On narrow screens the filters fold away behind one button (the CSS shows them
  // always on wider ones, where this does nothing).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const s = readUrlState();
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from the URL after hydration */
    setDraft(s.query);
    setQuery(s.query);
    setScope(s.scope);
    setSort(s.sort);
    setLayout(s.layout);
    setFilters(s.filters);
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (hydrated) writeUrlState({ query, scope, sort, layout, filters });
  }, [hydrated, query, scope, sort, layout, filters]);

  const queryMatches = useMemo(() => scrolls.filter((s) => matchesQuery(s, query, scope)), [scrolls, query, scope]);

  const results = useMemo(
    () => queryMatches.filter((s) => matchesFilters(s, filters)).sort(SORTS[sort].compare),
    [queryMatches, filters, sort],
  );

  // Disjunctive facet counts: each facet is counted against every *other* active constraint.
  const facetOptions = useMemo(
    () =>
      FACETS.map((facet) => {
        const counts = new Map<string, number>();
        for (const s of queryMatches) {
          if (!matchesFilters(s, filters, facet.key)) continue;
          for (const v of facet.values(s)) counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        const options = [...counts]
          .filter(([value, count]) => count > 0 || filters[facet.key].includes(value))
          .sort((a, b) => (facet.order === "count" ? b[1] - a[1] || a[0].localeCompare(b[0]) : a[0].localeCompare(b[0])));
        return { facet, options };
      }),
    [queryMatches, filters],
  );

  const toggleFilter = (key: FacetKey, value: string) =>
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const clearAll = () => {
    setDraft("");
    setQuery("");
    setFilters(EMPTY_FILTERS);
  };

  const activeChips = [
    ...(query ? [{ label: `“${query}”`, remove: () => (setQuery(""), setDraft("")) }] : []),
    ...FACETS.flatMap((f) => filters[f.key].map((v) => ({ label: v, remove: () => toggleFilter(f.key, v) }))),
  ];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={`headline-med ${styles.title}`}>Collection Search</h1>
        <div className={styles.hSpacer} />
        <form
          className={styles.searchRow}
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(draft.trim());
          }}
        >
          <label className={styles.searchUnderline}>
            <span className={styles.searchIcon} aria-hidden>
              <span className={styles.searchCircle}>
                <img src={asset("/figma/search-icon-circle.svg")} alt="" width={11.4078} height={11.4078} />
              </span>
              <span className={styles.searchHandle}>
                <img src={asset("/figma/search-icon-handle.svg")} alt="" width={4.42344} height={4.42344} />
              </span>
            </span>
            <span className="visually-hidden">Search the collection</span>
            <input
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Search titles, artists, periods…"
              className={styles.input}
            />
          </label>
          <button type="submit" className={styles.underlineButton}>
            Search
          </button>
          <button type="button" className={styles.underlineButton} onClick={clearAll}>
            Clear
          </button>
          <div className={styles.optionsWrap}>
            <button
              type="button"
              className={styles.options}
              aria-expanded={optionsOpen}
              onClick={() => setOptionsOpen((o) => !o)}
            >
              Options
              <img
                src={asset("/figma/keyboard-arrow-down.svg")}
                alt=""
                width={24}
                height={24}
                className={optionsOpen ? styles.flipped : undefined}
              />
            </button>
            {optionsOpen && (
              <fieldset className={styles.optionsPanel}>
                <legend>Search in</legend>
                {(
                  [
                    ["all", "All fields"],
                    ["title", "Titles only"],
                    ["artist", "Artists only"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value}>
                    <input type="radio" name="scope" checked={scope === value} onChange={() => setScope(value)} />
                    {label}
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        </form>
      </div>

      <div className={styles.resultsBar}>
        <p className={styles.count} aria-live="polite">
          Showing: {results.length} {results.length === 1 ? "result" : "results"}
        </p>
        <div className={styles.grow} />
        <label className={styles.sort}>
          <span>Sort by: {SORTS[sort].label}</span>
          <img src={asset("/figma/keyboard-arrow-down.svg")} alt="" width={24} height={24} />
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort by">
            {Object.entries(SORTS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.layoutToggle} role="group" aria-label="Layout">
          <button
            type="button"
            aria-pressed={layout === "grid"}
            aria-label="Grid view"
            onClick={() => setLayout("grid")}
            className={styles.gridButton}
          >
            <img src={asset("/figma/grid-view.svg")} alt="" width={24} height={24} />
          </button>
          <button
            type="button"
            aria-pressed={layout === "list"}
            aria-label="List view"
            onClick={() => setLayout("list")}
            className={styles.listButton}
          >
            <img src={asset("/figma/list-view.svg")} alt="" width={30} height={30} />
          </button>
        </div>
      </div>

      <div className={styles.body}>
        <aside className={styles.facets} aria-label="Filters">
          <button
            type="button"
            className={styles.filtersToggle}
            aria-expanded={filtersOpen}
            aria-controls="filter-panel"
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <span className={styles.facetTitle}>
              Filters
              {activeChips.length > 0 && <span className={styles.filtersCount}> ({activeChips.length} active)</span>}
            </span>
            <span className={styles.facetToggle} aria-hidden>
              {filtersOpen ? "−" : "+"}
            </span>
          </button>
          <div id="filter-panel" className={`${styles.filterPanel} ${filtersOpen ? styles.filterPanelOpen : ""}`}>
            <div className={styles.activeFilters}>
              <h2 className={styles.facetTitle}>Active Filters</h2>
              {activeChips.length === 0 ? (
                <p className={styles.none}>None</p>
              ) : (
                <div className={styles.chips}>
                  {activeChips.map((chip) => (
                    <button key={chip.label} type="button" className={styles.chip} onClick={chip.remove}>
                      <img src={asset("/figma/close.svg")} alt="" width={16} height={16} />
                      <span>{chip.label}</span>
                      <span className="visually-hidden">(remove filter)</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {facetOptions.map(({ facet, options }) => (
              <Facet
                key={facet.key}
                facet={facet}
                options={options}
                selected={filters[facet.key]}
                onToggle={(v) => toggleFilter(facet.key, v)}
              />
            ))}
          </div>
        </aside>

        <section className={`${styles.results} ${layout === "list" ? styles.resultsList : ""}`}>
          {results.length === 0 ? (
            <p className={styles.empty}>No scrolls match your search. Try removing a filter.</p>
          ) : (
            results.map((s) => <ScrollCard key={s.uuid} scroll={s} layout={layout} />)
          )}
        </section>
      </div>
    </div>
  );
}

function Facet({
  facet,
  options,
  selected,
  onToggle,
}: {
  facet: FacetDef;
  options: [string, number][];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const limited = facet.limit && !showAll ? options.slice(0, facet.limit) : options;
  const id = `facet-${facet.key}`;

  return (
    <div className={styles.facet}>
      <button
        type="button"
        className={styles.facetHeader}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.facetTitle}>{facet.label}</span>
        <span className={styles.facetToggle} aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className={styles.facetOptions} id={id}>
          {options.length === 0 && <p className={styles.none}>No values</p>}
          {limited.map(([value, count]) => (
            <label key={value} className={styles.option}>
              <input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(value)} />
              <span className={styles.optionLabel}>{value}</span>
              {facet.showCounts && <span className={styles.optionCount}>{count.toLocaleString()}</span>}
            </label>
          ))}
          {facet.limit && options.length > facet.limit && (
            <button type="button" className={styles.showAll} onClick={() => setShowAll((s) => !s)}>
              {showAll ? "Show fewer" : "Show all"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
