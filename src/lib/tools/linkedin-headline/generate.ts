/**
 * LinkedIn headline options and an About section draft from a few facts. Deterministic patterns.
 * LinkedIn limits: headline 220 characters, About 2,600 characters.
 */
import { countChars, fragment, lowerFirst } from "@/lib/text/count";

export const HEADLINE_LIMIT = 220;
export const ABOUT_LIMIT = 2600;

export type Status = "student" | "graduate" | "working";
export type WorkType = "internship" | "full-time" | "graduate programme" | "part-time" | "contract" | "any";
export type AboutTone = "professional" | "friendly";

export const STATUSES: { id: Status; name: string }[] = [
  { id: "student", name: "Student" },
  { id: "graduate", name: "Recent graduate" },
  { id: "working", name: "Working, changing direction" },
];

export const WORK_TYPES: { id: WorkType; name: string }[] = [
  { id: "internship", name: "Internships" },
  { id: "graduate programme", name: "Graduate programmes" },
  { id: "full-time", name: "Full-time roles" },
  { id: "part-time", name: "Part-time roles" },
  { id: "contract", name: "Contract or freelance work" },
  { id: "any", name: "Open to any" },
];

export interface ProfileInput {
  firstName: string;
  role: string;
  field: string;
  school: string;
  gradYear: string;
  status: Status;
  skills: string;
  project: string;
  location: string;
  remote: boolean;
  workType: WorkType;
  email: string;
}

export const EMPTY_PROFILE: ProfileInput = {
  firstName: "",
  role: "",
  field: "",
  school: "",
  gradYear: "",
  status: "student",
  skills: "",
  project: "",
  location: "",
  remote: false,
  workType: "internship",
  email: "",
};

export const EXAMPLE_PROFILE: ProfileInput = {
  firstName: "Aisha",
  role: "Data Analyst",
  field: "Economics",
  school: "University of Leeds",
  gradYear: "2027",
  status: "student",
  skills: "SQL, Power BI, Python, Excel",
  project: "Built a Power BI dashboard used by a 400-member investment society",
  location: "London",
  remote: true,
  workType: "graduate programme",
  email: "",
};

export const splitSkills = (s: string) =>
  s
    .split(/[,;|·]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 6);

const ph = (v: string, label: string) => fragment(v) || `[${label}]`;

/** "Data Analyst" -> "data analyst", keeping acronyms and brand casing: "UX Designer" -> "UX designer", "iOS Developer" -> "iOS developer". */
export function roleInSentence(role: string): string {
  return role
    .split(/(\s+)/)
    .map((w) => (/^[A-Z][a-z]+$/.test(w) ? w.toLowerCase() : w))
    .join("");
}

function workPhrase(t: WorkType, role: string): string {
  switch (t) {
    case "internship":
      return `${role} internships`;
    case "graduate programme":
      return `graduate ${role} roles`;
    case "full-time":
      return `full-time ${role} roles`;
    case "part-time":
      return `part-time ${role} roles`;
    case "contract":
      return `${role} contract work`;
    default:
      return `${role} roles`;
  }
}

function statusLine(i: ProfileInput): string {
  const field = ph(i.field, "Field");
  const rawSchool = fragment(i.school);
  const school = /^university of\b/i.test(rawSchool) ? `the ${rawSchool}` : rawSchool;
  const yy = /^\d{4}$/.test(i.gradYear.trim()) ? ` ('${i.gradYear.trim().slice(2)})` : "";
  if (i.status === "student") return `${field} student${school ? ` at ${school}` : ""}${yy}`;
  if (i.status === "graduate") return `${field} graduate${school ? `, ${school}` : ""}${yy}`;
  return `${field} background`;
}

function place(i: ProfileInput): string {
  const loc = fragment(i.location);
  if (loc && i.remote) return `${loc} or remote`;
  if (loc) return loc;
  return i.remote ? "Remote" : "";
}

export interface Headline {
  pattern: string;
  why: string;
  text: string;
  chars: number;
}

