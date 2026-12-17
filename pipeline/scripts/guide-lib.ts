import type { CompactJob } from "../../src/lib/jobs/schema";

/** Recruiters, staffing firms and job marketplaces that post other companies' jobs: left out of employer rankings. */
export const RESELLERS = new Set([
  "Jobgether", "Weekday AI", "Weekday", "Hudson Manpower", "Sperton Global AS", "JMT Consultants",
  "IGNITE CHANGE CONSULTANCY - FZCO", "Mercor", "GenZS Recruitment solutions",
]);
/** Test posts left on a live careers site. */
const TEST_EMPLOYERS = new Set(["Oneco 1"]);

/** Places the crawl reads as India that are not: Salem in the US, Kota in Malaysia and Indonesia, Metro Manila ("NCR"), and "IN" for Indiana. */
const INDIA_WORD = /\bindia\b|bengaluru|bangalore|mumbai|pune|hyderabad|chennai|delhi|gurugram|gurgaon|noida|kolkata/i;
const NOT_INDIA = /\bkota (damansara|jakarta|yogyakarta)|lahore|faisalabad|(san juan|quezon city|makati|makati city), ncr|winston.?salem|\bsalem(,| ·)? ?(or|nh|ma|nj|in|oregon)\b|salem end road|^\s*(salem|in|national capital region)\s*$|\bremote(,| -) in\b|^in - remote|telecommuter us|· in\s*$|washington d\.c\./i;
export const inIndia = (j: CompactJob) => j.r.includes("india") && !TEST_EMPLOYERS.has(j.c) && (INDIA_WORD.test(j.l) || !NOT_INDIA.test(j.l));
