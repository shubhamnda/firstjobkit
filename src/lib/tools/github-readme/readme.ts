/**
 * A GitHub profile README from a short form. Plain, professional Markdown: a name, one line, what
 * you are working on and learning, a plain skills list, a few projects and contact links.
 * Optional shields.io badges are written as Markdown image links (off by default).
 *
 * Everything a person types is escaped before it goes into Markdown, and links are checked:
 * only http(s) and mailto addresses are written as links.
 */

export interface Project {
  name: string;
  url: string;
  line: string;
}

export interface ReadmeForm {
  name: string;
  username: string;
  intro: string;
  workingOn: string;
  learning: string;
  /** skills picked from the chips, by name */
  skills: string[];
  /** extra skills, comma separated */
  otherSkills: string;
  projects: Project[];
  linkedin: string;
  portfolio: string;
  email: string;
  badges: boolean;
}

export const MIN_PROJECTS = 2;
export const MAX_PROJECTS = 6;

export const EMPTY_PROJECT: Project = { name: "", url: "", line: "" };

export const EMPTY_FORM: ReadmeForm = {
  name: "",
  username: "",
  intro: "",
  workingOn: "",
  learning: "",
  skills: [],
  otherSkills: "",
  projects: [EMPTY_PROJECT, EMPTY_PROJECT],
  linkedin: "",
  portfolio: "",
  email: "",
  badges: false,
};

export interface SkillGroup {
  id: string;
  name: string;
  skills: string[];
}

