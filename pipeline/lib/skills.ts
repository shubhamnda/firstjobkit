/**
 * Curated skills dictionary. Each tag has a matcher run on folded (lowercase,
 * diacritic-free) text. Add tags here; keep them lowercase and short.
 */
import { fold } from "./text";

type Matcher = RegExp | ((t: string, raw: string) => boolean);

const w = (s: string) => new RegExp(`(?:^|[^a-z0-9+#.])(?:${s})(?![a-z0-9+#])`);

export const SKILLS: [string, Matcher][] = [
  // languages
  ["python", w("python")],
  ["java", w("java")],
  ["javascript", w("javascript|ecmascript|es6")],
  ["typescript", w("typescript")],
  ["c++", w("c\\+\\+|cpp")],
  ["c#", w("c#|csharp|c sharp")],
  ["c", (t) => /(?:^|[\s,(/])c(?:\s*[,/)]\s*(?:c\+\+|java|python|rust|go|assembly|embedded)|\s+(?:and|or)\s+(?:c\+\+|assembly|python|java)|\s+programming|\s+language)\b/.test(t) || /\bc\/c\+\+/.test(t)],
  ["go", (t, raw) => /\bgolang\b/.test(t) || /(?:^|[\s,(/])Go(?=\s*[,/)]|\s+(?:and|or)\s+[A-Z]|\s+\(golang\))/.test(raw)],
  ["rust", (t, raw) => /\bRust\b/.test(raw) && /\b(rust)\b[^.]{0,40}\b(c\+\+|go|python|systems|programming|language|async|tokio|cargo)\b|\b(c\+\+|go|python|systems|languages?)\b[^.]{0,40}\brust\b/.test(t)],
  ["ruby", w("ruby")],
  ["php", w("php")],
  ["kotlin", w("kotlin")],
  ["swift", (t, raw) => /\bSwift(?!\s+(?:code|network|payment|transfer|message))\b/.test(raw) && /\b(ios|swiftui|xcode|objective-c|apple|mobile)\b/.test(t)],
  ["scala", w("scala")],
  ["r", (t) => /(?:^|[\s,(/])r(?:\s*[,/)]\s*(?:python|sql|stata|sas)|\s+(?:and|or)\s+(?:python|sql|stata|matlab)|\s+programming|\s+language|studio)\b|\b(?:python|sql|stata|sas|matlab)\s*(?:[,/]|and|or)\s*r\b(?![\s-]*&)/.test(t)],
  ["matlab", w("matlab")],
  ["sql", w("sql|t-sql|pl\\/sql|plsql")],
  ["bash", w("bash|shell scripting|shell scripts")],
  ["dart", w("dart")],
  ["elixir", w("elixir")],
  ["haskell", w("haskell")],
  ["solidity", w("solidity")],
  ["verilog", w("verilog|systemverilog")],
  ["vhdl", w("vhdl")],
  ["html", w("html5?")],
  ["css", w("css3?|scss|sass")],
  // frameworks & libraries
  ["react", w("react(?:\\.js|js)?")],
  ["react native", w("react native")],
  ["angular", w("angular(?:js)?")],
  ["vue", w("vue(?:\\.js|js)?")],
  ["next.js", w("next\\.js|nextjs")],
  ["node.js", w("node(?:\\.js|js)")],
  ["django", w("django")],
  ["flask", w("flask")],
  ["fastapi", w("fastapi")],
  ["spring", w("spring boot|spring framework|spring mvc")],
  ["rails", w("ruby on rails|rails")],
  [".net", w("\\.net|dotnet|asp\\.net")],
  ["flutter", w("flutter")],
  ["graphql", w("graphql")],
  ["tailwind", w("tailwind(?:css)?")],
  ["pytorch", w("pytorch")],
  ["tensorflow", w("tensorflow|keras")],
  ["scikit-learn", w("scikit-learn|sklearn|scikit learn")],
  ["pandas", w("pandas")],
  ["numpy", w("numpy")],
  ["llm", w("llms?|large language models?|genai|generative ai")],
  ["nlp", w("nlp|natural language processing")],
  ["computer vision", w("computer vision|opencv")],
  ["machine learning", w("machine learning")],
  ["deep learning", w("deep learning")],
  // data & cloud tools
  ["aws", w("aws|amazon web services")],
  ["gcp", w("gcp|google cloud")],
  ["azure", w("azure")],
  ["docker", w("docker")],
  ["kubernetes", w("kubernetes|k8s")],
  ["terraform", w("terraform")],
  ["linux", w("linux|unix")],
  ["git", w("git|github|gitlab")],
  ["ci/cd", w("ci\\/cd|continuous integration")],
  ["kafka", w("kafka")],
  ["spark", w("apache spark|pyspark|spark sql|spark streaming|spark\\/hadoop|hadoop\\/spark|spark,|spark\\)")],
  ["hadoop", w("hadoop")],
  ["airflow", w("airflow")],
  ["dbt", w("dbt")],
  ["snowflake", w("snowflake")],
  ["bigquery", w("bigquery")],
  ["databricks", w("databricks")],
  ["postgresql", w("postgres(?:ql)?")],
  ["mysql", w("mysql")],
  ["mongodb", w("mongo(?:db)?")],
  ["redis", w("redis")],
  ["elasticsearch", w("elasticsearch|opensearch")],
  ["tableau", w("tableau")],
  ["power bi", w("power ?bi")],
  ["looker", w("looker")],
  ["excel", (t, raw) => /\b(microsoft|ms|advanced) excel\b|\bexcel (skills|spreadsheets?|formulas?|vba|macros)\b|\bgoogle sheets\b/.test(t) || /[a-z,(/] Excel\b|\bExcel[,/)]/.test(raw)],
  ["selenium", w("selenium")],
  ["cypress", w("cypress")],
  ["jira", w("jira")],
  ["rest api", w("rest(?:ful)? apis?|restful")],
  ["microservices", w("microservices?")],
  // design
  ["figma", w("figma")],
  ["sketch", (t, raw) => /\bSketch\b/.test(raw) && /\b(figma|adobe|ui|ux|prototyp)/.test(t)],
  ["photoshop", w("photoshop")],
  ["illustrator", w("adobe illustrator|illustrator")],
  ["adobe creative suite", w("adobe creative (?:suite|cloud)|indesign|premiere pro|after effects")],
  ["blender", w("blender")],
  ["unity", (t, raw) => /\bUnity\b/.test(raw) && /\b(c#|game|3d|unreal|engine|ar\/vr|xr)\b/.test(t)],
  ["unreal", w("unreal engine|unreal|ue5|ue4")],
  // engineering tools
  ["autocad", w("autocad")],
  ["solidworks", w("solidworks")],
  ["cad", w("cad (?:software|design|tools?|drawings?|modell?ing)|cad\\/cam|catia|creo|siemens nx|autodesk inventor|fusion 360")],
  ["ansys", w("ansys")],
  ["plc", w("plc|plcs")],
  ["labview", w("labview")],
  ["embedded", w("embedded systems?|embedded software|embedded c|rtos")],
  ["fpga", w("fpga")],
  // business
  ["salesforce", w("salesforce")],
  ["hubspot", w("hubspot")],
  ["sap", (t, raw) => /\bSAP\b/.test(raw)],
  ["seo", w("seo|search engine optimi[sz]ation")],
  ["google analytics", w("google analytics|ga4")],
  ["google ads", w("google ads|adwords|ppc|paid search")],
  ["social media", w("social media")],
  ["copywriting", w("copywriting|copywriter")],
  ["crm", w("crm")],
  ["financial modeling", w("financial model(?:l)?ing|financial models?|dcf|valuation models?")],
  ["accounting", w("accounting|bookkeeping|gaap|ifrs")],
  ["statistics", w("statistics|statistical|regression analysis|hypothesis testing")],
  ["a/b testing", w("a\\/b test(?:ing|s)?|experimentation")],
  ["market research", w("market research")],
  ["project management", w("project management")],
  ["agile", w("agile|scrum|kanban")],
  ["customer service", w("customer service")],
  ["data analysis", w("data analysis|data analytics")],
  ["data visualization", w("data visuali[sz]ation")],
  ["cybersecurity", w("cyber ?security|information security|infosec|penetration testing|siem")],
  ["networking", w("tcp\\/ip|computer networking|network engineering|network protocols|cisco|ccna|routing and switching")],
];

/** Up to `max` tags: title matches first, then by number of mentions in the description. */
export function extractSkills(title: string, description: string, max = 8): string[] {
  const ft = fold(title);
  const fd = fold(description).slice(0, 30000);
  const scored: [string, number][] = [];
  for (const [tag, m] of SKILLS) {
    let score = 0;
    const hit = (t: string, raw: string) => (m instanceof RegExp ? m.test(t) : m(t, raw));
    if (hit(ft, title)) score += 100;
    if (hit(fd, description)) {
      score += 1;
      if (m instanceof RegExp) {
        const g = new RegExp(m.source, "g");
        const n = fd.match(g)?.length ?? 1;
        score += Math.min(n, 10);
      }
    }
    if (score) scored.push([tag, score]);
  }
  scored.sort((a, b) => b[1] - a[1]);
  const out = scored.map((s) => s[0]);
  // drop generic tags when a specific one is present
  const drop = new Set<string>();
  if (out.includes("react native")) drop.add("react");
  if (out.includes("next.js")) drop.add("react");
  if (out.includes("autocad") || out.includes("solidworks")) drop.add("cad");
  return out.filter((t) => !drop.has(t) || out.indexOf(t) < 3).slice(0, max);
}
