/** Job category from title (first) and department/team (fallback). */
import type { Category } from "../../src/lib/jobs/schema";
import { fold } from "./text";

/** Ordered: first match wins. */
const RULES: [Category, RegExp][] = [
  ["legal", /\b(legal|law|lawyer|attorney|paralegal|counsel|solicitor|barrister|compliance|regulatory affairs|juri\w*|recht\w*|abogad\w*|avocat\w*|notar\w*|contracts? (analyst|administrator|manager))\b/],
  ["people", /\b(recruit\w*|talent acquisition|talent|human resources?|hr|hrbp|people (ops|operations|partner|team|experience)|personal\w*|learning (and|&) development|l&d|payroll|compensation (and|&) benefits|employer brand\w*|workplace experience|ressources humaines|recursos humanos)\b/],
  ["hardware", /\b(data cent(er|re) (technician|engineer|operations|operator)|datacenter technician)\b/],
  ["ai_ml", /\b(machine learning|ml|ai|a i|artificial intelligence|deep learning|nlp|natural language|computer vision|llms?|genai|gen ai|generative|applied scientist|ml ?ops|mlops|reinforcement learning|data scien\w* (ai|ml)|ki|kunstliche intelligenz|intelligence artificielle|perception|robot learning)\b/],
  ["data", /\b(gis|data|analytics|analytic|business intelligence|bi|sql|statistic\w*|biostatistic\w*|quantitative analyst|data scien\w*|insights? analyst|reporting analyst|daten\w*|donnees|datos|dados)\b/],
  ["design", /\b(design\w*|ux|ui|user experience|user interface|graphic|visual|illustrat\w*|animat\w*|motion|creative|art director|artist|3d|video editor|photograph\w*|figma|gestalt\w*|mediengestalt\w*)\b(?! (verification|engineer|engineering))/],
  ["sales", /\b(sales\w*|business development|bdr|sdr|account executive|account manager|account management|inside sales|presales|pre-sales|sales engineer|solutions? engineer|partnerships?|channel|revenue|commercial|vertrieb\w*|ventes?|ventas|vendas|key account|retail sales|lead generation|account ?management|accountmanagement|accountmanager)\b/],
  ["product", /\b(product (manager|management|owner|analyst|operations|ops|specialist|associate|intern)|apm|produktmanage\w*|product)\b(?! design| marketing| support| engineer| development engineer| specialist hardware)/],
  ["marketing", /\b(marketing|growth|seo|sem|content|social media|brand\w*|communications?|comms|public relations|pr|copywrit\w*|community|events?|producer|demand gen\w*|campaign|media|editorial|journalis\w*|writer|influencer|ecommerce|e-commerce|crm|kommunikation|redakt\w*)\b/],
  ["ai_ml", /\b(research scientist|research engineer)\b/],
  ["support", /\b(customer (support|service|success|care|experience)|technical support|tech support|it support|help ?desk|service desk|support (engineer|specialist|analyst|agent|associate|representative|technician)|client (services|support|success)|call cent\w*|kundenservice|kundenbetreuung|desktop support)\b/],
  ["software", /\b(fachinformatiker\w*|systemintegration|software|developer|development engineer|programmer|programming|sde|swe|frontend|front-end|front end|backend|back-end|back end|full ?stack|full-stack|web|mobile|ios|android|devops|sre|site reliability|cloud|platform engineer|infrastructure|security|cyber\w*|qa|quality assurance|test engineer|sdet|automation engineer|systems engineer|it|information technology|network|blockchain|game (developer|programmer|engineer)|gameplay|engine programmer|salesforce developer|sap|erp|database|dba|informatik\w*|softwareentwickl\w*|entwickler\w*|desarrollador\w*|developpeur\w*|desenvolvedor\w*)\b/],
  ["hardware", /\b(cpu|gpu|risc-v|risc v|chip|gnc|guidance navigation|hardware|electrical|electronics?|electronic|mechanical|mechatronic\w*|embedded|firmware|fpga|asic|rtl|vlsi|pcb|rf|analog|semiconductor|silicon|manufacturing|process engineer|production engineer|industrial engineer|civil|structural|chemical engineer|aerospace|avionics|robotics|automotive|electrician|mechanic|technician|welder|machinist|hvac|plumb\w*|maintenance|cnc|plc|controls engineer|test technician|lineman|millwright|elektroniker\w*|mechatroniker\w*|industriemechaniker\w*|elektro\w*|maschinenbau\w*|construction|site engineer|energy|solar|battery|power systems?|nuclear|materials? engineer|optical|photonics|hardware engineer)\b/],
  ["research", /\b(onderzoek\w*|promovend\w*|doktorand\w*|research\w*|scientist|science|laboratory|lab|r&d|phd|postdoc|biolog\w*|chemist\w*|physic\w*|clinical|bioinformatic\w*|genomic\w*|neuro\w*|forsch\w*|recherche|investigacion|pesquisa)\b/],
  ["finance", /\b(hypotheek\w*|mortgage|paraplanner|financ\w*|accounting|accountant|accounts (payable|receivable)|audit\w*|tax|treasury|investment\w*|banking|banker|actuar\w*|risk|credit|underwrit\w*|fp&a|controller|controlling|bookkeep\w*|equity|trading|trader|quant\w*|wealth|asset management|insurance|valuation|m&a|buchhalt\w*|steuer\w*|comptab\w*|contab\w*|financial|economist|economics|summer analyst|investment banking|private equity|venture capital|fund|portfolio)\b/],
  ["software", /\b(engineering|engineer|engineers|tech|technology|technical|ingenieur\w*|ingeniero\w*|engenheir\w*)\b/],
  ["operations", /\b(operations?|ops|supply chain|logistics?|procurement|purchasing|buyer|sourcing|project (manager|coordinator|management|associate)|program (manager|coordinator|associate)|business analyst|strategy|strategic|consult\w*|administrative|administration|admin|office|executive assistant|assistant|coordinator|planner|planning|warehouse|fulfil\w*|inventory|quality|business operations|chief of staff|management trainee|general management|real estate|facilities|facilit\w*|bizops|einkauf|logistik|lagerlogistik|beschaffung|kaufmann|kauffrau|kaufleute|buromanagement|kaufmannisch\w*|betriebswirtschaft\w*|bwl|projekt\w*|project\w*|\w*planner|planer|uitvoerder|backoffice|back office)\b/],
];

export function categorize(title: string, department: string): Category {
  const t = ` ${fold(title).replace(/[/,()|_-]+/g, " ")} `;
  for (const [cat, re] of RULES) if (re.test(t)) return cat;
  const d = ` ${fold(department || "").replace(/[/,()|_-]+/g, " ")} `;
  if (d.trim()) for (const [cat, re] of RULES) if (re.test(d)) return cat;
  return "other";
}
