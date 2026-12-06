/**
 * Level classifier.
 *
 * `classifyJob` is the early-career classifier. Precision over recall: a posting is early-career
 * only when the title (or a structured ATS field, or an explicit phrase in the description) says it
 * is an internship, new-grad, entry-level or apprenticeship role, and nothing in the title says it
 * is senior. `classifyLevel` wraps it for every posting: anything that is not early-career gets
 * mid / senior / lead from title cues and structured fields (unclear experienced roles -> mid).
 */
import type { Level } from "../../src/lib/jobs/schema";
import { fold } from "./text";

export interface LevelHints {
  /** structured ATS signal: employment type / experience level says internship */
  intern?: boolean;
  /** structured ATS signal: experience level says entry level */
  entry?: boolean;
  /** structured ATS signal: experience level says senior / mid / manager */
  senior?: boolean;
  /**
   * Optional: the experienced level when the ATS states it precisely (e.g. "Director" -> lead,
   * "Senior" -> senior, "Mid level" -> mid). Used only for postings that are not early-career.
   */
  level?: "mid" | "senior" | "lead";
}

export interface TitleVerdict {
  /** level cue found in the title */
  level: Level | null;
  /** title says the role is not entry level (or is a role *about* students, e.g. campus recruiter) */
  excluded: boolean;
  reason?: string;
}

export interface Classification {
  level: Level | null;
  reason: string;
  /** largest "N years of experience" requirement found */
  y?: number;
  gy?: number[];
}

