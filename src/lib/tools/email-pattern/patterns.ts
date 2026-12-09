/**
 * Work email formats for a name and a company domain. Pure string work: nothing here can check
 * whether an address exists, and nothing is sent anywhere.
 *
 * - parseDomain: accepts "company.com", a URL, or an email address; strips protocol, "www.", paths,
 *   ports and careers/jobs subdomains; validates the result.
 * - parseName: lower case, accents removed ("José" -> "jose"), apostrophes dropped ("O'Brien" ->
 *   "obrien"), hyphenated and multi-word names joined, with other spellings to try. Initials
 *   ("R.K. Narayan", "Priya S") are recognised.
 * - guessEmails: the formats in the order they are commonly used, grouped in three tiers. The order
 *   is a rough guide from how companies usually set up email, not a measured statistic.
 * - detectFormat: given one known address and that person's name, which format the company uses.
 */

// ---------------------------------------------------------------- domain

export interface DomainResult {
  ok: boolean;
  /** the cleaned domain, when ok */
  domain: string;
  /** why it was rejected */
  error?: string;
  /** a caution that does not stop the guesses (a personal email provider, a job site) */
  warning?: string;
  /** what was changed ("Removed careers. ...") */
  note?: string;
}

/** Two-label endings under which companies register their names (company.co.uk, company.com.au). */
const SECOND_LEVEL = new Set(
  `co.uk org.uk ac.uk gov.uk ltd.uk plc.uk me.uk co.in net.in org.in firm.in gen.in ind.in ac.in edu.in gov.in res.in
  com.au net.au org.au edu.au gov.au co.nz org.nz ac.nz com.sg edu.sg org.sg gov.sg com.my edu.my co.za org.za ac.za
  com.br com.mx com.ar com.co com.cn com.hk com.tw co.jp ne.jp or.jp ac.jp co.kr or.kr com.ph com.pk edu.pk com.bd
  com.ng com.eg com.tr com.sa com.vn co.id co.th ac.th co.ke com.np com.lk co.il ac.il`.split(/\s+/).filter(Boolean),
);

/** Subdomains a careers page often sits on; work email uses the main domain. */
const SITE_SUBDOMAINS = new Set(["careers", "career", "jobs", "job", "about", "blog", "en", "m", "apply", "join", "hire", "hiring", "work", "people", "team", "corporate", "corp", "global", "home", "web", "site", "investors", "ir", "press", "news"]);

const FREE_MAIL = new Set(
  `gmail.com googlemail.com yahoo.com yahoo.co.in yahoo.co.uk ymail.com rocketmail.com outlook.com hotmail.com hotmail.co.uk
  live.com msn.com icloud.com me.com mac.com aol.com proton.me protonmail.com gmx.com gmx.de mail.com zoho.com zohomail.in
  yandex.com yandex.ru rediffmail.com qq.com 163.com 126.com naver.com web.de tutanota.com fastmail.com`.split(/\s+/).filter(Boolean),
);

const JOB_SITES = new Set(
  `linkedin.com indeed.com naukri.com glassdoor.com monster.com foundit.in internshala.com wellfound.com angel.co
  greenhouse.io lever.co workday.com myworkdayjobs.com smartrecruiters.com ashbyhq.com workable.com instahyre.com
  shine.com timesjobs.com seek.com.au reed.co.uk totaljobs.com ziprecruiter.com simplyhired.com jobstreet.com
  handshake.com joinhandshake.com unstop.com hirist.com cutshort.io`.split(/\s+/).filter(Boolean),
);
/** A pasted search results link is flagged; the search companies' own domains are not. */
const SEARCH_HOSTS = new Set(["google.com", "bing.com", "duckduckgo.com"]);

/** The registrable part of a host: "a.b.company.co.uk" -> "company.co.uk". */
export function registrableDomain(host: string): string {
  const labels = host.split(".");
  if (labels.length <= 2) return host;
  const last2 = labels.slice(-2).join(".");
  return labels.slice(SECOND_LEVEL.has(last2) ? -3 : -2).join(".");
}

const LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** Clean and check a company domain typed as "company.com", a URL, or an email address. */
export function parseDomain(input: string): DomainResult {
  let s = input.trim().toLowerCase();
  const fail = (error: string): DomainResult => ({ ok: false, domain: "", error });
  if (!s) return fail("Enter the company’s website or email domain, for example company.com.");
  // an email address: keep what follows the last @
  if (/^[^\s/]+@[^\s@/]+$/.test(s) && !/^[a-z][a-z0-9+.-]*:\/\//.test(s)) s = s.slice(s.lastIndexOf("@") + 1);
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, ""); // protocol
  s = s.replace(/^mailto:/, "");
  s = s.replace(/^[^/?#]*@/, ""); // user:pass@
  s = s.split(/[/?#\\]/)[0]; // path, query, fragment
  s = s.replace(/:\d*$/, ""); // port
  s = s.replace(/\.+$/, ""); // trailing dot
  s = s.replace(/^\.+/, "");
  if (!s) return fail("Enter the company’s website or email domain, for example company.com.");
  if (/\s/.test(s)) return fail("A domain has no spaces. Use the website address, for example company.com.");

  // non-Latin domains (münchen.de) become their ASCII form (xn--mnchen-3ya.de)
  if (/[^\x00-\x7f]/.test(s)) {
    try {
      s = new URL(`http://${s}`).hostname;
    } catch {
      return fail("That does not look like a domain. Use the website address, for example company.com.");
    }
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(s) || s.startsWith("[")) return fail("Use the company’s domain name, not an IP address.");
  if (s === "localhost") return fail("Use the company’s public domain, for example company.com.");

  let note: string | undefined;
  const www = s.match(/^www\d*\./);
  if (www) s = s.slice(www[0].length);

  const labels = s.split(".");
  if (labels.length < 2) return fail("Add the ending, for example .com, .in or .co.uk.");
  if (labels.some((l) => !LABEL_RE.test(l))) return fail("A domain can only have letters, numbers, hyphens and dots, for example company.com.");
  const tld = labels[labels.length - 1];
  if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) return fail("The ending looks wrong. It should be letters, for example .com or .in.");
  if (s.length > 253) return fail("That domain is too long.");
  if (SECOND_LEVEL.has(s)) return fail(`.${s} is only the ending. Add the company name, for example company.${s}.`);

  // careers.company.com -> company.com
  const reg = registrableDomain(s);
  if (reg !== s && SITE_SUBDOMAINS.has(labels[0])) {
    s = labels.slice(1).join(".");
    note = `Removed “${labels[0]}.”: work email usually uses the main domain, ${s}.`;
  }

  const base = registrableDomain(s);
  let warning: string | undefined;
  if (FREE_MAIL.has(s) || FREE_MAIL.has(base)) warning = `${s} is a personal email provider, not a company domain. Use the company’s own website address.`;
  else if (SEARCH_HOSTS.has(base) && /[/?&](?:search|q=)/.test(input)) warning = "That is a search link. Open the company’s own website and use its address.";
  else if (JOB_SITES.has(base)) warning = `${base} is a job site or hiring system, not the company’s own domain. Find the company’s website and use that.`;

  return { ok: true, domain: s, note, warning };
}

// ---------------------------------------------------------------- names

/** Letters that do not split into a base letter and an accent. */
const SPECIAL: Record<string, string> = {
  ß: "ss", ẞ: "ss", æ: "ae", Æ: "ae", œ: "oe", Œ: "oe", ø: "o", Ø: "o", ł: "l", Ł: "l", đ: "d", Đ: "d", ð: "d", Ð: "d",
  þ: "th", Þ: "th", ı: "i", ŀ: "l", Ŀ: "l", ħ: "h", Ħ: "h", ŧ: "t", Ŧ: "t", ĸ: "k", ŉ: "n", ſ: "s",
};

/** "José Müller-Øster" -> "jose muller-oster": accents removed, lower case, other symbols kept. */
export function foldAccents(s: string): string {
  return s
    .replace(/[ßẞæÆœŒøØłŁđĐðÐþÞıŀĿħĦŧŦĸŉſ]/g, (c) => SPECIAL[c] ?? c)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

export interface NamePart {
  /** the main form: words joined, no separators ("maryjane", "vanderberg") */
  main: string;
  /** other spellings worth trying ("mary-jane", "mary", "berg") */
  alts: string[];
  /** true when the part is only initials ("R.K.") */
  initialsOnly: boolean;
  /** first letter */
  initial: string;
}

export interface ParsedName {
  first: NamePart | null;
  middle: NamePart | null;
  last: NamePart | null;
  /** initials written next to a first name ("S. Priya" -> ["s"]) */
  extraInitials: string[];
  /** problems to show next to the fields */
  errors: { field: "first" | "middle" | "last"; message: string }[];
}

interface Word {
  text: string;
  /** joined to the previous word by a hyphen */
  hyphen: boolean;
}

function splitWords(raw: string): Word[] {
  const s = foldAccents(raw)
    .replace(/['’‘`´ʼ]/g, "") // O'Brien -> obrien, D’Souza -> dsouza
    .replace(/[‐-―−]/g, "-");
  const out: Word[] = [];
  // tokens: letter/digit runs; a hyphen between two runs marks a hyphenated name
  const re = /[a-z0-9]+/g;
  let m: RegExpExecArray | null;
  let prevEnd = -1;
  while ((m = re.exec(s))) {
    const gap = prevEnd >= 0 ? s.slice(prevEnd, m.index) : "";
    out.push({ text: m[0], hyphen: prevEnd >= 0 && /^\s*-\s*$/.test(gap) });
    prevEnd = m.index + m[0].length;
  }
  return out;
}

/** Whether the raw text had letters we could not turn into a-z (another script). */
function hasUnconvertible(raw: string): boolean {
  const folded = foldAccents(raw).replace(/['’‘`´ʼ]/g, "");
  return /\p{L}/u.test(folded.replace(/[a-z]/g, ""));
}

/** Surname particles that are not used on their own ("van der Berg" is never just "van"). */
const PARTICLES = new Set(["van", "von", "der", "den", "de", "del", "della", "da", "das", "dos", "di", "du", "la", "le", "al", "el", "bin", "binti", "bint", "ben", "ibn", "st", "ter", "ten"]);

function makePart(words: string[], hyphens: boolean[], kind: "first" | "middle" | "last"): NamePart | null {
  if (!words.length) return null;
  const main = words.join("");
  const alts: string[] = [];
  if (words.length > 1) {
    if (hyphens.slice(1).some(Boolean)) alts.push(words.join("-"));
    // one word on its own: the first word of a first name (Mary-Jane -> mary); the first or last
    // word of a family name (Garcia Lopez -> garcia, lopez; van der Berg -> berg)
    if (!PARTICLES.has(words[0])) alts.push(words[0]);
    if (kind === "last") alts.push(words[words.length - 1]);
  }
  const initialsOnly = words.every((w) => w.length === 1);
  return {
    main,
    alts: [...new Set(alts)].filter((a) => a !== main && a.length > 1),
    initialsOnly,
    initial: main[0],
  };
}

/**
 * Parse the three name fields. Initials are single letters ("R.", "K", "R.K."). In the first-name
 * field, initials next to a full name ("S. Priya", "Priya S") are kept apart, as in many Indian
 * names; a first name of initials only ("R.K.") stays as the first name.
 */
export function parseName(firstRaw: string, lastRaw: string, middleRaw = ""): ParsedName {
  const errors: ParsedName["errors"] = [];
  const check = (field: "first" | "middle" | "last", raw: string, words: Word[]) => {
    if (raw.trim() && !words.length) errors.push({ field, message: "Type the name in Latin letters (a to z), as it would appear in a work email." });
    else if (hasUnconvertible(raw)) errors.push({ field, message: "Some letters could not be turned into a to z and were left out. Type the name as it is spelt in English." });
  };
  const fw = splitWords(firstRaw);
  const mw = splitWords(middleRaw);
  const lw = splitWords(lastRaw);
  check("first", firstRaw, fw);
  check("middle", middleRaw, mw);
  check("last", lastRaw, lw);

  let firstWords = fw;
  let extraInitials: string[] = [];
  const full = fw.filter((w) => w.text.length > 1);
  if (full.length && full.length < fw.length) {
    extraInitials = fw.filter((w) => w.text.length === 1).map((w) => w.text);
    firstWords = full;
  }
  return {
    first: makePart(firstWords.map((w) => w.text), firstWords.map((w) => w.hyphen), "first"),
    middle: makePart(mw.map((w) => w.text), mw.map((w) => w.hyphen), "middle"),
    last: makePart(lw.map((w) => w.text), lw.map((w) => w.hyphen), "last"),
    extraInitials,
    errors,
  };
}

// ---------------------------------------------------------------- formats

export type Tier = "common" | "also" | "less";

export const TIER_NAME: Record<Tier, string> = {
  common: "Most commonly used",
  also: "Also common",
  less: "Less common",
};

interface Parts {
  first: string;
  f: string;
  middle: string;
  m: string;
  last: string;
  l: string;
  initials: string;
}

export interface FormatDef {
  id: string;
  /** how the format is written, e.g. "first.last" */
  label: string;
  tier: Tier;
  needs: ("first" | "middle" | "last" | "initials")[];
  /** which parts carry a full word (a format made only of initials is skipped) */
  words: ("first" | "middle" | "last")[];
  build: (p: Parts) => string;
  /** shown under the address */
  hint?: string;
}

/** Formats in rough order of how commonly companies use them. No percentages: nobody has reliable ones. */
export const FORMATS: FormatDef[] = [
  { id: "first.last", label: "first.last", tier: "common", needs: ["first", "last"], words: ["first", "last"], build: (p) => `${p.first}.${p.last}` },
  { id: "flast", label: "flast", tier: "common", needs: ["first", "last"], words: ["last"], build: (p) => `${p.f}${p.last}` },
  { id: "first", label: "first", tier: "common", needs: ["first"], words: ["first"], build: (p) => p.first, hint: "Often seen at small companies and startups." },
  { id: "firstlast", label: "firstlast", tier: "common", needs: ["first", "last"], words: ["first", "last"], build: (p) => `${p.first}${p.last}` },
  { id: "first.initials", label: "first.initial", tier: "common", needs: ["first", "initials"], words: ["first"], build: (p) => `${p.first}.${p.initials}`, hint: "For names written with an initial, such as Priya S." },
  { id: "f.last", label: "f.last", tier: "also", needs: ["first", "last"], words: ["last"], build: (p) => `${p.f}.${p.last}` },
  { id: "firstl", label: "firstl", tier: "also", needs: ["first", "last"], words: ["first"], build: (p) => `${p.first}${p.l}` },
  { id: "first.l", label: "first.l", tier: "also", needs: ["first", "last"], words: ["first"], build: (p) => `${p.first}.${p.l}` },
  { id: "first_last", label: "first_last", tier: "also", needs: ["first", "last"], words: ["first", "last"], build: (p) => `${p.first}_${p.last}` },
  { id: "last.first", label: "last.first", tier: "also", needs: ["first", "last"], words: ["first", "last"], build: (p) => `${p.last}.${p.first}` },
  { id: "first.m.last", label: "first.m.last", tier: "also", needs: ["first", "middle", "last"], words: ["first", "last"], build: (p) => `${p.first}.${p.m}.${p.last}` },
  { id: "fmlast", label: "fmlast", tier: "also", needs: ["first", "middle", "last"], words: ["last"], build: (p) => `${p.f}${p.m}${p.last}` },
  { id: "firstinitials", label: "firstinitial", tier: "also", needs: ["first", "initials"], words: ["first"], build: (p) => `${p.first}${p.initials}` },
  { id: "initialsfirst", label: "initialfirst", tier: "also", needs: ["first", "initials"], words: ["first"], build: (p) => `${p.initials}${p.first}` },
  { id: "lastf", label: "lastf", tier: "less", needs: ["first", "last"], words: ["last"], build: (p) => `${p.last}${p.f}` },
  { id: "last", label: "last", tier: "less", needs: ["last"], words: ["last"], build: (p) => p.last },
  { id: "first-last", label: "first-last", tier: "less", needs: ["first", "last"], words: ["first", "last"], build: (p) => `${p.first}-${p.last}` },
  { id: "lastfirst", label: "lastfirst", tier: "less", needs: ["first", "last"], words: ["first", "last"], build: (p) => `${p.last}${p.first}` },
  { id: "last.f", label: "last.f", tier: "less", needs: ["first", "last"], words: ["last"], build: (p) => `${p.last}.${p.f}` },
  { id: "l.first", label: "l.first", tier: "less", needs: ["first", "last"], words: ["first"], build: (p) => `${p.l}.${p.first}` },
  { id: "first.middle.last", label: "first.middle.last", tier: "less", needs: ["first", "middle", "last"], words: ["first", "middle", "last"], build: (p) => `${p.first}.${p.middle}.${p.last}` },
  { id: "last_first", label: "last_first", tier: "less", needs: ["first", "last"], words: ["first", "last"], build: (p) => `${p.last}_${p.first}` },
];

export interface EmailGuess {
  email: string;
  local: string;
  format: string;
  formatLabel: string;
  tier: Tier;
  hint?: string;
}

export interface GuessResult {
  guesses: EmailGuess[];
  /** the same leading formats with other spellings of a hyphenated or multi-word name */
  variants: EmailGuess[];
  notes: string[];
}

const LOCAL_MAX = 64;

function partsFrom(first: string, middle: NamePart | null, last: string, initials: string): Parts {
  return {
    first,
    f: first[0] ?? "",
    middle: middle?.main ?? "",
    m: middle?.initial ?? "",
    last,
    l: last[0] ?? "",
    initials,
  };
}

function build(name: ParsedName, domain: string, first: string, last: string, formats: FormatDef[]): EmailGuess[] {
  const out: EmailGuess[] = [];
  const p = partsFrom(first, name.middle, last, name.extraInitials.join(""));
  const has = { first: !!first, middle: !!name.middle, last: !!last, initials: name.extraInitials.length > 0 };
  const isWord = {
    first: !!first && !(name.first?.initialsOnly && first === name.first.main),
    middle: !!name.middle && !name.middle.initialsOnly,
    last: !!last && !(name.last?.initialsOnly && last === name.last.main),
  };
  for (const f of formats) {
    if (!f.needs.every((k) => has[k])) continue;
    // a format made only of initials ("rk" for R. Kumar's flast with last "K") is not a real guess
    if (!f.words.some((k) => isWord[k])) continue;
    if (f.id === "first.middle.last" && name.middle?.initialsOnly) continue;
    const local = f.build(p);
    if (!local || local.length > LOCAL_MAX) continue;
    out.push({ email: `${local}@${domain}`, local, format: f.id, formatLabel: f.label, tier: f.tier, hint: f.hint });
  }
  return out;
}

/** The email formats for a parsed name at a domain, most commonly used first, without duplicates. */
export function guessEmails(name: ParsedName, domain: string): GuessResult {
  const notes: string[] = [];
  const first = name.first?.main ?? "";
  const last = name.last?.main ?? "";
  if (!first && !last) return { guesses: [], variants: [], notes };

  const seen = new Set<string>();
  const uniq = (gs: EmailGuess[]) =>
    gs.filter((g) => {
      if (seen.has(g.email)) return false;
      seen.add(g.email);
      return true;
    });

  let guesses: EmailGuess[];
  if (!first) {
    guesses = uniq(build(name, domain, "", last, FORMATS.filter((f) => f.id === "last")));
    notes.push("Add a first name to see more formats.");
  } else {
    guesses = uniq(build(name, domain, first, last, FORMATS));
    if (!last) notes.push("Without a last name, only a few formats apply. If the person uses an initial or a family name at work, add it as the last name.");
  }
  if (name.last?.initialsOnly && first) notes.push("The last name is an initial, so formats that would be only initials are left out.");

  // other spellings: hyphenated, first word or last word only, for the leading formats
  const lead = FORMATS.filter((f) => ["first.last", "flast", "firstlast", "first"].includes(f.id));
  const variants: EmailGuess[] = [];
  if (first) {
    for (const fa of name.first?.alts ?? []) variants.push(...build(name, domain, fa, last, lead));
    for (const la of name.last?.alts ?? []) variants.push(...build(name, domain, first, la, lead.filter((f) => f.id !== "first")));
  }
  return { guesses, variants: uniq(variants), notes };
}

/** Formats whose result equals the local part of a known address for a known name. */
export function detectFormat(knownEmail: string, firstRaw: string, lastRaw: string, middleRaw = ""): { formats: string[]; domain: string | null } {
  const at = knownEmail.trim().toLowerCase().lastIndexOf("@");
  if (at < 1) return { formats: [], domain: null };
  const local = knownEmail.trim().toLowerCase().slice(0, at);
  const dom = parseDomain(knownEmail.trim().slice(at + 1));
  const name = parseName(firstRaw, lastRaw, middleRaw);
  const first = name.first?.main ?? "";
  const last = name.last?.main ?? "";
  // every format and spelling, without removing duplicates, so "rameshk" counts as both firstl and firstlast
  const all = [
    ...build(name, "x.invalid", first, last, FORMATS),
    ...(name.first?.alts ?? []).flatMap((fa) => build(name, "x.invalid", fa, last, FORMATS)),
    ...(name.last?.alts ?? []).flatMap((la) => build(name, "x.invalid", first, la, FORMATS)),
  ];
  const formats = all.filter((e) => e.local === local).map((e) => e.format);
  return { formats: [...new Set(formats)], domain: dom.ok ? dom.domain : null };
}

/** Put the guesses that use one of `formats` first, keeping the rest in order. */
export function preferFormats(guesses: EmailGuess[], formats: string[]): EmailGuess[] {
  if (!formats.length) return guesses;
  const set = new Set(formats);
  return [...guesses.filter((g) => set.has(g.format)), ...guesses.filter((g) => !set.has(g.format))];
}

// ---------------------------------------------------------------- cold email

export interface ColdEmailInput {
  theirFirst: string;
  yourName: string;
  yourLine: string;
  role: string;
  company: string;
}

const fill = (v: string, placeholder: string) => v.trim().replace(/\s+/g, " ").replace(/[.\s]+$/, "") || `[${placeholder}]`;

/** A short first email: who you are, why them, one small ask. Placeholders in [brackets] when empty. */
export function coldEmail(v: ColdEmailInput): { subject: string; body: string } {
  const their = fill(v.theirFirst, "their first name");
  const role = fill(v.role, "role or team");
  const company = fill(v.company, "company");
  const line = fill(v.yourLine, "one line about you, for example a final-year commerce student at Christ University");
  return {
    subject: `${role} at ${company}: a short question`,
    body: [
      `Hi ${their},`,
      `I'm ${line.replace(/^i'?m\s+/i, "").replace(/^i am\s+/i, "")}. I'm interested in the ${role} work at ${company}, and I'd value your view on what the team looks for in someone starting out.`,
      `Would you be open to a 15-minute call in the next couple of weeks, or is there someone better for me to speak to? A short reply would help just as much.`,
      `Thank you,\n${fill(v.yourName, "your name")}`,
    ].join("\n\n"),
  };
}
