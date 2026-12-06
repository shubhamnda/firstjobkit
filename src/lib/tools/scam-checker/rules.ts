/**
 * Job scam checker: rule-based signals found in a pasted message, plus checks on the sender's email
 * and the company's real domain. Deterministic, no network. A result is a guide, never a guarantee.
 */

export type Strength = 1 | 2 | 3;
export type RiskLevel = "low" | "medium" | "high";

export interface Signal {
  id: string;
  title: string;
  strength: Strength;
  /** a sign that on its own makes a scam very likely */
  critical: boolean;
  why: string;
  evidence: string[];
}

export interface CheckInput {
  text: string;
  senderEmail?: string;
  companyDomain?: string;
}

export interface Assessment {
  level: RiskLevel;
  score: number;
  signals: Signal[];
  nextSteps: string[];
  wordCount: number;
}

export const STRENGTH_NAME: Record<Strength, string> = { 3: "Strong sign", 2: "Warning sign", 1: "Light sign" };

/* ------------------------------------------------------------------ text helpers */

function snippet(text: string, index: number, length: number): string {
  const pad = 32;
  let start = Math.max(0, index - pad);
  let end = Math.min(text.length, index + length + pad);
  if (start > 0) {
    const sp = text.indexOf(" ", start);
    if (sp > -1 && sp < index) start = sp + 1;
  }
  if (end < text.length) {
    const sp = text.lastIndexOf(" ", end);
    if (sp > index + length) end = sp;
  }
  const s = text.slice(start, end).replace(/\s+/g, " ").trim();
  return `${start > 0 ? "…" : ""}${s}${end < text.length ? "…" : ""}`;
}

/** Up to `max` evidence snippets for all matches of the patterns. */
function findAll(text: string, patterns: RegExp[], max = 3): string[] {
  const hits: { index: number; length: number }[] = [];
  for (const p of patterns) {
    const re = new RegExp(p.source, p.flags.includes("g") ? p.flags : `${p.flags}g`);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (!m[0]) {
        re.lastIndex++;
        continue;
      }
      hits.push({ index: m.index, length: m[0].length });
    }
  }
  hits.sort((a, b) => a.index - b.index);
  const out: string[] = [];
  let lastEnd = -1;
  for (const h of hits) {
    if (h.index < lastEnd) continue; // overlapping matches: one snippet is enough
    out.push(snippet(text, h.index, h.length));
    lastEnd = h.index + h.length + 32;
    if (out.length >= max) break;
  }
  return out;
}