/** Normalise a title for matching. */
export function normTitle(title: string): string {
  return ` ${fold(title)
    .replace(/[‐‑‒–—―]/g, "-")
    .replace(/[|/\\,;:()[\]{}!?*"“”'’]+/g, " ")
    .replace(/\s+-\s+|\s+-|-\s+/g, " - ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

// ── title patterns ──────────────────────────────────────────────────────────

/** Roles that are about hiring / supporting students, not for them. Always excluded. */
const ROLE_ABOUT_STUDENTS: RegExp[] = [
  /\b(campus|university|college|early careers?|early talent|emerging talent|intern(ship)?s?|graduate|student|apprentice(ship)?s?|co-?op) (recruit\w*|talent acquisition|talent partner|sourc\w*|hiring (manager|lead|partner))\b/,
  /\b(campus|university|college) (relations|programs?|partnerships?|lead|manager|ambassador manager|engagement (manager|lead|specialist))\b/,
  /\b(early careers?|early talent|emerging talent) (program(me)?s?|partner|specialist|coordinator|lead|manager|advisor|adviser|consultant|team|business partner)\b/,
  /\bintern(ship)?s? (program(me)?s? (manager|lead|coordinator|specialist|director)|coordinator|manager|mentor|supervisor|lead|advisor|adviser|liaison)\b/,
  /\bgraduate (recruitment (manager|lead|partner|advisor|adviser|specialist|coordinator|officer|administrator)|program(me)?s? (manager|lead|coordinator|director|officer|administrator|specialist)|admissions?|school|studies|student services|enrol?ment|career)\b/,
  /\bapprentice(ship)?s? (coach|assessor|tutor|trainer|manager|coordinator|officer|advisor|adviser|lead|mentor|programme|program|delivery|skills coach|enrol?ment|sales|consultant|quality|funding|compliance|employer|levy|engagement)\b/,
  /\b(skills coach|learning coach|apprenticeship|apprentice) (assessor|tutor)\b/,
  /\bstudent (recruit\w*|advisor|adviser|counsel+or|success|services|affairs|support|experience|engagement|wellbeing|finance|records|accommodation|life|housing|administrator|officer|enrol?ment|admissions)\b/,
  /\bco-?op (coordinator|advisor|adviser|program manager|manager)\b/,
  /\btrainee (coordinator|recruit\w*)\b/,
  /\b(graduate|doctoral|phd) (teaching|research) (assistant|associate)ship\b/,
];

/** Hard seniority markers — never overridden. */
const HARD_SENIOR: RegExp[] = [
  /\b(senior|sr|snr)\b/,
  /\bprincipal\b/,
  /\bstaff (?!accountant|auditor|nurse|assistant|writer|pharmacist|accountants)\w+/,
  /\blead\b(?! gen| generation| qualification| develop| research)/,
  /\bleader\b/,
  /\b(director|directeur|directrice|directora?|direktor|diretor|diretora)\b/,
  /\b(vp|svp|evp|avp|vice president|vice-president)\b/,
  /\bhead (of|chef|teacher|coach|nurse|gardener|cashier|bartender|teller|waiter|cook|engineer|scientist|designer|developer|analyst|trader)\b|^ head\b|\bhead $|\b(department|section|team|division) head\b/,
  /\b(chief|cto|ceo|cfo|coo|cmo|cio|ciso|cpo)\b/,
  /\bpresident\b/,
  /\b(experienced|expert|seasoned|veteran)\b/,
  /\bmid[- ]?(level|senior|weight|career)\b|\bmid $|\bmidlevel\b|\bintermediate\b|\bmedior\b|\bmiddle (level|weight)\b/,
  /\b(distinguished|fellow)\b(?! program| programme)/,
  /\b(managing|general|equity|associate|senior|junior|salaried|founding) partner\b|^ partner\b/,
  /\bsupervis(or|ory)\b|\bsuperintendent\b|\bforeman\b|\bforewoman\b/,
  /\b(teamleiter|abteilungsleiter|bereichsleiter|gruppenleiter|leiter|leiterin|jefe|jefa|gerente|responsable|chef de (service|projet senior|departement))\b/,
  /\b(professor|lecturer|postdoc\w*|post-doc\w*|postdoctoral|attending|physician|surgeon|dentist|pharmacist|psychiatrist)\b/,
  /^(?!.*\b(trainee|apprentice|graduate|junior|intern|student|paralegal|law clerk) (attorney|lawyer|solicitor|barrister|legal counsel)).*\b(attorney|lawyer|counsel|solicitor|barrister)\b(?! trainee| apprentice)/,
];

/** Level markers like "II", "Level 3", "L5", "SDE-2". Ignored for apprenticeships (UK "Level 3 Apprenticeship"). */
const LEVEL_NUMBER: RegExp[] = [
  /\b(ii|iii|iv|vi|vii)\b/,
  /\b(engineer|developer|analyst|scientist|sde|swe|associate|specialist|technician|accountant|consultant|designer|representative|administrator|coordinator|programmer|architect|researcher|officer|agent|manager|writer|tester|auditor|advisor|adviser|nurse|operator|planner|buyer|recruiter|executive|assistant) ?-? ?(2|3|4|5|6|v)\b(?! ?\+| ?- ?\d| ?to ?\d| ?(years?|yrs?|months?))/,
  /\blevel ?(2|3|4|5|6|7|ii|iii|iv)\b/,
  /\b(l|p|ic|e|m|t|g|grade|band) ?-?(3|4|5|6|7|8|9)\b/,
  /\b(sde|swe|mts|smts) ?-? ?(2|3|ii|iii)\b/,
];

/** Soft seniority markers — overridden by a strong title cue (e.g. "Product Manager Intern", "Graduate Area Manager"). */
const SOFT_SENIOR: RegExp[] = [
  /\bmanag(er|ers|ing)\b/,
  /\b(architect|consultant ii|specialist ii)\b/,
  /\b(chef de|charge d affaires)\b/,
  /\bowner\b(?! product)/,
];

const APPRENTICE: RegExp[] = [
  /\bapprentices?\b/,
  /\bapprenticeships?\b/,
  /\bapprenti(e|s|es)?\b/,
  /\b(ausbildung|auszubildende?r?|azubi|lehrling|lehrstelle|duales studium|dualer student|duale studentin|dual study|dual student)\b/,
  /\b(alternance|alternant|alternante|contrat pro|contrat de professionnalisation)\b/,
  /\bjovem aprendiz\b|\baprendiz\b/,
  /\bleerling\b|\bbbl\b/,
];

const INTERN: RegExp[] = [
  /\bintern\b/,
  /\binterns\b/,
  /\binternships?\b/,
  /\bexternships?\b/,
  /\bco-op\b|\bcoop (student|term|program|position|intern|placement)\b|\b(student|summer|fall|winter|spring|autumn) coop\b/,
  /\b(werkstudent|werkstudentin|werkstudierende|working student|studentische (hilfskraft|aushilfe|mitarbeit\w*)|student (assistant|worker|job|trainee|intern|researcher|developer|engineer|analyst|ambassador|employee|programmer|placement|consultant|associate|helper)|studentjob)\b/,
  /\b(praktikum|praktikant|praktikantin|pflichtpraktikum|praktika|praktikanten)\b/,
  /\b(stagiaire|stagiair|stagista|stagiar)\b/,
  /\b(pasantia|pasante|becario|becaria|practicas|practicante|estagio|estagiario|estagiaria|tirocinio|tirocinante|praktyk\w*|stazysta|staz|stazystka|praktikant\w*|harjoittelija|praktikantti|internado)\b/,
  /\b(placement year|industrial placement|year in industry|sandwich placement|summer placement|industrial trainee|internship placement|placement student|year placement|work placement)\b/,
  /\b(summer|winter|fall|autumn|spring) (analyst|associate|student|program|programme|scholar|fellow|research(er)?)\b/,
  /\b(undergraduate|undergrad)\b/,
  /\b(master|masters|bachelor|bachelors|diploma) ?(thesis|arbeit)\b|\b(masterarbeit|bachelorarbeit|abschlussarbeit|thesis student|afstudeerstage|afstudeeropdracht|tfe|pfe|memoire)\b/,
  /\bgraduate (student|researcher|research assistant|teaching assistant)\b/,
  /\bphd (intern|student researcher|residency)\b/,
  /\bインターン|实习|インターンシップ/,
];

/** French/Dutch/Italian "stage" (internship) — but not "stage manager", "early stage" etc. */
function hasStage(t: string): boolean {
  const re = /\bstage\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const before = t.slice(Math.max(0, m.index - 14), m.index);
    const after = t.slice(m.index + 5, m.index + 22);
    if (/(early|late|later|growth|seed|multi|back|one|two|first|next|final|single|each|any|this|that|clinical|pre)[ -]$/.test(before)) continue;
    if (/^ ?(manager|hand|crew|tech\w*|director|design\w*|management|gate|production|right|left|door|lighting|sound|actor|performer|1|2|3|4|i\b|ii\b)/.test(after)) continue;
    return true;
  }
  return false;
}

const NEW_GRAD: RegExp[] = [
  /\bnew ?grads?\b/,
  /\b(new|recent|university|college) graduates?\b/,
  /\bgraduates?\b/,
  /\bgrad\b/,
  /\b(graduate|grad) (program|programme|scheme|trainee|engineer|analyst|developer|scientist)\b/,
  /\bgraduate trainee\b|\btraineeship\b|\btrainee ?(program|programme|programm)\b|\bgraduate engineer trainee\b|\bget\b(?= ?- ?20\d\d| 20\d\d| batch)/,
  /\bmanagement trainee\b|\bmanager in training\b|\b(manager|management) trainee\b/,
  /\bearly careers?\b|\bearly[- ]in[- ]career\b|\bearly talent\b|\bemerging talent\b|\bfuture talent\b|\bnext gen talent\b/,
  /\bcampus (hire|hiring|program|programme|graduate|associate|placement|drive|recruitment drive|20\d\d)\b|\b- campus\b|\bcampus$/,
  /\bclass of 20\d\d\b/,
  /\b20\d\d (graduates?|grads?|batch|passouts?|pass-outs?|start|graduate program|graduate programme)\b/,
  /\bfreshers?\b/,
  /\b(rotational|leadership development|analyst development) program(me)?\b/,
  /\b(absolvent|absolventin|absolventen|hochschulabsolvent\w*|berufseinsteiger\w*|young professional|jeune diplome\w*|recien (graduado|titulado|egresado)|neolaureat\w*|recem-formado|pos-graduacao)\b/,
  /\bv\.?i\.?e\b(?=.*(mois|months|h f|f h|volontariat|international))|\bvolontariat international\b/,
  /\btrainee (solicitor|lawyer|accountant|actuary|auditor|consultant|engineer|developer|analyst)\b/,
  /\b(ai|ml|research) residency\b|\bresidency program(me)?\b/,
  /新卒|校招|校园招聘|应届/,
];

const ENTRY: RegExp[] = [
  /\bjunior\b|\bjr\b|\bjnr\b/,
  /\bentry[- ]?level\b|\bentry level\b|\bniveau d entree\b|\bberufseinstieg\b|\bdebutant\w*\b|\bjunior-\w+/,
  /\btrainee\b/,
  /\b(engineer|developer|analyst|scientist|associate|specialist|technician|accountant|representative|coordinator|administrator|designer|consultant|programmer|tester|assistant|officer|agent|writer|researcher|nurse|auditor|operator) ?-? ?(i|1)\b(?! ?- ?(ii|2)| ?(years?|yrs?|months?|year contract|st\b))/,
  /\blevel ?(1|i)\b(?! ?(-|to|and|or|&) ?(2|ii|3))|\b(l|p|ic|band) ?-?1\b(?! ?(-|to|and|or|&) ?2)|\btier ?(1|i)\b(?! ?(-|to|and|or|&) ?(2|ii))/,
  /\b(sde|swe|mts) ?-? ?(1|i)\b/,
  /\b0 ?- ?[12] ?(years?|yrs?)\b|\b0 ?to ?[12] ?(years?|yrs?)\b|\b(no|zero) experience\b|\b0 ?(years?|yrs?)\b/,
];

/** "Associate X" as a junior prefix (Associate Product Manager, Associate Software Engineer). */
function associateEntry(t: string): boolean {
  // only as a prefix: "Associate Product Manager", "Fresher - Associate Software Engineer", "Junior Associate ..."
  const m = t.match(/(?:^ |- |\bjunior |\bjr )associate ([a-z&]+)/);
  if (!m) return false;
  if (HOURLY_NON_GRAD.test(t)) return false;
  if (/\bassociates?$/.test(t.trim())) return false;
  const next = m[1];
  if (
    /^(director|partner|principal|vice|vp|avp|general|counsel|professor|dean|manag\w*|head|attorney|lawyer|solicitor|creative|chief|medical|editor|architect|lead|staff|senior|sr|principle|clinical|broker|actuary|underwriter|portfolio|investment|banker|banking|attorneys|m&a|corporate|private|venture|credit|equity|deal|deals|transaction|transactions|capital|litigation|legal|law|tax-director|instructor|faculty|curator|registrar|provost|controller|treasurer|engagement|delivery|practice|program-director|veterinarian|vet|veterinary|dentist|dental|physician|doctor|optometrist|pharmacist|psychologist|psychiatrist|therapist|surgeon|nurse|clinician|editor|producer|publisher)$/.test(
      next,
    )
  )
    return false;
  // Banking / PE / law "Associate" is post-analyst, not entry.
  if (/\b(investment banking|private equity|venture|m&a|leveraged finance|equity research|capital markets|law|legal|litigation|corporate finance|consulting) associate\b/.test(t))
    return false;
  return true;
}

/** Hourly / non-graduate roles. These are kept only with an explicit title cue (e.g. "Apprentice Electrician"). */
const HOURLY_NON_GRAD =
  /\b(cashier|driver|warehouse|cook|line cook|chef|server|crew member|crew|cleaner|cleaning|housekeep\w*|picker|packer|barista|store associate|retail associate|sales associate|team member|delivery|courier|security officer|security guard|caregiver|care giver|carer|care assistant|support worker|dishwasher|bartender|host|hostess|stocker|forklift|janitor|custodian|laborer|labourer|mover|merchandiser|nanny|babysitter|sitter|dog walker|waiter|waitress|kitchen|food service|cashier|receptionist|valet|porter|loader|chauffeur|bijrijder|vrachtwagen\w*|truck|operator|monteur|schilder|sheet metal|instructeur|instructor|toezichthouder|mentor|bediening|horeca|magazijn\w*|lagerist|fahrer|fahrerin|kommissionierer\w*|verkaufer\w*|kassierer\w*|reinigung\w*|repartidor\w*|conductor|motorista|operario\w*|bijbaan|aushilfe|minijob|nachtschicht|shift|unloader|order selector|shelf|bagger|greeter|lifeguard|tutor|substitute teacher|cna|home health aide|phlebotomist|call cent(er|re) agent|telemarketer|seasonal|part[- ]time|temp|temporary)\b/;

/** Weak early-career wording that must accompany a bare structured "entry level" flag. */
const EARLY_CAREER_HINT =
  /\b(graduates?|graduating|new grads?|recent grad\w*|students?|junior|entry[- ]level|first (job|role|step)|starting your career|start (of )?your career|kickstart|career start|early[- ]career|no (prior |previous )?experience|without experience|0 ?- ?[12] years?|fresher|trainee|starter\w*|startersfunctie|berufseinsteiger\w*|einsteiger\w*|quereinsteiger\w*|absolvent\w*|young professional|jeune diplome|debutant|recien (graduado|egresado)|reciem formado|we will train you|full training|training provided|on-the-job training)\b/;

export function classifyTitle(title: string): TitleVerdict {
  const t = normTitle(title);

  for (const re of ROLE_ABOUT_STUDENTS) if (re.test(t)) return { level: null, excluded: true, reason: `role-about-students:${re.source.slice(0, 30)}` };

  const isApprentice = APPRENTICE.some((re) => re.test(t));
  const isIntern = INTERN.some((re) => re.test(t)) || hasStage(t);
  const isNewGrad = NEW_GRAD.some((re) => re.test(t));
  const isEntry = ENTRY.some((re) => re.test(t)) || associateEntry(t);

  for (const re of HARD_SENIOR) if (re.test(t)) return { level: null, excluded: true, reason: `senior:${re.source.slice(0, 30)}` };
  if (!isApprentice && !isIntern) for (const re of LEVEL_NUMBER) if (re.test(t)) return { level: null, excluded: true, reason: `level-number:${re.source.slice(0, 30)}` };

  const level: Level | null = isApprentice ? "apprenticeship" : isIntern ? "internship" : isNewGrad ? "new_grad" : isEntry ? "entry" : null;

  if (!level) {
    for (const re of SOFT_SENIOR) if (re.test(t)) return { level: null, excluded: true, reason: `soft-senior:${re.source.slice(0, 30)}` };
    // "Summer 2026" / "Fall 2026" in an otherwise neutral title -> internship season
    if (/\b(summer|fall|autumn|winter|spring) 20\d\d\b/.test(t) && !/\b(start|starting|intake)\b/.test(t)) return { level: "internship", excluded: false, reason: "season" };
    return { level: null, excluded: false };
  }
  // "Assistant Manager", "Associate Manager" with no other cue were handled above; a strong cue overrides soft-senior words.
  if (level === "entry") {
    // weak "entry" cues (Junior / I / Associate) do not override manager-type words unless product/project/program/account
    for (const re of SOFT_SENIOR)
      if (re.test(t) && !/\b(product|project|program|programme|account|accounts|community|marketing|social media|office|case|property|campaign|content|brand|category|relationship|success) manag/.test(t))
        return { level: null, excluded: true, reason: `soft-senior-entry:${re.source.slice(0, 30)}` };
  }
  return { level, excluded: false, reason: "title" };
}

// ── description cues (only consulted when the title is neutral) ───────────

const DESC_INTERN = [
  /\bthis (is an?|role is an?|position is an?) (paid |unpaid |full-time |part-time |\d+[- ](week|month) |summer |remote |hybrid )*(internship|intern position|co-op)\b/,
  /\b(our|the|this) (summer |winter |fall |spring |\d+[- ]month |paid )*(internship|co-op) (program|programme|position|role|opportunity) (is|runs|will|lasts|offers)\b/,
  /\b(duration|length) of (the )?internship\b/,
  /\binternship (duration|period|start date|stipend)\b/,
];
const DESC_NEW_GRAD = [
  /\bthis (is an?|role is an?|position is an?|opportunity is) (new|recent) grad(uate)? (role|position|opportunity)\b/,
  /\b(designed|intended|perfect|ideal|open) (for|to) (new|recent) (college |university )?grad(uate)?s\b/,
  /\b(our|this|the) (\d{4} )?graduate (program|programme|scheme) (is|runs|will|offers|lasts)\b/,
  /\bfreshers? (are |can |may )?(welcome|eligible|apply|encouraged)\b/,
  /\b(new|recent) graduates? (are|is) (welcome|encouraged|eligible)\b/,
];
const DESC_ENTRY = [
  /\bthis (is an?|role is an?|position is an?|is a great) entry[- ]level\b/,
  /\ban entry[- ]level (role|position|opportunity|job)\b/,
  /\b(no|zero) (prior |previous |professional |work |industry )*experience (is )?(required|necessary|needed)\b/,
  /\b0 ?(-|–|to) ?1 (years?|yrs?)\b/,
];

function negatedBefore(text: string, idx: number): boolean {
  const before = text.slice(Math.max(0, idx - 24), idx);
  return /\b(not|isn't|isnt|never|no longer)\b[^.]*$/.test(before);
}

function firstMatch(text: string, res: RegExp[]): boolean {
  for (const re of res) {
    const m = re.exec(text);
    if (m && !negatedBefore(text, m.index)) return true;
  }
  return false;
}

// ── experience & graduation years ───────────────────────────────────────────

const NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15,
};
const N = "(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen)";
const toNum = (s: string) => (/^\d+$/.test(s) ? parseInt(s, 10) : NUM_WORDS[s] ?? NaN);

const EXP_RES: RegExp[] = [
  // "3+ years of (relevant) experience", "2-4 years' professional experience", "minimum 5 years experience"
  new RegExp(`\\b${N}\\s*\\+?\\s*(?:(?:-|–|to|or)\\s*${N}\\s*\\+?\\s*)?(?:years?|yrs?)'?s?\\s+(?:of\\s+)?(?:[a-z/&+-]+\\s+){0,5}?(?:experience|expérience|experiencia|work history|in industry|in a similar role|in the field|working (?:in|with|as|on))`, "g"),
  // "experience: 3+ years", "experience of at least 3 years", "with 2+ years"
  new RegExp(`\\bexperience\\s*(?::|of|-)?\\s*(?:at least|minimum(?: of)?|min\\.?|over|more than)?\\s*${N}\\s*\\+?\\s*(?:(?:-|–|to)\\s*${N}\\s*)?(?:years?|yrs?)`, "g"),
  // German / French / Spanish / Portuguese
  new RegExp(`\\b${N}\\s*\\+?\\s*(?:(?:-|–|bis)\\s*${N}\\s*)?jahre?n?\\s+(?:\\w+\\s+){0,3}?(?:berufserfahrung|erfahrung)`, "g"),
  new RegExp(`\\b${N}\\s*\\+?\\s*(?:(?:-|–|a|à)\\s*${N}\\s*)?(?:ans|annees|años|anos)\\s+(?:d|de)\\s*'?\\s*(?:\\w+\\s+){0,2}?(?:experience|experiencia|experiência)`, "g"),
];

