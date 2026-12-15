/**
 * Employer names as people know them. Some career sites only publish a page label ("Dollar General
 * External Career Site"), a department ("Internships") or the server's code ("eeho"), and those used
 * to be shown as the company. Applied when the crawl is merged, so a deploy that reuses the last
 * crawl gets the corrected names too.
 */

/** Shown when neither the career site nor its postings say who the employer is. */
export const UNNAMED = "Company not stated";

/**
 * Oracle career sites by server code, or `code|site` for one site of a shared server. Each name was
 * read from the employer's own postings on that server (December 2026).
 */
const ORACLE = new Map(Object.entries({
  hcbt: "Kotak Mahindra Bank",
  eeho: "Oracle",
  ibxwjb: "Dollar General",
  jpmc: "JPMorgan Chase",
  ekcm: "Indiana University Health",
  ejis: "Mount Sinai Health System",
  edel: "Fortinet",
  hcgn: "Citizens",
  elij: "Spire Healthcare",
  ejov: "GHD",
  hdhe: "Sainsbury's",
  ecnf: "Tradeweb",
  eoja: "Hansen Technologies",
  eolj: "County of Berks",
  echs: "Presbyterian Medical Services",
  ebhu: "Cetera Financial Group",
  effy: "Omeros",
  egpa: "Croydon Council",
  enuf: "Universidad Austral de Chile",
  eewl: "Sundt",
  ehwy: "Ithaca College",
  ebtw: "Southwest Gas",
  edox: "SBI Card",
  evqk: "Virginia local social services",
  "edyo|CX": "Pike",
  "edyo|CX_1": "Burford's Construction",
  "edyo|CX_1001": "United Grid Solutions",
  "ehnn|CX": "TrueBlue",
  "ehnn|CX_3001": "TrueBlue",
  "ehnn|CX_1": "PeopleReady",
  "ehnn|CX_10": "PeopleReady",
  "ehnn|CX_4": "Staff Management | SMX",
  "ekbd|CX_4001": "MCB Group",
  "enpk|CX_1001": "Miral Experiences",
  "erhk|CX_1001": "R+L Carriers",
  "hcxg|CX_1": "Technip Energies",
  "fa-ewjt-saasfaprod1": "EXL",
  "fa-euwp-saasfaprod1": "Mayo Clinic",
  "fa-espx-saasfaprod1": "Cummins",
  "fa-eocc-saasfaprod1": "Hutchinson",
  "fa-elhu-saasfaprod1": "Mapei",
  "fa-elpm-saasfaprod1": "Patterson-UTI",
  "fa-emad-saasfaprod1": "Majesco",
  "fa-enru-saasfaprod1": "Walker Industries",
  "fa-eoic-saasfaprod1|CX_18001": "Hermès",
  "fa-eopd-saasfaprod1": "VodafoneZiggo",
  "fa-epxn-saasfaprod1": "Sidra Medicine",
  "fa-eqid-saasfaprod1": "Marks & Spencer",
  "fa-etiv-saasfaprod1": "Cenomi",
  "fa-evjm-saasfaprod1": "Ali & Sons",
  "fa-epss-saasfaprod1": "Raley's",
  egvv: "Office Depot",
  enxp: "Charles County Public Schools",
  ebqb: "BDO USA",
  ejwl: "Marriott",
  egmk: "Calderys",
  ehjd: "First Abu Dhabi Bank",
  hdix: "Unipol",
  hcwt: "DENSO",
  ekmu: "Fife Council",
  emdz: "Rice University",
  ekgn: "Myriad Genetics",
  "ekbq|CX_1001": "Schroders",
  "fa-ewqq-saasfaprod1": "Hong Kong Baptist University",
}));

/** Labels the general rules below cannot turn into the employer's name, in lower case. */
const EXACT = new Map(Object.entries({
  "there's a reason why fiserv": "Fiserv",
  "explore rh": "RH",
  "jobs onsemi": "onsemi",
  "sungrow europe - welcome traveler!": "Sungrow Europe",
  "legrand group opportunities - join us": "Legrand",
  "site carrière externe sodiaal": "Sodiaal",
  "find jobs - historic environment scotland": "Historic Environment Scotland",
  "bertelsmann-jobs": "Bertelsmann",
  "endeavour group careers": "Endeavour Group",
  "reasonable accommodation sabre": "Sabre",
  "staff openings (external faculty)": "University of Mississippi",
  "lucid software - extra job board": "Lucid Software",
  "teneo external feed for linkedin": "Teneo",
  "talon.one linkedin jobs": "Talon.One",
  "rithum linkedin board": "Rithum",
  "sprout general referrals": "Sprout Social",
  "bge inc. campus recruiting": "BGE Inc.",
  "mthree recruiting portal": "mthree",
  "kaseya careers": "Kaseya",
  "omp careers": "OMP",
  "phmg careers": "PHMG",
  "rightmove careers": "Rightmove",
  "hackerrank careers": "HackerRank",
  "accuweather careers": "AccuWeather",
  "naked farmer careers": "Naked Farmer",
}));