const countMatches = (text: string, re: RegExp) => (text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`)) ?? []).length;

/* ------------------------------------------------------------------ phrase rules */

interface PhraseRule {
  id: string;
  title: string;
  strength: Strength;
  critical?: boolean;
  why: string;
  patterns: RegExp[];
}

const PHRASE_RULES: PhraseRule[] = [
  {
    id: "fee",
    title: "Asks you to pay something",
    strength: 3,
    critical: true,
    why: "Real employers pay you. They do not charge for applying, training, equipment, \"activation\" or a \"refundable\" deposit. A request for money up front is the most common sign of a job scam.",
    patterns: [
      /\b(registration|training|joining|processing|onboarding|application|verification|visa|security|refundable|starter|kit|equipment|uniform|admin|administration|interview|placement|certificate|certification|activation|background check)\s+(fee|fees|charge|charges|deposit|amount|cost)\b/gi,
      /\b(pay|send|deposit|transfer)\s+(a|an|the|us|me)?\s*(small\s+|one[- ]time\s+|refundable\s+)?(fee|deposit|charge|advance)\b/gi,
      /\b(training|starter|work|working|welcome)\s+kit\b/gi,
      /\b(buy|purchase)\s+(your\s+own\s+|the\s+|a\s+)?(equipment|laptop|software|kit|gift\s*cards?)\b/gi,
      /\bgift\s*cards?\b/gi,
      /\b(western union|moneygram)\b/gi,
    ],
  },
  {
    id: "code",
    title: "Asks for a code, PIN or password",
    strength: 3,
    critical: true,
    why: "No employer needs your one-time password (OTP), card security code, PIN or banking login. Anyone who asks for these is trying to get into your accounts.",
    patterns: [
      /\b(otp|one[- ]time\s+(password|passcode|code)|verification\s+code|security\s+code|cvv|cvc)\b/gi,
      /\b(atm|card|bank|upi)\s+pin\b/gi,
      /\b(online|internet|net|mobile)\s+banking\s+(login|password|username|credentials)\b/gi,
    ],
  },
  {
    id: "documents",
    title: "Asks for bank or identity details early",
    strength: 3,
    why: "Employers need ID and bank details only after a real offer, usually through an official HR system. Sent early, they can be used to steal your identity or open accounts in your name.",
    patterns: [
      /\b(bank\s+(account|details|statement|login|information)|account\s+number|routing\s+number|sort\s+code|ifsc|iban|debit\s+card|credit\s+card|card\s+(number|details))\b/gi,
      /\b(passport|aadhaa?r|pan\s+card|social\s+security|ssn|national\s+insurance(\s+number)?|driv(er'?s|ers|ing)\s+licen[cs]e|id\s+(proof|card|copy)|copy\s+of\s+your\s+id|photo\s+id|selfie\s+with)\b/gi,
    ],
  },
  {
    id: "money-movement",
    title: "Cashing cheques, moving money or reshipping parcels",
    strength: 3,
    critical: true,
    why: "Jobs that ask you to deposit a cheque and send part of it on, move money through your account, or receive and reship parcels are well-known frauds. The cheque bounces after you have sent money, and you may be used to move stolen money or goods, which can make you legally responsible.",
    patterns: [
      /\b(cash|deposit)\s+(a|the|this)?\s*(cheque|check)s?\b/gi,
      /\bmobile\s+deposit\b/gi,
      /\b(send|wire|transfer|return)\s+(back\s+)?(the\s+)?(remaining|difference|balance|excess|rest of the)\b/gi,
      /\b(re-?ship|re-?shipping|repackag\w*|re-?label(l)?ing)\b/gi,
      /\b(receive|accept)\s+(packages|parcels|deliveries|goods)\s+(at|to)\s+(your\s+)?(home|address)\b/gi,
      /\b(package|parcel)\s+(handler|forwarder|inspector|coordinator)\b/gi,
      /\b(payment|money|funds|financial)\s+(processing\s+)?(agent|processor|transfer\s+agent)\b/gi,
      /\byour\s+(own\s+)?(bank\s+)?account\s+to\s+(receive|transfer|process)\b/gi,
    ],
  },
  {
    id: "crypto",
    title: "Mentions cryptocurrency",
    strength: 3,
    why: "Genuine employers almost never pay salaries or take payments in cryptocurrency. Crypto transfers are hard to trace or reverse, which is why scammers like them.",
    patterns: [/\b(crypto|cryptocurrency|cryptocurrencies|bitcoin|btc|usdt|tether|ethereum|binance|coinbase|wallet\s+address|crypto\s+wallet)\b/gi],
  },
  {
    id: "tasks",
    title: "Paid tasks, ratings or topping up an account",
    strength: 3,
    critical: true,
    why: "\"Task\" jobs that pay you to like videos, rate products or \"boost orders\" usually start with small real payouts, then ask you to top up your account to unlock bigger tasks. The money you put in does not come back.",
    patterns: [
      /\b(like|rate|review|subscribe to)\s+(youtube\s+|tiktok\s+|instagram\s+)?(videos|products|hotels|apps|posts|restaurants|channels)\b/gi,
      /\b(complete|simple|daily|easy|online)\s+(online\s+)?tasks\b/gi,
      /\b(recharge|top[- ]up)\s+(your\s+)?(account|balance|wallet)\b/gi,
      /\bcommission\s+(per|for\s+each|on\s+each|on\s+every)\s+(task|order|review|rating)\b/gi,
      /\b(optimi[sz]e|boost)\s+(products|orders|apps|data|ratings)\b/gi,
      /\bunlock\s+(the\s+)?(next\s+)?(set|level|tasks|batch)\b/gi,
    ],
  },
  {
    id: "remote-access",
    title: "Asks you to install remote-access or unknown apps",
    strength: 3,
    why: "Remote-access apps give someone control of your phone or computer, including your banking apps. Install work software only after you have verified the employer, and only from official app stores or the company's IT team.",
    patterns: [
      /\b(anydesk|teamviewer|rustdesk|quick\s?support|remote\s+access)\b/gi,
      /\b(install|download)\s+(this|our|the|a)\s+(app|apk|application|software)\b/gi,
      /\b\S+\.apk\b/gi,
    ],
  },
  {
    id: "secrecy",
    title: "Asks you to keep it secret",
    strength: 2,
    why: "Being told not to tell anyone, including your bank, stops friends, family or the bank from warning you.",
    patterns: [/\b(keep\s+(this|it)\s+(offer\s+)?(confidential|secret|private|between\s+us)|do\s+not\s+(tell|inform|discuss\s+with)|don'?t\s+(tell|inform))\b/gi],
  },
  {
    id: "short-links",
    title: "Shortened or chat-app links",
    strength: 1,
    why: "Short links hide where they lead. A real company usually links to its own website. Avoid entering details on a page you reached through a short link.",
    patterns: [/\b(bit\.ly|tinyurl\.com|t\.me|wa\.me|cutt\.ly|rb\.gy|shorturl\.at|is\.gd|goo\.gl|tiny\.cc|rebrand\.ly|lnkd\.in)\/\S*/gi],
  },
];

/* ------------------------------------------------------------------ custom rules */

const CHAT_APPS = /\b(whats\s?app|telegram|signal\s+app|on\s+signal|wechat|viber|google\s+chat|hangouts|kik|wickr|imo\s+app)\b/gi;

function chatRule(text: string): Signal | null {
  const ev = findAll(text, [CHAT_APPS, /\b(interview|onboarding|chat)\s+(via|on|through|over|by)\s+(text|chat|instant\s+messag\w*|sms)\b/gi, /\btext\s+interview\b/gi]);
  if (!ev.length) return null;
  const sentences = text.split(/[.!?\n]+/);
  const chatInterview = sentences.some((s) => {
    const hasChat = new RegExp(CHAT_APPS.source, "i").test(s) || /\b(text|chat|sms)\b/i.test(s);
    return hasChat && /\b(interview|onboarding|hr manager|recruiter|hiring manager)\b/i.test(s);
  });
  return {
    id: "chat",
    title: chatInterview ? "Interview or onboarding by chat app" : "Moves the conversation to a chat app",
    strength: chatInterview ? 3 : 2,
    critical: false,
    why: "Recruiters sometimes use messaging apps to arrange a call, but real interviews are by phone, video or in person with a named person. An interview or onboarding done entirely by chat lets a scammer hide who they are.",
    evidence: ev,
  };
}

const URGENCY = /\b(urgent(ly)?|immediately|right away|asap|act now|today only|limited\s+(slots|seats|positions|vacancies|openings)|only\s+\d+\s+(slots|seats|positions|spots)(\s+left)?|within\s+\d+\s*(hours|hrs|minutes|mins)|expires?\s+(today|tonight|in\s+\d+)|last\s+chance|don'?t\s+miss|will\s+be\s+(cancelled|canceled|withdrawn|given\s+to\s+someone\s+else))\b/gi;

function urgencyRule(text: string): Signal | null {
  const n = countMatches(text, URGENCY);
  if (!n) return null;
  return {
    id: "urgency",
    title: "Pressure to act fast",
    strength: n >= 2 ? 2 : 1,
    critical: false,
    why: "Pressure stops you from checking. A real employer gives you time to think, ask questions and verify them. \"Urgent hiring\" on its own is common in real posts; a deadline in hours is not.",
    evidence: findAll(text, [URGENCY]),
  };
}

function offerRule(text: string): Signal | null {
  const strong = /\b(no\s+interview\s+(is\s+)?(needed|required|necessary)|without\s+(an\s+|any\s+)?interview|hired\s+(immediately|instantly|on\s+the\s+spot|directly))\b/gi;
  const light = /\b(you\s+(have\s+been|are|were|'ve\s+been)\s+(selected|shortlisted|hired|approved|chosen)|(we|i)\s+(found|saw|came\s+across|reviewed)\s+your\s+(resume|cv|profile)|your\s+(resume|cv|profile)\s+(has\s+been|was)\s+(selected|shortlisted))\b/gi;
  const s = countMatches(text, strong);
  const l = countMatches(text, light);
  if (!s && !l) return null;
  return {
    id: "no-interview",
    title: s ? "Job offered without an interview" : "Selected out of the blue",
    strength: s ? 3 : l >= 2 ? 2 : 1,
    critical: false,
    why: "Real jobs involve a conversation with a named person about the work. A message saying you have been selected for a job you do not remember applying for, or hired without an interview, is a common opening for scams.",
    evidence: findAll(text, [strong, light]),
  };
}

const MONEY_RATE =
  /(?:(₹|rs\.?|inr|\$|usd|us\$|£|gbp|€|eur|aud|a\$|cad|c\$|sgd|s\$)\s?(\d[\d,]*(?:\.\d+)?)\s?(k)?|(\d[\d,]*(?:\.\d+)?)\s?(k)?\s?(rupees|rs\.?|inr|usd|dollars|pounds|gbp|euros?|eur|aud|cad|sgd))\s*(?:\/|per|a|an|each|every)?\s*(hour|hr|day|daily|week|weekly)\b/gi;

/** Rough per-day amounts above which simple, entry-level work is implausible. */
const DAILY_LIMIT: Record<string, number> = { inr: 4000, usd: 300, gbp: 250, eur: 280, aud: 400, cad: 400, sgd: 400 };

function currencyOf(raw: string): string {
  const c = raw.toLowerCase().replace(/\./g, "");
  if (c === "₹" || c === "rs" || c === "inr" || c === "rupees") return "inr";
  if (c === "£" || c === "gbp" || c === "pounds") return "gbp";
  if (c === "€" || c.startsWith("eur")) return "eur";
  if (c === "a$" || c === "aud") return "aud";
  if (c === "c$" || c === "cad") return "cad";
  if (c === "s$" || c === "sgd") return "sgd";
  return "usd";
}

function payRule(text: string): Signal | null {
  const evidence: string[] = [];
  const re = new RegExp(MONEY_RATE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const cur = currencyOf(m[1] ?? m[6] ?? "$");
    const amount = parseFloat((m[2] ?? m[4] ?? "0").replace(/,/g, "")) * ((m[3] ?? m[5]) ? 1000 : 1);
    const period = m[7].toLowerCase();
    const perDay = period.startsWith("h") ? amount * 8 : period.startsWith("w") ? amount / 5 : amount;
    if (perDay > (DAILY_LIMIT[cur] ?? 300)) evidence.push(snippet(text, m.index, m[0].length));
    if (evidence.length >= 3) break;
  }
  const phrases = findAll(text, [/\b(easy\s+money|earn\s+big|unlimited\s+(income|earnings)|guaranteed\s+(income|earnings|pay|returns?)|high\s+(pay|income|salary)\s+for\s+(little|minimal|no|simple)\s+\w+)\b/gi]);
  const all = [...evidence, ...phrases].slice(0, 3);
  if (!all.length) return null;
  return {
    id: "pay",
    title: "Pay that seems too high for the work",
    strength: 2,
    critical: false,
    why: "Pay far above the usual rate for simple, entry-level work is bait. Compare it with similar roles on reputable job sites in your country.",
    evidence: all,
  };
}

function easyJobRule(text: string): Signal | null {
  const groups = [
    /\bno\s+(prior\s+|previous\s+)?(experience|skills|qualifications?|degree)\s+(is\s+)?(needed|required|necessary)\b/gi,
    /\b(work\s+from\s+(home|anywhere|your\s+phone)|wfh|from\s+the\s+comfort\s+of\s+your\s+home|just\s+(need|needs)\s+a\s+(smart)?phone|using\s+your\s+(smart)?phone)\b/gi,
    /\b(high\s+(pay|salary|income)|daily\s+(pay|payment|payout)|weekly\s+(pay|payout)|paid\s+(daily|weekly)|extra\s+income|earn\s+up\s+to|side\s+income)\b/gi,
    /\b(\d|one|two|three)\s*(-|to)?\s*(\d)?\s*(hours?|hrs?)\s+(a|per)\s+day\b/gi,
  ];
  const hit = groups.filter((g) => countMatches(text, g) > 0);
  if (hit.length < 2) return null;
  return {
    id: "easy-job",
    title: "\"No experience, high pay, work from home\"",
    strength: hit.length >= 3 ? 3 : 2,
    critical: false,
    why: "Each of these is normal on its own. Together, \"no experience needed\", \"work from home\", a few hours a day and high pay are the most common pitch in fake job ads, because they appeal to almost everyone.",
    evidence: findAll(text, hit),
  };
}

function vagueRule(text: string, words: number): Signal | null {
  const vague = /\b(simple|basic|easy)\s+(tasks|work|job|data\s+entry|typing|copy[- ]paste)\b|\bcopy[- ]paste\s+(work|job)\b/gi;
  const duty = /\b(responsib\w*|duties|you\s+will\s+(be\s+)?\w+|day[- ]to[- ]day|requirements|qualifications|skills|reporting\s+to|team|manager|experience\s+(in|with)|role\s+involves|tasks\s+include)\b/i;
  const pitch = /\b(job|position|role|vacancy|vacancies|hiring|opportunity|post)\b/i;
  const ev = findAll(text, [vague]);
  const noDuties = words >= 40 && pitch.test(text) && !duty.test(text);
  if (!ev.length && !noDuties) return null;
  return {
    id: "vague",
    title: "Vague about the actual work",
    strength: 1,
    critical: false,
    why: "A real job post explains what you will do, who you will work with and which skills you need. Vague duties make it easy to promise anything.",
    evidence: ev,
  };
}

function styleRule(text: string): Signal | null {
  const features: string[] = [];
  const bangs = (text.match(/!/g) ?? []).length;
  if (/!!/.test(text) || bangs >= 4) features.push("many exclamation marks");
  const caps = (text.match(/\b[A-Z]{4,}\b/g) ?? []).filter((w) => !/^(HTML|JSON|HTTP|HTTPS|USDT|ASAP|NOTE|IFSC|SWIFT|IBAN|PAN|UPI|EMEA|APAC|USA|UAE)$/.test(w));
  if (caps.length >= 3) features.push("words in capitals");
  const emoji = (text.match(/[\uD83C-\uDBFF][\uDC00-\uDFFF]|[☀-➿]/g) ?? []).length;
  if (emoji >= 3) features.push("lots of emoji");
  const greet = /\bdear\s+(candidate|applicant|job\s*seeker|beneficiary|user|customer|sir\s*\/\s*madam|sir\s+or\s+madam)\b/i.test(text);
  if (greet) features.push("a generic greeting");
  if (features.length < 2) return null;
  return {
    id: "style",
    title: "Mass-message style",
    strength: 1,
    critical: false,
    why: "Lots of exclamation marks, capitals, emoji or a greeting like \"Dear candidate\" suggest a mass message rather than a recruiter writing to you. On its own this means little: many real messages are informal.",
    evidence: [`Found ${features.join(", ")}.`],
  };
}

/* ------------------------------------------------------------------ domains */

export const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.co.uk", "ymail.com", "outlook.com", "hotmail.com",
  "hotmail.co.uk", "live.com", "msn.com", "aol.com", "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com",
  "mail.com", "gmx.com", "gmx.net", "gmx.de", "yandex.com", "yandex.ru", "rediffmail.com", "qq.com", "163.com", "126.com",
  "zoho.com", "tutanota.com", "web.de", "inbox.com", "mail.ru",
]);

const TWO_PART_SUFFIXES = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk", "ltd.uk", "plc.uk", "co.in", "org.in", "net.in", "gov.in", "ac.in", "firm.in", "gen.in", "ind.in",
  "com.au", "net.au", "org.au", "edu.au", "gov.au", "com.sg", "edu.sg", "gov.sg", "org.sg", "co.nz", "org.nz", "com.br", "co.jp",
  "co.za", "com.my", "com.ph", "com.mx", "com.ng", "co.ke", "com.pk", "com.bd", "com.cn", "com.hk", "co.id", "com.tr", "com.eg",
]);

const ODD_TLDS = new Set(["xyz", "top", "click", "online", "site", "live", "buzz", "icu", "work", "loan", "rest", "cfd", "sbs", "monster", "quest", "cyou", "bond"]);
const FILE_EXT = new Set(["pdf", "doc", "docx", "jpg", "jpeg", "png", "gif", "txt", "xls", "xlsx", "ppt", "pptx", "zip", "csv", "apk", "mp4"]);

export function normaliseDomain(raw: string): string {
  let d = raw.trim().toLowerCase();
  const at = d.lastIndexOf("@");
  if (at > -1) d = d.slice(at + 1);
  d = d.replace(/^[a-z]+:\/\//, "").replace(/^www\./, "");
  d = d.split(/[/?#:\s]/)[0] ?? "";
  return d.replace(/\.$/, "");
}

export function registrable(domain: string): string {
  const parts = domain.split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const lastTwo = parts.slice(-2).join(".");
  return TWO_PART_SUFFIXES.has(lastTwo) ? parts.slice(-3).join(".") : lastTwo;
}

function baseLabel(domain: string): string {
  const reg = registrable(domain);
  return reg.split(".")[0] ?? reg;
}

function tld(domain: string): string {
  const parts = domain.split(".");
  return parts[parts.length - 1] ?? "";
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

const deconfuse = (s: string) => s.replace(/0/g, "o").replace(/1/g, "l").replace(/rn/g, "m").replace(/vv/g, "w").replace(/-/g, "");

/** True when `candidate` imitates `real` (a swapped letter, an extra word, a hyphen) without being it. */
export function looksLike(candidate: string, real: string): boolean {
  if (!candidate || !real || registrable(candidate) === registrable(real)) return false;
  const c = baseLabel(candidate);
  const r = baseLabel(real);
  if (r.length < 4) return false;
  const cd = deconfuse(c);
  const rd = deconfuse(r);
  if (cd === rd) return true;
  if (cd.includes(rd)) return true;
  // the real name spread across subdomains, e.g. brightline.careers-portal.com
  if (candidate.replace(/[.-]/g, "").includes(rd) && !candidate.endsWith(registrable(real))) return true;
  if (Math.max(cd.length, rd.length) >= 6 && levenshtein(cd, rd) <= 2) return true;
  // a near-copy of the name inside a longer address, e.g. brightiine-retail-careers
  if (rd.length >= 6 && cd.length > rd.length) {
    for (let i = 0; i + rd.length <= cd.length; i++) {
      if (levenshtein(cd.slice(i, i + rd.length), rd) <= 1) return true;
    }
  }
  return false;
}

const EMAIL_RE = /[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}/gi;
const DOMAIN_RE = /\b(?:https?:\/\/)?(?:www\.)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?=[/\s,;)"'>]|$)/gi;

export function extractEmails(text: string): string[] {
  return [...new Set((text.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase()))];
}

export function extractDomains(text: string): string[] {
  const withoutEmails = text.replace(EMAIL_RE, " ");
  const out = new Set<string>();
  let m: RegExpExecArray | null;
  const re = new RegExp(DOMAIN_RE.source, "gi");
  while ((m = re.exec(withoutEmails))) {
    const d = normaliseDomain(m[1]);
    if (!d.includes(".") || FILE_EXT.has(tld(d))) continue;
    if (/^\d+(\.\d+)+$/.test(d)) continue;
    out.add(d);
  }
  return [...out];
}

function domainSignals(input: CheckInput): Signal[] {
  const out: Signal[] = [];
  const company = input.companyDomain?.trim() ? normaliseDomain(input.companyDomain) : "";
  const sender = input.senderEmail?.trim() ? normaliseDomain(input.senderEmail) : "";
  const textEmails = extractEmails(input.text);
  const textDomains = extractDomains(input.text);

  // free email addresses
  const freeHits = [
    ...(sender && FREE_EMAIL_DOMAINS.has(sender) ? [input.senderEmail!.trim()] : []),
    ...textEmails.filter((e) => FREE_EMAIL_DOMAINS.has(normaliseDomain(e))),
  ];
  if (freeHits.length) {
    out.push({
      id: "free-email",
      title: "Recruiter uses a free email address",
      strength: company ? 3 : 2,
      critical: false,
      why: "Recruiters at established companies usually write from the company's own domain (name@company.com). Some small businesses use free email, but for a role at a known company it is a strong warning.",
      evidence: [...new Set(freeHits)].slice(0, 3),
    });
  }

  if (company) {
    const candidates = [
      ...(sender && !FREE_EMAIL_DOMAINS.has(sender) ? [{ d: sender, label: `Sender: ${input.senderEmail!.trim()}` }] : []),
      ...textEmails.map(normaliseDomain).filter((d) => !FREE_EMAIL_DOMAINS.has(d)).map((d) => ({ d, label: `Email in the message: @${d}` })),
      ...textDomains.map((d) => ({ d, label: `Link in the message: ${d}` })),
    ];
    const look = candidates.filter((c) => looksLike(c.d, company));
    if (look.length) {
      out.push({
        id: "lookalike",
        title: "Lookalike web address",
        strength: 3,
        critical: false,
        why: `Scammers register addresses that look like a real company's, with an extra word, a hyphen or a swapped letter. The company's own domain is ${company}. Check the exact spelling, and find the company's website through a search rather than a link in the message.`,
        evidence: [...new Set(look.map((c) => c.label))].slice(0, 3),
      });
    }
    if (sender && !FREE_EMAIL_DOMAINS.has(sender) && registrable(sender) !== registrable(company) && !looksLike(sender, company)) {
      out.push({
        id: "mismatch",
        title: "Sender's domain does not match the company",
        strength: 2,
        critical: false,
        why: "The email comes from a different domain than the company's own website. Agencies and hiring platforms sometimes write on a company's behalf, so check the agency, and confirm with the company directly.",
        evidence: [`Sender: ${sender} · Company: ${company}`],
      });
    }
  }

  const odd = [sender, ...textDomains, ...textEmails.map(normaliseDomain)].filter((d) => d && ODD_TLDS.has(tld(d)));
  if (odd.length) {
    out.push({
      id: "odd-tld",
      title: "Unusual web address ending",
      strength: 1,
      critical: false,
      why: "Endings such as .xyz, .top or .online are cheap to register and common in scam sites. Real companies use them too, so treat this as a small sign only.",
      evidence: [...new Set(odd)].slice(0, 3),
    });
  }
  return out;
}