/** Largest years-of-experience requirement found in text (range "2-4 years" counts as 2). */
export function experienceYears(text: string): number | undefined {
  const t = fold(text).replace(/[’`]/g, "'");
  let max: number | undefined;
  for (const re of EXP_RES) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const ctx = t.slice(m.index, m.index + m[0].length + 25);
      const pre = t.slice(Math.max(0, m.index - 40), m.index);
      if (/\b(our|we|we've|we have|team|company|combined|collective|founders?|firm|organi[sz]ation|business|brand|history|since)\b[^.\n]*$/.test(pre)) continue;
      if (/years? (old|of age)|year (degree|program|course|bachelor)|years? in business|years? of (history|operation)|years? of age/.test(ctx)) continue;
      const lo = toNum(m[1]);
      if (!Number.isFinite(lo) || lo < 1 || lo > 15) continue;
      // "0-2 years" is captured as lo=0 above and skipped (fine: no meaningful requirement)
      if (max === undefined || lo > max) max = lo;
    }
  }
  // "0-1 years" style: report nothing; "N+ years" in a short title is handled by the same regexes via title text.
  return max;
}

/** "(3+ years)" style in titles: no "experience" word needed. */
function titleYears(title: string): number | undefined {
  const t = fold(title);
  const m = t.match(/\b(\d{1,2})\s*\+\s*(?:years?|yrs?)\b|\b(\d{1,2})\s*(?:-|–|to)\s*\d{1,2}\s*(?:years?|yrs?)\b|\bmin(?:imum)?\.?\s*(\d{1,2})\s*(?:years?|yrs?)\b/);
  if (!m) return undefined;
  const n = parseInt(m[1] ?? m[2] ?? m[3], 10);
  return n >= 1 && n <= 15 ? n : undefined;
}

export function graduationYears(text: string, now = new Date()): number[] | undefined {
  const t = fold(text);
  const cur = now.getUTCFullYear();
  const lo = cur - 2;
  const hi = cur + 5;
  const years = new Set<number>();
  const yr = "(20\\d\\d)";
  const res: RegExp[] = [
    new RegExp(`\\bclass of '?${yr}`, "g"),
    new RegExp(`\\bgraduat(?:e|es|ing|ion)\\s+(?:date\\s+|year\\s+)?(?:in|by|between|from|of|during|before|after)?\\s*(?:(?:the\\s+)?(?:spring|summer|fall|autumn|winter|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\\s*(?:of\\s+)?)?(?:or\\s+)?${yr}(?:\\s*(?:-|–|and|or|to|/|&)\\s*(?:(?:spring|summer|fall|autumn|winter|may|june|december)\\s+)?${yr})?`, "g"),
    new RegExp(`\\b(?:expected|anticipated)\\s+(?:graduation|completion)[^.\\n]{0,40}?${yr}(?:\\s*(?:-|–|and|or|to|/|&)\\s*${yr})?`, "g"),
    new RegExp(`\\b${yr}(?:\\s*(?:/|&|,|and|or|-|–)\\s*${yr})?\\s*(?:batch|passouts?|pass-outs?|pass outs?|graduates|grads|graduating class|yop)\\b`, "g"),
    new RegExp(`\\b(?:batch|yop|year of passing|passing out|passout|pass-out)\\s*(?:of|in|:|-)?\\s*${yr}(?:\\s*(?:/|&|,|and|or|-|–)\\s*${yr})?`, "g"),
    new RegExp(`\\b(?:new grad|new graduate|university graduate|graduate)\\s*(?:-|–)?\\s*\\(?${yr}\\)?`, "g"),
    new RegExp(`\\b${yr}\\s+(?:new grad|new graduate|university grad|university graduate|graduate)s?\\b`, "g"),
  ];
  for (const re of res) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      for (const g of m.slice(1)) {
        if (!g) continue;
        const y = parseInt(g, 10);
        if (y >= lo && y <= hi) years.add(y);
      }
    }
  }
  if (!years.size) return undefined;
  return [...years].sort((a, b) => a - b);
}

