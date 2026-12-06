/**
 * ATS fetchers. Each returns every posting on a board as RawJob (descriptions as
 * plain text). Endpoint shapes verified against live boards in Dec 2026.
 * The six original fetchers live here; the others have one file each (workday.ts, …).
 */
import type { Ats } from "../lib/ats-url";
import { fetchJson, pool } from "../lib/http";
import { cleanLine, htmlToText } from "../lib/text";
import { salaryFromStructured } from "../lib/salary";
import { structuredMode } from "../lib/geo";
import type { BoardResult, Fetcher, RawJob } from "../lib/types";
import type { WorkMode } from "../../src/lib/jobs/schema";
import { bamboohr } from "./bamboohr";
import { breezy } from "./breezy";
import { comeet } from "./comeet";
import { jazzhr } from "./jazzhr";
import { jobvite } from "./jobvite";
import { oracle } from "./oracle";
import { personio } from "./personio";
import { pinpoint } from "./pinpoint";
import { rippling } from "./rippling";
import { teamtailor } from "./teamtailor";
import { workday } from "./workday";

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const enc = encodeURIComponent;
const str = (v: unknown): string => (typeof v === "string" ? v : v === null || v === undefined ? "" : String(v));

// ── Greenhouse: boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true ──
const greenhouse: Fetcher = async (c) => {
  const data = await fetchJson<J>(`https://boards-api.greenhouse.io/v1/boards/${enc(c.slug)}/jobs?content=true`);
  const list: J[] = Array.isArray(data.jobs) ? data.jobs : [];
  let company: string | undefined;
  const jobs: RawJob[] = list.map((j) => {
    company ??= cleanLine(j.company_name) || undefined;
    const meta: J[] = Array.isArray(j.metadata) ? j.metadata : [];
    const wp = meta.find((m) => /workplace|remote|location type|work type|work arrangement/i.test(str(m.name)));
    const offices: J[] = Array.isArray(j.offices) ? j.offices : [];
    const locs = [cleanLine(j.location?.name)];
    for (const o of offices) {
      const l = cleanLine(o.location || o.name);
      if (l && !locs.includes(l)) locs.push(l);
    }
    const depts: J[] = Array.isArray(j.departments) ? j.departments : [];
    return {
      source: "greenhouse",
      companySlug: c.slug,
      company: cleanLine(j.company_name) || c.name,
      id: str(j.id),
      title: cleanLine(j.title),
      url: str(j.absolute_url) || `https://job-boards.greenhouse.io/${c.slug}/jobs/${j.id}`,
      locations: locs.filter(Boolean),
      countryHints: [],
      department: depts.map((d) => str(d.name)).join(" / "),
      text: htmlToText(j.content),
      dates: [j.first_published, j.updated_at],
      mode: structuredMode(Array.isArray(wp?.value) ? wp?.value.join(" ") : wp?.value),
      hints: {},
    };
  });
  return { company, total: list.length, jobs };
};

// ── Lever: api(.eu).lever.co/v0/postings/{slug}?mode=json ───────────────────
const lever: Fetcher = async (c) => {
  const host = c.eu ? "api.eu.lever.co" : "api.lever.co";
  const all: J[] = [];
  // Lever supports skip/limit; boards over 1000 postings are rare.
  for (let skip = 0; skip < 5000; skip += 1000) {
    const page = await fetchJson<J[]>(`https://${host}/v0/postings/${enc(c.slug)}?mode=json&skip=${skip}&limit=1000`);
    if (!Array.isArray(page)) break;
    all.push(...page);
    if (page.length < 1000) break;
  }
  const jobs: RawJob[] = all.map((j) => {
    const cat: J = j.categories ?? {};
    const lists: J[] = Array.isArray(j.lists) ? j.lists : [];
    const text = [
      str(j.descriptionPlain) || htmlToText(j.description),
      ...lists.map((l) => `${str(l.text)}\n${htmlToText(l.content)}`),
      str(j.additionalPlain) || htmlToText(j.additional),
    ].join("\n");
    const sr: J | undefined = j.salaryRange;
    const commitment = str(cat.commitment);
    return {
      source: "lever",
      companySlug: c.slug,
      company: c.name,
      id: str(j.id),
      title: cleanLine(j.text),
      url: str(j.hostedUrl) || `https://jobs.lever.co/${c.slug}/${j.id}`,
      locations: (Array.isArray(cat.allLocations) && cat.allLocations.length ? cat.allLocations : [cat.location]).map(cleanLine).filter(Boolean),
      countryHints: j.country ? [str(j.country)] : [],
      department: [cat.department, cat.team].map(str).filter(Boolean).join(" / "),
      text,
      dates: [j.createdAt, j.updatedAt],
      mode: structuredMode(j.workplaceType),
      hints: { intern: /\bintern|working student|werkstudent|co-?op\b|placement|trainee|praktik/i.test(commitment) },
      salary: sr ? salaryFromStructured(sr.min, sr.max, sr.currency, sr.interval) : undefined,
    };
  });
  return { total: all.length, jobs };
};

