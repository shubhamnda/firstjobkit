"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jobEngine, loadErrorMessage } from "@/lib/jobs/client";
import { PAGE_SIZE, type SearchResult } from "@/lib/jobs/engine";
import { activeFilterCount, EMPTY_FILTERS, filtersToParams, paramsToFilters, type JobFilters } from "@/lib/jobs/filter";
import type { IndexManifest } from "@/lib/jobs/index-format";
import { CATEGORY_LABEL, LEVEL_LABEL, MODE_LABEL, REGION_LABEL, countryName } from "@/lib/jobs/labels";
import { EARLY_LEVELS, type Category, type Level, type Region, type WorkMode } from "@/lib/jobs/schema";
import { searchShare } from "@/lib/jobs/share";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { JobRow } from "./JobRow";
import { SavedSearches, type SavedSearch } from "./SavedSearches";
import s from "./jobs.module.css";
import { SearchBox } from "./SearchBox";
import { ShareButton } from "./ShareButton";

const EXPERIENCED: Level[] = ["mid", "senior", "lead"];
const MODES: WorkMode[] = ["remote", "hybrid", "onsite"];
const REGIONS: Region[] = ["north_america", "uk_ireland", "europe", "india", "asia_pacific", "latin_america", "middle_east_africa", "remote_global"];
const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];
const DAYS = [0, 3, 7, 14, 30];
/** typing pause before a keyword search runs */
const TYPE_DELAY = 220;

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}
const sameSet = <T,>(a: T[], b: T[]) => a.length === b.length && b.every((x) => a.includes(x));