// ── main entry ──────────────────────────────────────────────────────────────

export function classifyJob(title: string, text: string, hints: LevelHints = {}, now = new Date()): Classification {
  const tv = classifyTitle(title);
  if (tv.excluded) return { level: null, reason: tv.reason ?? "excluded" };

  const ftext = fold(text);
  const yDesc = experienceYears(text);
  const yTitle = titleYears(title);
  const y = Math.max(yDesc ?? 0, yTitle ?? 0) || undefined;

  let level: Level | null = tv.level;
  let reason = tv.reason ?? "";

  if (!level) {
    const t = normTitle(title);
    if (hints.senior) return { level: null, reason: "structured-senior" };
    if (hints.intern) {
      level = "internship";
      reason = "structured-intern";
    } else if (firstMatch(ftext, DESC_INTERN) && !y) {
      level = "internship";
      reason = "desc-intern";
    } else if (HOURLY_NON_GRAD.test(t)) {
      return { level: null, reason: "hourly-non-grad" };
    } else if (firstMatch(ftext, DESC_NEW_GRAD) && (!y || y < 2)) {
      level = "new_grad";
      reason = "desc-newgrad";
    } else if (hints.entry && (!y || y < 2) && EARLY_CAREER_HINT.test(`${t} ${ftext}`)) {
      // structured "entry level" flags are often set loosely; require some early-career wording too
      level = "entry";
      reason = "structured-entry";
    } else if (firstMatch(ftext, DESC_ENTRY) && (!y || y < 2)) {
      level = "entry";
      reason = "desc-entry";
    }
    if (!level) return { level: null, reason: "no-entry-signal" };
  }

  // Drop "entry"/"junior" (and anything else) asking for 5+ years.
  if (y !== undefined && y >= 5) return { level: null, reason: `requires-${y}-years`, y };

  const out: Classification = { level, reason };
  if (y !== undefined) out.y = y;
  const gyList = graduationYears(`${title}\n${text}`, now) ?? [];
  if (level === "new_grad") {
    // "Graduate Software Engineer 2026", "New Grad 2027"
    const cur = now.getUTCFullYear();
    for (const m of fold(title).matchAll(/\b(20\d\d)\b(?! ?(intake|start|starters?|entry|cohort|summer|winter|spring|fall|autumn))/g)) {
      const yv = parseInt(m[1], 10);
      if (yv >= cur - 1 && yv <= cur + 3 && !gyList.includes(yv)) gyList.push(yv);
    }
  }
  if (gyList.length) out.gy = gyList.sort((a, b) => a - b);
  return out;
}