/* ------------------------------------------------------------------ assessment */

export function countWords(text: string): number {
  return (text.trim().match(/\S+/g) ?? []).length;
}

export function assess(input: CheckInput): Assessment {
  const text = input.text ?? "";
  const words = countWords(text);
  const signals: Signal[] = [];

  for (const r of PHRASE_RULES) {
    const evidence = findAll(text, r.patterns);
    if (evidence.length) {
      signals.push({ id: r.id, title: r.title, strength: r.strength, critical: !!r.critical, why: r.why, evidence });
    }
  }
  for (const fn of [chatRule, urgencyRule, offerRule, payRule, easyJobRule, styleRule]) {
    const s = fn(text);
    if (s) signals.push(s);
  }
  const vague = vagueRule(text, words);
  if (vague) signals.push(vague);
  signals.push(...domainSignals(input));

  signals.sort((a, b) => b.strength - a.strength || Number(b.critical) - Number(a.critical));
  const score = signals.reduce((n, s) => n + s.strength, 0);
  const level: RiskLevel =
    signals.some((s) => s.critical) || score >= 6 ? "high" : score >= 3 || signals.some((s) => s.strength === 3) ? "medium" : "low";

  return { level, score, signals, nextSteps: nextSteps(signals, level), wordCount: words };
}

