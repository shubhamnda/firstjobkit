/**
 * Parse a careers / API URL into (ats, slug). Used by the seed builder and by
 * `companies/custom.json` entries that only give a URL.
 */
export type Ats =
  | "greenhouse"
  | "lever"
  | "ashby"
  | "smartrecruiters"
  | "workable"
  | "recruitee"
  | "workday"
  | "personio"
  | "teamtailor"
  | "bamboohr"
  | "breezy"
  | "jazzhr"
  | "jobvite"
  | "pinpoint"
  | "rippling"
  | "oracle"
  | "comeet";

/**
 * Not supported (no fetcher): icims and successfactors. Their career hosts serve `Disallow: /`
 * in robots.txt ({x}.icims.com portals; careerN.successfactors.com/.eu also `Disallow: /*company`),
 * so automated access is not allowed. Seed files for them are ignored.
 */
export const ATS_LIST: Ats[] = [
  "greenhouse",
  "lever",
  "ashby",
  "smartrecruiters",
  "workable",
  "recruitee",
  "workday",
  "personio",
  "teamtailor",
  "bamboohr",
  "breezy",
  "jazzhr",
  "jobvite",
  "pinpoint",
  "rippling",
  "oracle",
  "comeet",
];

export interface Board {
  ats: Ats;
  slug: string;
  /** Lever EU instance (api.eu.lever.co); for Personio `false` means jobs.personio.com */
  eu?: boolean;
}

const RESERVED = new Set([
  "", "api", "v0", "v1", "v2", "v3", "embed", "j", "jobs", "www", "app", "apply", "careers", "career",
  "static", "assets", "help", "support", "login", "signup", "blog", "about", "o", "en", "posting-api",
  "job-board", "companies", "search", "slug", "acme", "example", "your-company", "company", "<slug>", "${slug}",
]);

const SLUG_OK = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/;