// ── experienced levels ──────────────────────────────────────────────────────

/** Leadership: executives, directors, heads, staff/principal/lead ICs, people managers. */
const LEAD: RegExp[] = [
  /\b(chief|cto|ceo|cfo|coo|cmo|cio|ciso|cpo|cro|chro)\b/,
  /\b(vp|svp|evp|avp|vice president|vice-president|president)\b/,
  /\b(director|directeur|directrice|directora?|direktor|diretor|diretora)\b/,
  /\bhead (of|chef)\b|^ head\b|\b(department|section|team|division) head\b/,
  /\bprincipal\b(?! (consultant|associate|analyst)\b)/,
  /\bstaff (?!accountant|auditor|nurse|assistant|writer|pharmacist|accountants|physician|attorney|member)\w+/,
  /\blead\b(?! gen| generation| qualification| develop| research| teacher| to\b)/,
  /\bleader\b/,
  /\b(distinguished|fellow)\b(?! program| programme)/,
  /\b(managing|general|equity|founding|senior) partner\b|^ partner\b/,
  /\bsupervis(or|ory)\b|\bsuperintendent\b|\bforeman\b|\bforewoman\b/,
  /\b(teamleiter|teamleiterin|abteilungsleiter\w*|bereichsleiter\w*|gruppenleiter\w*|leiter|leiterin|jefe|jefa|gerente|responsable|chef de service)\b/,
  /\b(l|ic|e|p|t) ?-?(6|7|8|9)\b|\b(m|mgr) ?-?[1-9]\b/,
];
/** Manager titles that are usually individual-contributor roles (not people leadership). */
const IC_MANAGER =
  /\b(product|project|program|programme|account|accounts|key account|community|marketing|social media|office|case|property|campaign|content|brand|category|relationship|success|customer success|partner|channel|client|territory|portfolio|release|data|it|asset|facilities|event|events|payroll|claims|credit|risk|compliance|quality|supply chain|procurement|purchasing|vendor|inventory|merchandise|merchandising|digital|crm|seo|ecommerce|e-commerce|growth|lifecycle|solutions|operations analyst) manag/;