export function JobSearch() {
  const [manifest, setManifest] = useState<IndexManifest | null>(null);
  /** the latest finished search and the request it answers */
  const [done, setDone] = useState<{ key: string; result: SearchResult } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
  /** the keyword actually searched (lags the input while typing) */
  const [query, setQuery] = useState("");
  /** how many jobs "Show more" has asked for, for the search it was pressed on */
  const [more, setMore] = useState<{ key: string; limit: number } | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [saved, setSaved] = useLocalStorage<string[]>("jobs:saved:v1", []);
  const [searches, setSearches] = useLocalStorage<SavedSearch[]>("jobs:searches:v1", []);
  const ready = useRef(false);
  const seq = useRef(0);

  // load the index manifest, then apply the filters from the URL (nothing is listed before the data arrives)
  useEffect(() => {
    jobEngine()
      .manifest()
      .then((m) => {
        const f = paramsToFilters(new URLSearchParams(window.location.search));
        ready.current = true;
        setFilters(f);
        setQuery(f.q);
        setManifest(m);
      })
      .catch((e: unknown) => setError(loadErrorMessage(e)));
  }, []);

  // keep the URL in step with the filters (shareable, saveable)
  useEffect(() => {
    if (!ready.current) return;
    const qs = filtersToParams(filters).toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [filters]);

  // the keyword waits for a pause in typing; every other filter applies at once
  useEffect(() => {
    if (filters.q === query) return;
    const t = setTimeout(() => setQuery(filters.q), TYPE_DELAY);
    return () => clearTimeout(t);
  }, [filters.q, query]);

  const searchFilters = useMemo(() => ({ ...filters, q: query }), [filters, query]);
  // a new search starts at the first page
  const searchKey = useMemo(() => filtersToParams(searchFilters).toString(), [searchFilters]);
  const limit = more?.key === searchKey ? more.limit : PAGE_SIZE;
  const requestKey = `${searchKey}#${limit}`;

  useEffect(() => {
    if (!manifest) return;
    const id = ++seq.current;
    jobEngine()
      .search(searchFilters.q, searchFilters, 0, limit)
      .then((result) => {
        if (id !== seq.current) return;
        setDone({ key: requestKey, result });
        setError(null);
      })
      .catch((e: unknown) => {
        if (id === seq.current) setError(loadErrorMessage(e));
      });
  }, [manifest, searchFilters, limit, requestKey]);

  const result = done?.result ?? null;
  const loading = !!manifest && done?.key !== requestKey && !error;

  const countries = useMemo(() => {
    if (!manifest) return [];
    return Object.entries(manifest.counts.country)
      .sort((a, b) => b[1] - a[1])
      .map(([code, n]) => ({ code, n, name: countryName(code) }));
  }, [manifest]);
  const gradYears = useMemo(() => (manifest ? Object.keys(manifest.counts.gy).map(Number).sort() : []), [manifest]);

  const set = useCallback(<K extends keyof JobFilters>(k: K, v: JobFilters[K]) => setFilters((f) => ({ ...f, [k]: v })), []);
  const active = activeFilterCount(filters);
  const savedSet = useMemo(() => new Set(saved), [saved]);
  const earlyOnly = sameSet(filters.lv, EARLY_LEVELS);

  const approx = result ? !result.exact : false;
  const fmt = (n: number) => `${approx ? "~" : ""}${n.toLocaleString("en")}`;
  const total = result?.total ?? 0;
  const jobs = result?.jobs ?? [];

  const saveSearch = () => {
    const params = filtersToParams(filters).toString();
    const name = describe(filters);
    setSearches((list) => [{ id: `${Date.now()}`, name, params, lastSeen: new Date().toISOString().slice(0, 10) }, ...list.filter((x) => x.params !== params)].slice(0, 12));
  };

  const levelChip = (lv: Level) => (
    <button key={lv} type="button" className="chip" aria-pressed={filters.lv.includes(lv)} onClick={() => set("lv", toggle(filters.lv, lv))}>
      {LEVEL_LABEL[lv]} <span className={`${s.count} num`}>{result ? fmt(result.facets.lv[lv]) : ""}</span>
    </button>
  );

  return (
    <div className={s.layout}>
      <aside className={`${s.filters} ${panelOpen ? s.filtersOpen : ""}`} aria-label="Filters">
        <div className={s.filtersHead}>
          <h2 className={s.filtersTitle}>Filters</h2>
          {active > 0 && (
            <button type="button" className={s.action} onClick={() => setFilters({ ...EMPTY_FILTERS, q: filters.q })}>
              Clear filters
            </button>
          )}
        </div>

        <fieldset className={s.group}>
          <legend className="t-label">Level</legend>
          <div className={s.chips}>
            <button type="button" className="chip" aria-pressed={earlyOnly} onClick={() => set("lv", earlyOnly ? [] : [...EARLY_LEVELS])}>
              Early career
            </button>
          </div>
          <p className={s.subLabel}>Early career</p>
          <div className={s.chips}>{EARLY_LEVELS.map(levelChip)}</div>
          <p className={s.subLabel}>Experienced</p>
          <div className={s.chips}>{EXPERIENCED.map(levelChip)}</div>
        </fieldset>

        <fieldset className={s.group}>
          <legend className="t-label">Work mode</legend>
          <div className={s.chips}>
            {MODES.map((w) => (
              <button key={w} type="button" className="chip" aria-pressed={filters.w.includes(w)} onClick={() => set("w", toggle(filters.w, w))}>
                {MODE_LABEL[w]} <span className={`${s.count} num`}>{result ? fmt(result.facets.w[w]) : ""}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={s.group}>
          <legend className="t-label">Region</legend>
          <div className={s.chips}>
            {REGIONS.map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={filters.r.includes(r)} onClick={() => set("r", toggle(filters.r, r))}>
                {REGION_LABEL[r]} <span className={`${s.count} num`}>{result ? fmt(result.facets.r[r]) : ""}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className={`field ${s.group}`}>
          <label htmlFor="f-country">Country</label>
          <select id="f-country" className="select" value={filters.co} onChange={(e) => set("co", e.target.value)}>
            <option value="">Any country</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.n.toLocaleString("en")})
              </option>
            ))}
          </select>
        </div>

        <div className={`field ${s.group}`}>
          <label htmlFor="f-cat">Field</label>
          <select id="f-cat" className="select" value={filters.ca[0] ?? ""} onChange={(e) => set("ca", e.target.value ? [e.target.value as Category] : [])}>
            <option value="">Any field</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
            ))}
          </select>
        </div>

        <fieldset className={s.group}>
          <legend className="t-label">Posted</legend>
          <div className={s.chips}>
            {DAYS.map((d) => (
              <button key={d} type="button" className="chip" aria-pressed={filters.days === d} onClick={() => set("days", d)}>
                {d === 0 ? "Any time" : `Last ${d} days`}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={s.group}>
          <legend className="t-label">Only show</legend>
          <label className={s.check}>
            <input type="checkbox" checked={filters.visa} onChange={(e) => set("visa", e.target.checked)} />
            <span>Visa sponsorship mentioned</span>
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={filters.salary} onChange={(e) => set("salary", e.target.checked)} />
            <span>Salary or stipend stated</span>
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={filters.noExp} onChange={(e) => set("noExp", e.target.checked)} />
            <span>Hide early-career jobs that ask for 2+ years of experience</span>
          </label>
        </fieldset>

        {gradYears.length > 0 && (
          <div className={`field ${s.group}`}>
            <label htmlFor="f-gy">Graduation year</label>
            <select id="f-gy" className="select" value={filters.gy || ""} onChange={(e) => set("gy", Number(e.target.value) || 0)}>
              <option value="">Any year</option>
              {gradYears.map((y) => (
                <option key={y} value={y}>Class of {y}</option>
              ))}
            </select>
          </div>
        )}

        <button type="button" className={`btn btn--secondary ${s.doneBtn}`} onClick={() => setPanelOpen(false)}>
          Show {approx ? "about " : ""}{total.toLocaleString("en")} jobs
        </button>
      </aside>

      <div className={s.results}>
        <div className={s.searchRow}>
          <div className={`field ${s.searchField}`}>
            <SearchBox value={filters.q} onChange={(v) => set("q", v)} />
          </div>
          <button type="button" className={`btn btn--secondary ${s.filterToggle}`} aria-expanded={panelOpen} onClick={() => setPanelOpen((o) => !o)}>
            Filters{active ? ` (${active})` : ""}
          </button>
        </div>

        <div className={s.summary} aria-live="polite">
          {error ? (
            error === "NO_DATA" ? (
              <div className={s.noData}>
                <p><strong>Today’s jobs are still being collected.</strong> The list is gathered from thousands of company career pages each day and appears here when the run finishes. Meanwhile, get your resume ready.</p>
                <p><Link className="btn btn--primary btn--sm" href="/tools/resume-builder/">Build your resume</Link></p>
              </div>
            ) : (
              <p className={s.error}>{error} Try reloading the page.</p>
            )
          ) : !result || !manifest ? (
            <p className="muted">Loading jobs…</p>
          ) : (
            <p>
              <strong className="num">{approx ? `About ${total.toLocaleString("en")}` : total.toLocaleString("en")}</strong> of {manifest.total.toLocaleString("en")} jobs
              <span className="muted"> · updated {new Date(manifest.updatedAt).toLocaleDateString("en", { day: "numeric", month: "short" })}</span>
              {approx && <span className="muted"> · counts are estimates from the newest matches</span>}
            </p>
          )}
          {result && (
            <div className={s.rowLinks}>
              <button type="button" className={s.action} onClick={saveSearch}>
                Save this search
              </button>
              <ShareButton item={searchShare(describe(filters), filtersToParams(filters).toString())} label="Share this search" className={s.action} />
            </div>
          )}
        </div>

        <SavedSearches
          searches={searches}
          setSearches={setSearches}
          ready={!!result}
          onOpen={(p) => {
            const f = paramsToFilters(new URLSearchParams(p));
            setFilters(f);
            setQuery(f.q);
          }}
        />

        {!result && !error && (
          <ul className={s.list} aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className={s.skeleton} />
            ))}
          </ul>
        )}

        {result && jobs.length === 0 && !result.hasMore && (
          <div className={`tool-panel ${s.empty}`}>
            <h2 className={s.emptyTitle}>No jobs match these filters</h2>
            <p className="muted">Remove a filter or search for a broader role, like “analyst” instead of “junior data analyst”.</p>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setQuery("");
              }}
            >
              Show all jobs
            </button>
          </div>
        )}

        {result && (jobs.length > 0 || result.hasMore) && (
          <>
            {jobs.length > 0 && (
              <ul className={s.list} aria-busy={loading}>
                {jobs.map((j) => (
                  <JobRow
                    key={j.i}
                    job={j}
                    saved={savedSet.has(j.i)}
                    highlight={query}
                    onSave={() => setSaved((list) => (list.includes(j.i) ? list.filter((x) => x !== j.i) : [j.i, ...list]))}
                  />
                ))}
              </ul>
            )}
            {jobs.length === 0 && <p className="muted">No matches among the newest jobs yet.</p>}
            {result.hasMore && (
              <div className={s.more}>
                <button type="button" className="btn btn--secondary" disabled={loading} onClick={() => setMore({ key: searchKey, limit: Math.max(limit, jobs.length) + PAGE_SIZE })}>
                  {loading ? "Loading…" : jobs.length === 0 ? "Search older jobs" : `Show ${PAGE_SIZE} more jobs`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** A short readable name for a saved search: "Internship · Remote · data". */
function describe(f: JobFilters): string {
  const parts: string[] = [];
  if (f.q.trim()) parts.push(`“${f.q.trim()}”`);
  if (sameSet(f.lv, EARLY_LEVELS)) parts.push("Early career");
  else parts.push(...f.lv.map((x) => LEVEL_LABEL[x]));
  parts.push(...f.w.map((x) => MODE_LABEL[x]));
  parts.push(...f.r.map((x) => REGION_LABEL[x]));
  if (f.co) parts.push(countryName(f.co));
  parts.push(...f.ca.map((x) => CATEGORY_LABEL[x]));
  if (f.visa) parts.push("Visa sponsorship");
  if (f.noExp) parts.push("Under 2 years asked");
  return parts.slice(0, 4).join(" · ") || "All jobs";
}
