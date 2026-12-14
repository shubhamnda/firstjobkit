/**
 * The fresher resume sample shown on /tools/resume-format-for-freshers/, and the downloadable Word
 * and PDF templates made from it at build time. Names and places are invented.
 */
export const FRESHER_SAMPLE = `ANANYA SHARMA
Pune, Maharashtra | +91 XXXXX XXXXX | ananya.sharma@example.com
linkedin.com/in/your-name | github.com/your-name

EDUCATION
BTech, Computer Science, Example Institute of Technology, Pune          2022 – 2026
CGPA 8.1/10. Courses: data structures, databases, operating systems

PROJECTS
Hostel Mess Tracker (React, Node.js, PostgreSQL)                        Jan – Apr 2026
- Built a web app that 120 students used to rate meals and report missed orders
- Cut the mess office's weekly counting from 3 hours to 20 minutes with an export to Excel
- Wrote 35 automated tests; code at github.com/your-name/mess-tracker

Bus Arrival Predictor (Python, scikit-learn)                            Aug – Nov 2025
- Trained a model on 6 weeks of campus bus data that predicts arrival within 3 minutes
- Presented it to 60 students at the college tech fest

INTERNSHIP
Web Development Intern, Example Software, Remote                        May – Jul 2025
- Fixed 18 bugs in a customer dashboard used by 400 businesses
- Added keyboard shortcuts that support staff asked for

SKILLS
Languages: Python, JavaScript, SQL, Java
Tools: React, Node.js, Git, PostgreSQL, Linux

ACTIVITIES
Coordinator, Coding Club: ran 4 workshops for about 80 first-year students`;

export type SampleBlock =
  | { kind: "name"; text: string }
  | { kind: "contact"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "line"; text: string; right?: string }
  | { kind: "bullet"; text: string };

/** Split the sample into typed lines: the name, contact lines, HEADINGS, "title     dates" lines and "- " bullets. */
export function sampleBlocks(text: string = FRESHER_SAMPLE): SampleBlock[] {
  const out: SampleBlock[] = [];
  let seenHeading = false;
  text.split("\n").forEach((raw, i) => {
    const line = raw.trimEnd();
    if (!line.trim()) return;
    if (i === 0) return out.push({ kind: "name", text: line.trim() });
    if (/^[A-Z][A-Z &]+$/.test(line.trim())) {
      seenHeading = true;
      return out.push({ kind: "heading", text: line.trim() });
    }
    if (!seenHeading) return out.push({ kind: "contact", text: line.trim() });
    if (/^-\s/.test(line)) return out.push({ kind: "bullet", text: line.replace(/^-\s+/, "") });
    const [left, right] = line.split(/\s{3,}/);
    out.push(right ? { kind: "line", text: left.trim(), right: right.trim() } : { kind: "line", text: line.trim() });
  });
  return out;
}