const SENIOR: RegExp[] = [
  /\b(senior|sr|snr|seniour)\b/,
  /\b(experienced|expert|seasoned|veteran)\b/,
  /\b(iii|iv|v|vi)\b(?! ?-)/,
  /\b(engineer|developer|analyst|scientist|sde|swe|associate|specialist|technician|accountant|consultant|designer|representative|administrator|programmer|architect|researcher|officer|writer|tester|auditor|advisor|adviser|nurse|planner|recruiter) ?-? ?(3|4|5)\b(?! ?\+| ?- ?\d| ?to ?\d| ?(years?|yrs?|months?))/,
  /\blevel ?(3|4|5|iii|iv)\b/,
  /\b(l|ic|e|p|t) ?-?5\b/,
  /\b(sde|swe|mts|smts) ?-? ?(3|iii)\b|\bsmts\b/,
  /\barchitect\b/,
  /\b(professor|consultant physician|attending)\b/,
];
const MID: RegExp[] = [
  /\bmid[- ]?(level|senior|weight|career)\b|\bmid $|\bmidlevel\b|\bintermediate\b|\bmedior\b|\bmiddle (level|weight)\b/,
  /\b(ii)\b/,
  /\b(engineer|developer|analyst|scientist|associate|specialist|technician|accountant|consultant|designer|representative|administrator|programmer|researcher|officer|writer|tester|auditor|advisor|adviser|nurse|planner|recruiter) ?-? ?2\b(?! ?\+| ?- ?\d| ?to ?\d| ?(years?|yrs?|months?))/,
  /\blevel ?(2|ii)\b|\b(l|ic|e|p|t) ?-?(3|4)\b|\b(sde|swe|mts) ?-? ?(2|ii)\b/,
];

