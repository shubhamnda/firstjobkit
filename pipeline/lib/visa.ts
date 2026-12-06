/** Visa sponsorship signal from posting text. "no" wins over "yes" when both appear. */
import type { Visa } from "../../src/lib/jobs/schema";
import { fold } from "./text";

const TOPIC = /sponsor|visa|work permit|right to work|work authori[sz]ation|authori[sz]ed to work|h-?1b|immigration|relocation/;

const NO: RegExp[] = [
  /\b(unable|not able|cannot|can ?not|can't|won't|will not|do not|don't|does not|doesn't|are not|is not|not in a position|no longer|not currently|currently not|currently unable|not)\b[^.]{0,40}\b(sponsor\w*|visa support)/,
  /\bno (visa |immigration |work permit |employment )?sponsorship\b/,
  /\bsponsorship (is |will )?(not|un)(available|offered|provided|possible|supported)\b/,
  /\bwithout (the )?(need (for|of) |requiring |requirement (for|of) )?(current or future |future |any )?(visa |employer |immigration |work )?sponsorship\b/,
  /\b(must|should|need to|required to) (already )?(have|hold|possess|be granted) (the |a |full |valid |existing |unrestricted |permanent |current )*(legal )?(right to work|work authori[sz]ation|work permit|authori[sz]ation to work)\b/,
  /\b(must|should|need to) be (legally )?(authori[sz]ed|eligible|permitted) to work\b[^.]{0,80}\b(without|now and in the future|on a permanent basis|unrestricted)/,
  /\bnot (eligible|able) (for|to (receive|offer)) (visa |immigration )?sponsorship\b/,
  /\b(we|the company) (do|does|will|can|are) not (offer|provide|support) (visa|immigration|relocation and visa)\b/,
  /\bkein\w* (visa|arbeitserlaubnis)|\bpas de (sponsor|visa)/,
];

const YES: RegExp[] = [
  /\bvisa sponsorship (is |will be )?(available|provided|offered|possible|supported|included)\b/,
  /\b(we|will|can|able to|happy to|do|are able to|is able to|willing to|open to)\s+(offer\s+|provide\s+|support\s+)?(visa\s+|immigration\s+|h-?1b\s+|work permit\s+)?sponsor(s|ing|ship)?\b/,
  /\bsponsor (your |a |the |work |employment )*(visa|visas|h-?1b|work permit|work permits|skilled worker visa|immigration)\b/,
  /\b(offer|offers|provide|provides|including|includes|with) (full |comprehensive )?(visa|immigration|h-?1b) (sponsorship|support|assistance)\b/,
  /\bh-?1b (sponsorship|transfer)s? (is |are )?(available|offered|provided|supported|welcome)\b/,
  /\brelocation (and|&|\+|with) (visa|immigration) (support|assistance|sponsorship)\b/,
  /\b(visa|immigration) (support|assistance|sponsorship) (and|&|\+) relocation\b/,
  /\b(visa|immigration) (support|assistance) (is )?(available|provided|offered)\b/,
  /\bsponsorship (is |will be )?(available|offered|provided)\b/,
  /\b(skilled worker|tier 2|blue card|h-?1b|o-?1|tn) (visa )?sponsorship (is )?(available|offered|provided|possible)\b/,
];

export function detectVisa(text: string): Visa {
  if (!text) return "unknown";
  const t = fold(text);
  if (!TOPIC.test(t)) return "unknown";
  const sentences = t.split(/[.!?;]\s+|\n+/);
  let yes = false;
  for (const s of sentences) {
    if (!TOPIC.test(s)) continue;
    for (const re of NO) if (re.test(s)) return "no";
    if (!yes && /visa|immigration|h-?1b|work permit|blue card/.test(s)) for (const re of YES) if (re.test(s)) yes = true;
  }
  return yes ? "yes" : "unknown";
}