/** Skill chips, grouped as they are listed in the README. */
export const SKILL_GROUPS: SkillGroup[] = [
  { id: "languages", name: "Languages", skills: ["Python", "JavaScript", "TypeScript", "Java", "C", "C++", "C#", "Go", "Rust", "Kotlin", "Swift", "Dart", "PHP", "Ruby", "R", "SQL"] },
  { id: "web", name: "Web and mobile", skills: ["HTML", "CSS", "React", "Next.js", "Vue", "Angular", "Node.js", "Express", "Django", "Flask", "FastAPI", "Spring Boot", "Tailwind CSS", "Flutter", "React Native", "Android"] },
  { id: "data", name: "Data and AI", skills: ["pandas", "NumPy", "scikit-learn", "PyTorch", "TensorFlow", "Jupyter", "Power BI", "Tableau", "Excel", "Machine learning", "Data analysis"] },
  { id: "tools", name: "Tools and cloud", skills: ["Git", "GitHub Actions", "Docker", "Kubernetes", "Linux", "AWS", "Google Cloud", "Azure", "Firebase", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Figma", "Postman"] },
];

// ---------------------------------------------------------------- escaping and links

/** One line of plain text: line breaks and runs of spaces become one space. */
export function oneLine(s: string): string {
  return s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Escape text so Markdown shows it as typed: no accidental bold, links, headings, lists or HTML.
 * Only the marks that would change the meaning get a backslash, so the raw Markdown stays readable
 * ("C++", "Node.js" and "snake_case" are left alone).
 */
export function escapeMd(s: string): string {
  let out = oneLine(s)
    .replace(/[\\`*[\]<>~]/g, (c) => `\\${c}`)
    // "_" inside a word never starts emphasis; at a word edge it can
    .replace(/_/g, (c, at: number, str: string) => (/[\p{L}\p{N}]/u.test(str[at - 1] ?? "") && /[\p{L}\p{N}]/u.test(str[at + 1] ?? "") ? c : "\\_"));
  // a line that starts with "#", "-", "+", "1." or "1)" would become a heading or a list
  out = out.replace(/^([#+-])/, "\\$1").replace(/^(\d+)([.)])/, "$1\\$2");
  // "&copy;" would show as a symbol
  out = out.replace(/&(?=#?[a-z0-9]+;)/gi, "&amp;");
  return out;
}

/** Alt text for an image: the same escaping, without the brackets breaking out. */
const escapeAlt = escapeMd;

/** Percent-encode characters that would end a Markdown link destination early. */
function encodeDest(url: string): string {
  return url.replace(/[()<>\s"'`\\[\]]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);
}

export interface LinkResult {
  /** the link to write, or null when the input is empty or not usable */
  href: string | null;
  /** what to show as the link text: the address without https:// or a trailing slash */
  label: string;
  /** a message when the input is not usable */
  error?: string;
}

/** A web address: "github.com/me/app", "https://me.dev". Only http and https are accepted. */
export function parseWebUrl(input: string): LinkResult {
  const raw = oneLine(input);
  if (!raw) return { href: null, label: "" };
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw.replace(/^\/+/, "")}`;
  let u: URL;
  try {
    u = new URL(withScheme);
  } catch {
    return { href: null, label: "", error: "Use a full web address, for example https://github.com/you/project." };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { href: null, label: "", error: "Only web addresses that start with https:// or http:// can be linked." };
  if (!/\.[a-z]{2,}$/i.test(u.hostname) && !/\.xn--[a-z0-9-]+$/i.test(u.hostname)) {
    return { href: null, label: "", error: "Use a full web address, for example https://github.com/you/project." };
  }
  if (u.username || u.password) return { href: null, label: "", error: "Remove the user name or password from the address." };
  const href = encodeDest(u.href);
  const label = `${u.host}${u.pathname === "/" ? "" : u.pathname}${u.search}`.replace(/^www\./, "").replace(/\/$/, "");
  return { href, label };
}

/** A LinkedIn profile: a full address, "linkedin.com/in/name", "in/name" or just "name". */
export function parseLinkedIn(input: string): LinkResult {
  const raw = oneLine(input).replace(/^@/, "");
  if (!raw) return { href: null, label: "" };
  const handle = raw.match(/^(?:in\/)?([a-z0-9][a-z0-9-_%]{1,99})\/?$/i);
  if (handle && !raw.includes(".")) return parseWebUrl(`https://www.linkedin.com/in/${handle[1]}`);
  const r = parseWebUrl(raw);
  if (r.href && !/(^|\.)linkedin\.com$/i.test(new URL(r.href.replace(/%2[89]/g, "")).hostname)) {
    return { href: null, label: "", error: "Use your LinkedIn profile address, for example linkedin.com/in/your-name." };
  }
  return r;
}

const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/i;

/** An email address, linked with mailto:. */
export function parseEmail(input: string): LinkResult {
  const raw = oneLine(input).replace(/^mailto:/i, "");
  if (!raw) return { href: null, label: "" };
  if (!EMAIL_RE.test(raw) || raw.length > 254) return { href: null, label: "", error: "That does not look like an email address, for example you@example.com." };
  return { href: `mailto:${encodeDest(raw)}`, label: raw };
}

/** A Markdown link with escaped text, or the escaped text alone when there is no usable link. */
export function mdLink(text: string, href: string | null): string {
  const t = escapeMd(text);
  return href ? `[${t}](${href})` : t;
}

/**
 * A shields.io static badge as a Markdown image. In the badge path "-" is written "--", "_" is "__",
 * and a space is "_"; the rest is percent-encoded.
 */
export function shieldsBadge(label: string, colour = "24292f"): string {
  const content = encodeURIComponent(oneLine(label).replace(/-/g, "--").replace(/_/g, "__").replace(/ /g, "_"));
  return `![${escapeAlt(label)}](https://img.shields.io/badge/${content}-${colour}?style=flat)`;
}

// ---------------------------------------------------------------- the README

/** Picked skills plus the free-text ones, without duplicates (case-insensitive), in group order. */
export function skillGroups(form: Pick<ReadmeForm, "skills" | "otherSkills">): { name: string; skills: string[] }[] {
  const picked = new Set(form.skills.map((s) => s.toLowerCase()));
  const seen = new Set<string>();
  const out: { name: string; skills: string[] }[] = [];
  for (const g of SKILL_GROUPS) {
    const list = g.skills.filter((s) => picked.has(s.toLowerCase()));
    list.forEach((s) => seen.add(s.toLowerCase()));
    if (list.length) out.push({ name: g.name, skills: list });
  }
  const other = form.otherSkills
    .split(/[,;\n]/)
    .map(oneLine)
    .filter(Boolean)
    .filter((s) => {
      const k = s.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  if (other.length) out.push({ name: out.length ? "Also" : "Skills", skills: other });
  return out;
}

export interface ReadmeIssue {
  field: string;
  message: string;
}

export interface ReadmeResult {
  markdown: string;
  issues: ReadmeIssue[];
  /** true when the form has nothing in it yet */
  empty: boolean;
}

/** Build the README Markdown from the form. Empty sections are left out. */
export function buildReadme(form: ReadmeForm): ReadmeResult {
  const issues: ReadmeIssue[] = [];
  const blocks: string[] = [];
  const name = oneLine(form.name);
  const intro = oneLine(form.intro);

  // in a heading, a final " #" would be read as a closing mark and dropped
  blocks.push(`# ${name ? escapeMd(name).replace(/(\s)(#+)$/, "$1\\$2") : "Your name"}`);
  if (intro) blocks.push(escapeMd(intro));

  const now: string[] = [];
  if (oneLine(form.workingOn)) now.push(`- **Working on:** ${escapeMd(form.workingOn)}`);
  if (oneLine(form.learning)) now.push(`- **Learning:** ${escapeMd(form.learning)}`);
  if (now.length) blocks.push(now.join("\n"));

  const groups = skillGroups(form);
  if (groups.length) {
    const lines = groups.map((g) =>
      form.badges ? `**${escapeMd(g.name)}:** ${g.skills.map((s) => shieldsBadge(s)).join(" ")}` : `- **${escapeMd(g.name)}:** ${g.skills.map(escapeMd).join(", ")}`,
    );
    blocks.push(`## Skills\n\n${form.badges ? lines.join("\n\n") : lines.join("\n")}`);
  }

  const projects: string[] = [];
  form.projects.forEach((p, i) => {
    const pname = oneLine(p.name);
    const line = oneLine(p.line).replace(/\s*[.]$/, "");
    const link = parseWebUrl(p.url);
    if (link.error) issues.push({ field: `project-${i}-url`, message: link.error });
    if (!pname && !line && !link.href) return;
    const title = pname || link.label || `Project ${i + 1}`;
    const head = link.href ? `**[${escapeMd(title)}](${link.href})**` : `**${escapeMd(title)}**`;
    projects.push(`- ${head}${line ? `: ${escapeMd(line)}.` : ""}`);
  });
  if (projects.length) blocks.push(`## Projects\n\n${projects.join("\n")}`);

  const contact: string[] = [];
  const li = parseLinkedIn(form.linkedin);
  if (li.error) issues.push({ field: "linkedin", message: li.error });
  if (li.href) contact.push(`- LinkedIn: ${mdLink(li.label, li.href)}`);
  const pf = parseWebUrl(form.portfolio);
  if (pf.error) issues.push({ field: "portfolio", message: pf.error });
  if (pf.href) contact.push(`- Portfolio: ${mdLink(pf.label, pf.href)}`);
  const em = parseEmail(form.email);
  if (em.error) issues.push({ field: "email", message: em.error });
  if (em.href) contact.push(`- Email: ${mdLink(em.label, em.href)}`);
  if (contact.length) blocks.push(`## Contact\n\n${contact.join("\n")}`);

  const empty = !name && !intro && blocks.length <= 1;
  return { markdown: `${blocks.join("\n\n")}\n`, issues, empty };
}

/** A GitHub user name: letters, digits and single hyphens, up to 39 characters. */
export function cleanUsername(input: string): string | null {
  const s = oneLine(input).replace(/^@/, "").replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "").replace(/\/.*$/, "");
  return /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(s) ? s : null;
}

/** Example values for "Try an example". A made-up person: replace with your own. */
export const SAMPLE_FORM: ReadmeForm = {
  name: "Aisha Rahman",
  username: "aisha-rahman-dev",
  intro: "Final-year computer science student who builds accessible web apps.",
  workingOn: "a timetable app for my university's student union",
  learning: "TypeScript testing and PostgreSQL performance",
  skills: ["JavaScript", "TypeScript", "Python", "SQL", "React", "Node.js", "Git", "PostgreSQL", "Figma"],
  otherSkills: "Accessibility (WCAG), REST APIs",
  projects: [
    { name: "Campus Timetable", url: "github.com/aisha-rahman-dev/campus-timetable", line: "A React app that turns course codes into a weekly timetable, used by 300 students" },
    { name: "Budget Buddy", url: "github.com/aisha-rahman-dev/budget-buddy", line: "Track shared flat expenses; Node.js API with PostgreSQL" },
    { name: "Alt Text Checker", url: "", line: "A small Python script that flags images without alt text on a web page" },
  ],
  linkedin: "linkedin.com/in/aisha-rahman-dev",
  portfolio: "aisharahman.dev",
  email: "aisha@example.com",
  badges: false,
};