function clean(slug: string | undefined): string | null {
  if (!slug) return null;
  let s = slug;
  try {
    s = decodeURIComponent(slug);
  } catch {
    /* keep raw */
  }
  s = s.trim().replace(/[.,;:)"'\]]+$/, "");
  if (RESERVED.has(s.toLowerCase())) return null;
  if (!SLUG_OK.test(s)) return null;
  return s;
}

export function parseAtsUrl(raw: string): Board | null {
  const url = raw.trim();
  let m: RegExpMatchArray | null;

  // Greenhouse
  m = url.match(/greenhouse\.io\/embed\/job_board(?:\/js)?\?for=([A-Za-z0-9_-]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "greenhouse", slug: s } : null;
  }
  m = url.match(/boards-api(?:\.eu)?\.greenhouse\.io\/v1\/boards\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "greenhouse", slug: s } : null;
  }
  m = url.match(/(?:^|\/\/)(?:boards|job-boards)(?:\.eu)?\.greenhouse\.io\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "greenhouse", slug: s } : null;
  }

  // Lever
  m = url.match(/(?:^|\/\/)(?:jobs|api)\.(eu\.)?lever\.co\/(?:v0\/postings\/)?([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[2]);
    return s ? { ats: "lever", slug: s, ...(m[1] ? { eu: true } : {}) } : null;
  }

  // Ashby
  m = url.match(/api\.ashbyhq\.com\/posting-api\/job-board\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "ashby", slug: s } : null;
  }
  m = url.match(/(?:^|\/\/)jobs\.ashbyhq\.com\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "ashby", slug: s } : null;
  }

  // SmartRecruiters
  m = url.match(/api\.smartrecruiters\.com\/v1\/companies\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "smartrecruiters", slug: s } : null;
  }
  m = url.match(/(?:^|\/\/)(?:careers|jobs)\.smartrecruiters\.com\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "smartrecruiters", slug: s } : null;
  }

  // Workable
  m = url.match(/apply\.workable\.com\/api\/v\d\/(?:widget\/)?accounts\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "workable", slug: s } : null;
  }
  m = url.match(/(?:^|\/\/)apply\.workable\.com\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "workable", slug: s } : null;
  }
  m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.workable\.com/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "workable", slug: s } : null;
  }

  // Recruitee
  m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.recruitee\.com/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "recruitee", slug: s } : null;
  }

  // Workday: {tenant}.wd{N}.myworkdayjobs.com/[locale/]{site} or …/wday/cxs/{tenant}/{site}  -> "tenant.wdN/site"
  m = url.match(/(?:^|\/\/)([a-z0-9_-]+)\.(wd\d+)\.myworkdayjobs\.com\/wday\/cxs\/[^/]+\/([A-Za-z0-9_.-]+)/i);
  if (!m) m = url.match(/(?:^|\/\/)([a-z0-9_-]+)\.(wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([A-Za-z0-9_.-]+)/i);
  if (m) {
    // Workday site names are often generic ("Careers", "External"), so only the shape is checked here
    const site = m[3].replace(/[.,;:)"'\]]+$/, "");
    if (!SLUG_OK.test(site) || /^(wday|job|jobs|login|apply|[a-z]{2}-[a-z]{2})$/i.test(site)) return null;
    return { ats: "workday", slug: `${m[1].toLowerCase()}.${m[2].toLowerCase()}/${site}` };
  }

  // Personio: {slug}.jobs.personio.de|com
  m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.jobs\.personio\.(de|com)/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "personio", slug: s.toLowerCase(), ...(m[2].toLowerCase() === "com" ? { eu: false } : {}) } : null;
  }

  // Teamtailor: {slug}.teamtailor.com (custom career domains can only be given as a slug)
  m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.teamtailor\.com/i);
  if (m) {
    const s = m[1].toLowerCase();
    return SLUG_OK.test(s) && !/^(www|app|api|status|support|partner|partners|acme|example)$/.test(s) ? { ats: "teamtailor", slug: `${s}.teamtailor.com` } : null;
  }

  // BambooHR: {slug}.bamboohr.com/careers (also /jobs/ and the legacy embed)
  m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.bamboohr\.com\/(?:careers|jobs)/i);
  if (m) {
    const s = clean(m[1]);
    return s && !/^(www|api|documentation)$/i.test(s) ? { ats: "bamboohr", slug: s.toLowerCase() } : null;
  }

  // Breezy: {slug}.breezy.hr
  m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.breezy\.hr/i);
  if (m) {
    const s = clean(m[1]);
    return s && !/^(www|app|api|assets-cdn|gallery-cdn|marketplace|help)$/i.test(s) ? { ats: "breezy", slug: s.toLowerCase() } : null;
  }

  // JazzHR: {slug}.applytojob.com, app.jazz.co/feeds/export/jobs/{slug}, app.jazz.co/widgets/basic/create/{slug}
  m = url.match(/app\.jazz\.co\/(?:feeds\/export\/jobs|widgets\/basic\/create)\/([^/?#\s]+)/i);
  if (!m) m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.applytojob\.com/i);
  if (m) {
    const s = clean(m[1]);
    return s && !/^(www|app)$/i.test(s) ? { ats: "jazzhr", slug: s.toLowerCase() } : null;
  }

  // Jobvite: jobs.jobvite.com/{slug} (also careers.jobvite.com/{slug})
  m = url.match(/(?:^|\/\/)(?:jobs|careers)\.jobvite\.com\/([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s && !/^(api|careers)$/i.test(s) ? { ats: "jobvite", slug: s.toLowerCase() } : null;
  }

  // Pinpoint: {slug}.pinpointhq.com
  m = url.match(/(?:^|\/\/)([a-z0-9][a-z0-9-]*)\.pinpointhq\.com/i);
  if (m) {
    const s = clean(m[1]);
    return s && !/^(www|app|api|help|status)$/i.test(s) ? { ats: "pinpoint", slug: s.toLowerCase() } : null;
  }

  // Rippling: ats.rippling.com/{slug}, ats.rippling.com/api/v2/board/{slug}, api.rippling.com/platform/api/ats/v1/board/{slug}
  m = url.match(/rippling\.com\/(?:platform\/api\/ats\/v1\/board|api\/v\d\/board)\/([^/?#\s]+)/i);
  if (!m) m = url.match(/(?:^|\/\/)ats\.rippling\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([^/?#\s]+)/i);
  if (m) {
    const s = clean(m[1]);
    return s && !/^(api|internal|static)$/i.test(s) ? { ats: "rippling", slug: s } : null;
  }

  // Oracle Recruiting Cloud: https://{host}/hcmUI/CandidateExperience/{lang}/sites/{site}  -> "host|site"
  m = url.match(/(?:^|\/\/)([a-z0-9.-]+\.oraclecloud\.com)\/hcmUI\/CandidateExperience\/[a-z]{2}(?:[-_][A-Za-z]{2})?\/sites\/([A-Za-z0-9_]+)/i);
  if (!m) m = url.match(/(?:^|\/\/)([a-z0-9.-]+\.oraclecloud\.com)\/hcmRestApi\/resources\/[^?]*\?[^\s]*siteNumber=([A-Za-z0-9_]+)/i);
  if (m) return { ats: "oracle", slug: `${m[1].toLowerCase()}|${m[2]}` };

  // Comeet: www.comeet.com/jobs/{company}/{UID}  -> "company/UID"
  m = url.match(/comeet\.(?:com|co)\/jobs\/([A-Za-z0-9_.-]+)\/([0-9A-F]{2}\.[0-9A-F]{3})\b/i);
  if (m) {
    const s = clean(m[1]);
    return s ? { ats: "comeet", slug: `${s}/${m[2].toUpperCase()}` } : null;
  }
  return null;
}

/** Find all ATS URLs inside a blob of text. */
export function findAtsUrls(text: string): Board[] {
  const out: Board[] = [];
  const re =
    /https?:\/\/[A-Za-z0-9.-]*(?:greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|workable\.com|recruitee\.com|myworkdayjobs\.com|jobs\.personio\.(?:de|com)|teamtailor\.com|bamboohr\.com|breezy\.hr|applytojob\.com|jazz\.co|jobvite\.com|pinpointhq\.com|rippling\.com|oraclecloud\.com|comeet\.(?:com|co))[^\s"'<>)\]},]*/gi;
  for (const m of text.matchAll(re)) {
    const b = parseAtsUrl(m[0]);
    if (b) out.push(b);
  }
  return out;
}