export function headlines(i: ProfileInput): Headline[] {
  const role = ph(i.role, "Target role");
  const skills = splitSkills(i.skills);
  const sk = skills.length ? skills : ["[Skill 1]", "[Skill 2]", "[Skill 3]"];
  const top3 = sk.slice(0, 3);
  const project = fragment(i.project) || "[Project or achievement]";
  const where = place(i);
  const field = ph(i.field, "Field");

  const list: Omit<Headline, "chars">[] = [
    {
      pattern: "Role and skills",
      why: "The role you want first, then the skills recruiters search for.",
      text: `${role} | ${top3.join(" · ")} | ${statusLine(i)}`,
    },
    {
      pattern: "Student or graduate",
      why: "Clear about where you are now and what you want next.",
      text: `${statusLine(i)} | Looking for ${workPhrase(i.workType, role)}${where ? ` in ${where}` : ""}`,
    },
    {
      pattern: "Proof",
      why: "One concrete result does more than a list of adjectives.",
      text: `${role} | ${project} | ${top3.slice(0, 2).join(", ")}`,
    },
    {
      pattern: "Search keywords",
      why: "Dense with terms people type into LinkedIn search.",
      text: [role, ...sk.slice(0, 4), where].filter(Boolean).join(" · "),
    },
    {
      pattern: "Open to work",
      why: "Says plainly what you are looking for and where.",
      text: `Open to ${workPhrase(i.workType, role)}${where ? ` in ${where}` : ""} | ${top3.slice(0, 2).join(" and ")} | ${field}`,
    },
    {
      pattern: "From and to",
      why: "Good when your degree and target role differ, or you are changing direction.",
      text: `${i.status === "working" ? `From ${field}` : field} to ${role} | ${sk.slice(0, 3).join(", ")}${where ? ` | ${where}` : ""}`,
    },
  ];
  return list.map((h) => ({ ...h, text: h.text.replace(/\s+/g, " ").trim(), chars: countChars(h.text) }));
}

export function about(i: ProfileInput, tone: AboutTone): string {
  const role = ph(i.role, "target role");
  const roleLower = roleInSentence(role);
  const ra = /^[aeiou]/i.test(roleLower) ? "an" : "a";
  const skills = splitSkills(i.skills);
  const skillText = skills.length
    ? skills.length === 1
      ? skills[0]
      : `${skills.slice(0, -1).join(", ")} and ${skills[skills.length - 1]}`
    : "[your main skills]";
  const project = fragment(i.project) ? lowerFirst(fragment(i.project)) : "[a project or achievement, with a result]";
  const status = statusLine(i);
  const where = place(i);
  const name = fragment(i.firstName);
  const email = i.email.trim();
  const article = /^[aeiou]/i.test(status) ? "an" : "a";

  if (tone === "professional") {
    return [
      `I'm ${article} ${status}, focused on becoming ${ra} ${roleLower}. I work mainly with ${skillText}.`,
      `Recently, I ${project.replace(/^i\s+/i, "")}. [Add one line on how you approached it or what changed because of it.]`,
      `I'm looking for ${workPhrase(i.workType, roleLower)}${where ? ` in ${where}` : ""}. If you are hiring, or work in this area and are happy to share advice, I'd be glad to connect.${email ? ` You can also reach me at ${email}.` : ""}`,
    ].join("\n\n");
  }
  return [
    `${name ? `Hi, I'm ${name}. ` : ""}I'm ${article} ${status}, and I'm working towards a career as ${ra} ${roleLower}. Most days you'll find me working with ${skillText}.`,
    `One thing I'm proud of: I ${project.replace(/^i\s+/i, "")}. [Add one line on what you learned from it.]`,
    `Right now I'm looking for ${workPhrase(i.workType, roleLower)}${where ? ` in ${where}` : ""}. If that's you, or you're happy to swap notes, send me a message.${email ? ` Or email me at ${email}.` : ""}`,
  ].join("\n\n");
}

export interface CheckItem {
  id: string;
  title: string;
  how: string;
}

export const PROFILE_CHECKLIST: CheckItem[] = [
  { id: "photo", title: "Profile photo", how: "A recent photo where your face is clear, with a plain background. A phone photo by a window works." },
  { id: "banner", title: "Banner image", how: "Something simple linked to your field: a project screenshot, your city, or a plain colour. Avoid busy stock images." },
  { id: "url", title: "Custom profile URL", how: "Change it to linkedin.com/in/yourname under “Edit public profile & URL”. Use it on your resume (CV)." },
  { id: "headline", title: "Headline", how: "The role you want plus two or three keywords. Not just “Student at …”." },
  { id: "about", title: "About section", how: "Three short paragraphs in the first person: who you are, proof, what you are looking for." },
  { id: "featured", title: "Featured projects", how: "Pin one to three things people can open: a portfolio, a repository, a report, a post about your project." },
  { id: "skills", title: "Skills section", how: "Add the skills that appear in the job posts you want, and keep the most relevant at the top." },
  { id: "experience", title: "Experience", how: "Internships, part-time jobs, society roles and projects, each with one to three lines on what you did and the result." },
  { id: "education", title: "Education", how: "Degree, dates, and relevant modules, projects or awards." },
  { id: "location", title: "Location", how: "Set the city where you want to work. Recruiters often filter by location." },
  { id: "open-to-work", title: "Open to work settings", how: "Add the roles, locations and start date. Choose “Recruiters only” if you prefer no visible frame on your photo." },
  { id: "contact", title: "Contact info", how: "Add an email address you check, so people can reach you outside LinkedIn." },
];