/** Level of a posting that is not early-career: lead > senior > mid (default). */
export function experiencedLevel(title: string, hints: LevelHints = {}): { level: "mid" | "senior" | "lead"; reason: string } {
  const t = normTitle(title);
  for (const re of LEAD) if (re.test(t)) return { level: "lead", reason: `lead:${re.source.slice(0, 24)}` };
  if (/\bmanag(er|ers)\b/.test(t) && !IC_MANAGER.test(t)) return { level: "lead", reason: "manager" };
  for (const re of SENIOR) if (re.test(t)) return { level: "senior", reason: `senior:${re.source.slice(0, 24)}` };
  for (const re of MID) if (re.test(t)) return { level: "mid", reason: `mid:${re.source.slice(0, 24)}` };
  if (hints.level) return { level: hints.level, reason: "structured-level" };
  return { level: "mid", reason: "default-mid" };
}

/**
 * Level for every posting. Early-career postings keep the early classifier's level, years (`y`) and
 * graduation years (`gy`); an early-career posting asking 5+ years is dropped (level null). Everything
 * else gets an experienced level and no `y` / `gy`.
 */
export function classifyLevel(title: string, text: string, hints: LevelHints = {}, now = new Date()): Classification & { early: boolean } {
  const c = classifyJob(title, text, hints, now);
  if (c.level) return { ...c, early: true };
  if (c.reason.startsWith("requires-")) return { ...c, early: true };
  const x = experiencedLevel(title, hints);
  return { level: x.level, reason: `${x.reason} (${c.reason})`, early: false };
}