/** Greenhouse boards whose name is only a label, by the board's address; read from their postings. */
const GREENHOUSE = new Map(Object.entries({
  artefactlinkedin: "Artefact",
  artefactjobs: "Artefact",
  cloudbedsthirdpartyboard: "Cloudbeds",
  internaljobsatlush: "Lush",
  referralsuseonly: "Elastic",
  h2lp0ei2nf3oz4ydk7: "Ocado",
}));

export function oracleSite(url: string): { code: string; site: string; id: string } | null {
  const m = url.match(/^https:\/\/([a-z0-9-]+)\.[a-z0-9.]*oraclecloud\.com\/hcmUI\/CandidateExperience\/[^/]+\/sites\/([^/]+)\/job\/([^/?#]+)/i);
  return m ? { code: m[1].toLowerCase(), site: m[2], id: m[3] } : null;
}

const WORKDAY_LABEL = /\s*\((?=[^)]*\b(?:careers?|career ?sites?|careersite|external|jobs)\b)[^)]*\)\s*$/i;
const SITE_WORD = "(?:career|job)s?[ -]?(?:sites?|sections?|pages?|portals?|boards?|website|listings?|postings?)|careerpage|careersite|site minimal template|website|site|section|page";
const TAIL = [
  // "Acme Candidate Experience External Site", "Acme Career Site - New", "Acme Job Listings - Global"
  new RegExp(`(?:^|\\s*[-–—:|]?\\s+)(?:the\\s+)?(?:candidate experience|candidate site)\\b.*$`, "i"),
  new RegExp(`\\s*[-–—:|]?\\s+(?:external|internal)(?:\\s+(?:${SITE_WORD}))?(?:\\s+minimal(?:\\s+template)?)?$`, "i"),
  /\s*[-–—:|]?\s+(?:career ?(?:site|section|website)s?|careers (?:page|section|site|website)|job (?:board|listings))(?:\s*[-–—]?\s*(?:new|global|minimal|english|french|us|uk|uae|academic))?\s*[-–—]?$/i,
  /\s*[-–—:|]?\s+(?:career|job) opportunities$/i,
  /\s*[-–—:|]?\s+(?:talent acquisition|recruitment)(?:\s+(?:team|site))$/i,
  /\s+talent acquisition$/i,
  /\s*[-–—|]\s*linkedin$/i,
];
const HEAD = /^(?:careers|jobs) at\s+/i;
/** What is left is a page label or a department, not a name. */
const NOT_A_NAME = /^(?:the|new|our|corporate|student|global|default|internships?|campus|careers?|jobs?|job opportunities|career page|career team|talent acquisition|external|internal|internal job board|private job board|third-party job posts|referral board|connected|all|people|private|campus private|us internships public|alumni network|staff and faculty|experienced professionals|skilled craft)$/i;

/** "Dollar General External" -> "Dollar General"; "" when nothing but a label is left. */
export function stripLabel(raw: string): string {
  let s = raw.trim().replace(WORKDAY_LABEL, "").replace(HEAD, "");
  for (let i = 0; i < 3; i++) {
    const before = s;
    for (const re of TAIL) s = s.replace(re, "").trim();
    if (s === before) break;
  }
  return s.length < 2 || NOT_A_NAME.test(s) ? "" : s;
}

/** A name that is only the server's address or code: "eeho", "Fa Eocc Saasfaprod1", "egvv.fa.us6.oraclecloud.com". */
function isServerCode(raw: string, code: string): boolean {
  const n = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
  return /oraclecloud\.com$/i.test(raw) || (n(raw) === n(code) && /^(?:[a-z]{4}|fa-.*saasfa.*)$/.test(code));
}

export function companyName(raw: string, url: string): string {
  const o = oracleSite(url);
  if (o) {
    const known = ORACLE.get(`${o.code}|${o.site}`) ?? ORACLE.get(o.code);
    if (known) return known;
    if (isServerCode(raw, o.code)) return UNNAMED;
  }
  const board = url.match(/greenhouse\.io\/([a-z0-9]+)\/jobs\//i);
  return (board && GREENHOUSE.get(board[1].toLowerCase())) || EXACT.get(raw.trim().toLowerCase()) || stripLabel(raw) || raw;
}