// ── Ashby: api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true
const ashby: Fetcher = async (c) => {
  const data = await fetchJson<J>(`https://api.ashbyhq.com/posting-api/job-board/${enc(c.slug)}?includeCompensation=true`);
  const list: J[] = (Array.isArray(data.jobs) ? data.jobs : []).filter((j: J) => j.isListed !== false);
  const jobs: RawJob[] = list.map((j) => {
    const sec: J[] = Array.isArray(j.secondaryLocations) ? j.secondaryLocations : [];
    const countries = [j.address?.postalAddress?.addressCountry, ...sec.map((s) => s.address?.postalAddress?.addressCountry)].map(str).filter(Boolean);
    const comp: J[] = Array.isArray(j.compensation?.summaryComponents) ? j.compensation.summaryComponents : [];
    const sal = comp.find((x) => x.compensationType === "Salary") ?? comp.find((x) => x.compensationType === "Hourly");
    let mode = structuredMode(j.workplaceType);
    if (!mode && j.isRemote === true) mode = "remote";
    return {
      source: "ashby",
      companySlug: c.slug,
      company: c.name,
      id: str(j.id),
      title: cleanLine(j.title),
      url: str(j.jobUrl) || `https://jobs.ashbyhq.com/${c.slug}/${j.id}`,
      locations: [j.location, ...sec.map((s) => s.location)].map(cleanLine).filter(Boolean),
      countryHints: countries,
      department: [j.department, j.team].map(str).filter(Boolean).join(" / "),
      text: str(j.descriptionPlain) || htmlToText(j.descriptionHtml),
      dates: [j.publishedAt, j.updatedAt],
      mode,
      hints: { intern: /intern/i.test(str(j.employmentType)) },
      salary: sal ? salaryFromStructured(sal.minValue, sal.maxValue, sal.currencyCode, sal.interval) : undefined,
    };
  });
  return { total: list.length, jobs };
};

