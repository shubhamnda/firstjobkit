/**
 * Shared text analysis for resumes and job posts. Pure functions, no DOM, no network.
 *
 * - normalize: clean pasted text, strip bullets, count words
 * - tokenize: words with offsets ("C++", ".NET", "R&D" kept whole)
 * - stem: plural folding and a coarse stem
 * - stopwords: English stopwords, job-post filler, generic verbs
 * - skills / skills-data: the curated skills dictionary and matcher (aliases, exact forms)
 * - sections: split job posts and resumes by headings
 * - keywords: repeated words and phrases (RAKE-style) and sequence checks
 * - experience: years asked in a post, date ranges and total years in a resume
 * - education: degrees, graduation years, GPA / percentage / degree-class cut-offs
 * - salary: pay statements in many currencies, including INR lakh / LPA
 * - jobpost: title, requirement tiers, work mode, location, visa sponsorship, level guess
 */
export * from "./normalize";
export * from "./tokenize";
export * from "./stem";
export * from "./stopwords";
export * from "./skills";
export { slugify } from "./skills-data";
export * from "./sections";
export * from "./keywords";
export * from "./experience";
export * from "./education";
export * from "./salary";
export * from "./jobpost";