function nextSteps(signals: Signal[], level: RiskLevel): string[] {
  const has = (...ids: string[]) => signals.some((s) => ids.includes(s.id));
  const steps: string[] = [];
  if (has("fee", "tasks", "crypto", "money-movement")) {
    steps.push("Do not pay, buy gift cards, top up an account or move money for them. If you already have, contact your bank or payment provider now: they may be able to stop or reverse it.");
  }
  if (has("documents", "code")) {
    steps.push("Do not send ID, bank details or any codes. If you already have, tell your bank, change your passwords and watch your accounts. In many countries you can also add a fraud alert to your credit file.");
  }
  if (has("remote-access")) {
    steps.push("Do not install anything they send. If you did, uninstall it, run a security scan and change your passwords from a different device.");
  }
  steps.push("Find the company's official website yourself (search for it; do not use links in the message) and check the job is listed on its careers page.");
  steps.push("Contact the company using the phone number or email on its official site, and ask whether the recruiter and the job are real.");
  if (has("chat", "free-email", "mismatch", "lookalike")) {
    steps.push("Ask for a phone or video interview with a named person and an email from the company's own domain. A real recruiter will agree.");
  }
  steps.push(
    level === "high"
      ? "Stop replying, and report the message or profile to the job site, app or platform where it reached you."
      : "If anything feels wrong, report the post or profile to the job site or app where you found it.",
  );
  return steps;
}