// ── SmartRecruiters: api.smartrecruiters.com/v1/companies/{id}/postings (+ detail) ──
const SR_INTERN = /intern|student|trainee|apprentice/;
const smartrecruiters: Fetcher = async (c, prefilter) => {
  const base = `https://api.smartrecruiters.com/v1/companies/${enc(c.slug)}/postings`;
  const list: J[] = [];
  for (let offset = 0; offset < 3000; offset += 100) {
    const page = await fetchJson<J>(`${base}?limit=100&offset=${offset}`);
    const content: J[] = Array.isArray(page.content) ? page.content : [];
    list.push(...content);
    if (content.length < 100 || list.length >= Number(page.totalFound ?? 0)) break;
  }
  let company: string | undefined;
  // every posting is kept; only early-career-looking ones get the detail request (prefilter)
  const candidates: { j: J; hints: RawJob["hints"]; detail: boolean }[] = [];
  for (const j of list) {
    company ??= cleanLine(j.company?.name) || undefined;
    const exp = str(j.experienceLevel?.id).toLowerCase();
    const emp = str(j.typeOfEmployment?.id ?? j.typeOfEmployment?.label).toLowerCase();
    const hints = {
      intern: exp === "internship" || SR_INTERN.test(emp),
      entry: exp === "entry_level",
      senior: ["mid_senior_level", "director", "executive"].includes(exp),
    };
    candidates.push({ j, hints, detail: prefilter(cleanLine(j.name), hints, [j.releasedDate]) });
  }
  const jobs: RawJob[] = [];
  await pool(candidates, 4, async ({ j, hints, detail }) => {
    let text = "";
    let url = str(j.ref).startsWith("http") && !str(j.ref).includes("api.smartrecruiters.com") ? str(j.ref) : `https://jobs.smartrecruiters.com/${c.slug}/${j.id}`;
    if (detail) {
      try {
        const d = await fetchJson<J>(`${base}/${enc(str(j.id))}`);
        const sections: J = d.jobAd?.sections ?? {};
        text = ["jobDescription", "qualifications", "additionalInformation", "companyDescription"]
          .map((k) => htmlToText(sections[k]?.text))
          .join("\n");
        url = str(d.postingUrl) || url;
      } catch {
        /* keep list data only */
      }
    }
    const loc: J = j.location ?? {};
    const full = cleanLine(loc.fullLocation) || [loc.city, loc.region, loc.country].map(cleanLine).filter(Boolean).join(", ");
    jobs.push({
      source: "smartrecruiters",
      companySlug: c.slug,
      company: cleanLine(j.company?.name) || c.name,
      id: str(j.id),
      title: cleanLine(j.name),
      url,
      locations: [full.replace(/,\s*,/g, ",")].filter(Boolean),
      countryHints: loc.country ? [str(loc.country)] : [],
      department: [j.department?.label, j.function?.label].map(str).filter(Boolean).join(" / "),
      text,
      dates: [j.releasedDate],
      mode: loc.remote ? "remote" : loc.hybrid ? "hybrid" : null,
      hints,
    });
  });
  return { company, total: list.length, jobs };
};

// ── Workable: apply.workable.com/api/v1/widget/accounts/{slug} (+ v2 detail) ──
// The v2 detail endpoint is aggressively rate-limited (429 after a few hundred calls),
// so detail fetches have a per-run budget and a circuit breaker. Without a description
// a posting still gets level/category/location from its title and list fields.
const workableDetail = { budget: Number(process.env.WORKABLE_DETAIL_BUDGET ?? 1500), consecutive429: 0, disabled: false, fetched: 0 };
export function workableDetailStats() {
  return { ...workableDetail };
}
const workable: Fetcher = async (c, prefilter) => {
  const data = await fetchJson<J>(`https://apply.workable.com/api/v1/widget/accounts/${enc(c.slug)}`);
  const list: J[] = Array.isArray(data.jobs) ? data.jobs : [];
  const company = cleanLine(data.name) || undefined;
  // every posting is kept; only early-career-looking ones get the (rate-limited) detail request
  const candidates: { j: J; hints: RawJob["hints"]; detail: boolean }[] = [];
  for (const j of list) {
    const exp = str(j.experience).toLowerCase();
    const emp = str(j.employment_type).toLowerCase();
    const hints = {
      intern: /intern/.test(exp) || /intern|apprentice|trainee/.test(emp),
      entry: /entry/.test(exp),
      senior: /mid-senior|director|executive/.test(exp),
    };
    candidates.push({ j, hints, detail: prefilter(cleanLine(j.title), hints, [j.published_on, j.created_at]) });
  }
  const jobs: RawJob[] = [];
  await pool(candidates, 1, async ({ j, hints, detail }) => {
    let text = "";
    let mode: WorkMode | null = j.telecommuting ? "remote" : null;
    if (detail && !workableDetail.disabled && workableDetail.budget > 0) {
      workableDetail.budget--;
      try {
        const d = await fetchJson<J>(`https://apply.workable.com/api/v2/accounts/${enc(c.slug)}/jobs/${enc(str(j.shortcode))}`, { retries: 1 });
        text = [d.description, d.requirements, d.benefits].map(htmlToText).join("\n");
        mode = structuredMode(d.workplace) ?? mode;
        workableDetail.fetched++;
        workableDetail.consecutive429 = 0;
      } catch (e) {
        if ((e as { status?: number }).status === 429 && ++workableDetail.consecutive429 >= 8) workableDetail.disabled = true;
      }
    }
    const locs: J[] = Array.isArray(j.locations) && j.locations.length ? j.locations : [{ city: j.city, region: j.state, country: j.country, countryCode: null }];
    jobs.push({
      source: "workable",
      companySlug: c.slug,
      company: company || c.name,
      id: str(j.shortcode),
      title: cleanLine(j.title),
      url: str(j.url) || `https://apply.workable.com/${c.slug}/j/${j.shortcode}/`,
      locations: locs.map((l) => [l.city, l.region, l.country].map(cleanLine).filter(Boolean).join(", ")).filter(Boolean),
      countryHints: locs.map((l) => str(l.countryCode || l.country)).filter(Boolean),
      department: str(j.department),
      text,
      dates: [j.published_on, j.created_at],
      mode,
      hints,
    });
  });
  return { company, total: list.length, jobs };
};

// ── Recruitee: {slug}.recruitee.com/api/offers/ ──────────────────────────────
const recruitee: Fetcher = async (c) => {
  const data = await fetchJson<J>(`https://${c.slug.toLowerCase()}.recruitee.com/api/offers/`);
  const list: J[] = (Array.isArray(data.offers) ? data.offers : []).filter((o: J) => !o.status || o.status === "published");
  let company: string | undefined;
  const jobs: RawJob[] = list.map((o) => {
    company ??= cleanLine(o.company_name) || undefined;
    const locs: J[] = Array.isArray(o.locations) ? o.locations : [];
    const exp = str(o.experience_code).toLowerCase();
    const emp = str(o.employment_type_code).toLowerCase();
    const sal: J = o.salary ?? {};
    return {
      source: "recruitee",
      companySlug: c.slug,
      company: cleanLine(o.company_name) || c.name,
      id: str(o.id),
      title: cleanLine(o.title),
      url: str(o.careers_url) || `https://${c.slug}.recruitee.com/o/${o.slug}`,
      locations: (locs.length ? locs.map((l) => [l.city, l.state, l.country].map(cleanLine).filter(Boolean).join(", ")) : [cleanLine(o.location)]).filter(Boolean),
      countryHints: [o.country_code, ...locs.map((l) => l.country_code)].map(str).filter(Boolean),
      department: str(o.department),
      text: [htmlToText(o.description), htmlToText(o.requirements)].join("\n"),
      dates: [o.published_at, o.updated_at],
      mode: o.remote ? "remote" : o.hybrid ? "hybrid" : o.on_site ? "onsite" : null,
      hints: {
        intern: /intern|student|trainee/.test(emp) || /student/.test(exp),
        entry: /entry/.test(exp),
        senior: /mid|experienced|manager|executive|senior/.test(exp),
      },
      salary: sal.min || sal.max ? salaryFromStructured(sal.min, sal.max, sal.currency, sal.period) : undefined,
    };
  });
  return { company, total: list.length, jobs };
};

export const FETCHERS: Record<Ats, Fetcher> = {
  greenhouse,
  lever,
  ashby,
  smartrecruiters,
  workable,
  recruitee,
  workday,
  personio,
  teamtailor,
  bamboohr,
  breezy,
  jazzhr,
  jobvite,
  pinpoint,
  rippling,
  oracle,
  comeet,
};

/**
 * Suggested board workers per ATS for crawl.ts (each ATS runs its own pool). Hosts shared by
 * many boards (Workday clusters, app.jazz.co, jobs.jobvite.com, www.comeet.com) get few workers;
 * http.ts enforces the real per-host / per-cluster limits underneath.
 */
export const BOARD_WORKERS: Record<Ats, number> = {
  greenhouse: 8,
  lever: 5,
  ashby: 5,
  smartrecruiters: 6,
  workable: 3,
  recruitee: 6,
  workday: 4,
  personio: 4,
  teamtailor: 4,
  bamboohr: 4,
  breezy: 4,
  jazzhr: 3,
  jobvite: 2,
  pinpoint: 4,
  rippling: 3,
  oracle: 3,
  comeet: 2,
};
export type { BoardResult };