/* ------------------------------------------------------------------ reporting and examples */

export const REPORTING: { region: string; where: { name: string; url?: string; note?: string }[] }[] = [
  { region: "United States", where: [{ name: "Federal Trade Commission (FTC)", url: "https://reportfraud.ftc.gov" }, { name: "FBI Internet Crime Complaint Center (IC3)", url: "https://www.ic3.gov" }] },
  { region: "United Kingdom", where: [{ name: "Action Fraud (England, Wales and Northern Ireland)", url: "https://www.actionfraud.police.uk" }, { name: "Police Scotland", note: "call 101" }, { name: "Scam text messages", note: "forward them to 7726" }] },
  { region: "India", where: [{ name: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in" }, { name: "Cyber fraud helpline", note: "call 1930" }] },
  { region: "Canada", where: [{ name: "Canadian Anti-Fraud Centre", url: "https://antifraudcentre-centreantifraude.ca" }] },
  { region: "Australia", where: [{ name: "Scamwatch", url: "https://www.scamwatch.gov.au" }, { name: "ReportCyber, if you lost money or data", url: "https://www.cyber.gov.au" }] },
  { region: "Singapore", where: [{ name: "ScamShield helpline", note: "call 1799" }, { name: "Singapore Police Force online report", url: "https://www.police.gov.sg" }] },
  { region: "European Union and elsewhere", where: [{ name: "Your national police", note: "most have online fraud reporting" }, { name: "Your national consumer protection authority" }] },
  { region: "Everywhere", where: [{ name: "The job site or app", note: "use the report option on the post or profile" }, { name: "The company being impersonated", note: "through its official website" }] },
];

export const SCAM_EXAMPLE: Required<CheckInput> = {
  text: `Dear Candidate,

Congratulations!! Your profile has been SHORTLISTED for the post of Remote Data Entry Assistant at Brightline Retail. NO INTERVIEW REQUIRED. No experience needed, work from home only 2 hours a day and earn $350 per day, paid weekly.

To activate your employee account you must pay a refundable registration fee of $85 for your training kit. Payment by gift cards or USDT is accepted. After payment send a photo of your passport and your bank account details for salary setup.

Our HR manager will complete your onboarding on Telegram: @brightline_hr_desk. Only 5 slots left, reply within 24 hours or the offer will be cancelled. Please keep this offer confidential.

Apply here: http://brightIine-retail-careers.top/apply`,
  senderEmail: "brightline.hr.team@gmail.com",
  companyDomain: "brightlineretail.com",
};

export const GENUINE_EXAMPLE: Required<CheckInput> = {
  text: `Hi Priya,

Thank you for applying for the Junior Data Analyst role (reference DA-2291) at Brightline Retail. I'm Sam Okafor from the talent acquisition team.

We would like to invite you to a 30-minute video interview with Hannah Lee, Analytics Manager. In the role you would build weekly sales dashboards, clean data from our stores and present findings to regional managers. The salary range is listed on the job post on our careers page.

Could you share two or three times that suit you next week? I'll send a calendar invitation from this address.

Best wishes,
Sam Okafor
Talent Acquisition, Brightline Retail
brightlineretail.com/careers`,
  senderEmail: "sam.okafor@brightlineretail.com",
  companyDomain: "brightlineretail.com",
};
