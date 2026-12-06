/**
 * Word lists used to find the words in a job post that carry meaning.
 *
 * - STOPWORDS: ordinary English function words.
 * - JOB_FILLER: words every job post uses that say nothing about the job itself ("strong",
 *   "candidate", "opportunity"), plus equal-opportunity boilerplate ("gender", "veteran").
 * - GENERIC_VERBS: work verbs too common to be keywords on their own ("build", "drive", "support").
 *
 * All entries are lower case. `isNoise` checks all three.
 */

export const STOPWORDS: ReadonlySet<string> = new Set(
  `a about above after again against all almost along already also although always am among an and another any anyone anything are
  around as at be became because become been before being below between both but by can cannot could did do does doing done down
  during each either else enough etc even ever every few for from further get gets getting given gives go goes going got had has have
  having he her here hers herself him himself his how however i if in into is it its itself just least less let like likely made make
  many may me might mine more most much must my myself near need needs neither never no nor not now of off often on once one only onto
  or other others otherwise our ours ourselves out over own per perhaps please quite rather really same see seem seems several shall
  she should since so some something sometimes still such than that the their theirs them themselves then there therefore these they
  this those though through throughout thus to together too toward towards under unless until up upon us very via want wants was we
  well were what whatever when whenever where wherever whether which while who whom whose why will with within without would yet you
  your yours yourself yourselves e g i e eg ie vs`.split(/\s+/).filter(Boolean),
);

export const JOB_FILLER: ReadonlySet<string> = new Set(
  `ability able abilities accommodation accommodations additional advantage age along ancestry applicant applicants application
  applications apply applying appropriate area areas around asset assets basis benefit benefits best better big bring candidate
  candidates career careers chance citizenship closely color colour committed company companies competitive comprehensive consider
  considered core creed culture current day days dedicated demonstrated desire desired disability disabilities discrimination diverse
  diversity eeo effective effectively eligible employee employees employer employment encourage encouraged ensure environment equal
  equivalent essential ethnicity excellent exceptional excited exciting expected experience experienced experiences expertise
  familiarity familiar field fields first focus focused following full gender genetic good great grow growing growth hands help high
  highly hire hiring hours ideal identity ideally impact important include includes including individual individuals information
  inclusive job jobs join key kind knowledge large law laws level levels life looking love lot lots marital matter member members
  minimum mission month months national nature new nice number offer offers opportunities opportunity orientation origin part people
  person plus position positions pregnancy preference preferred prior proficiency proficient proven qualification qualifications
  qualified race range real related relevant religion required requirement requirements responsibilities responsibility responsible
  results right role roles salary sex sexual similar skill skilled skills solid status strong success successful take team teams thing
  things time today top total type understanding unique upon variety various veteran veterans want way ways week weeks welcome wide
  work worked working world year years`.split(/\s+/).filter(Boolean),
);

export const GENERIC_VERBS: ReadonlySet<string> = new Set(
  `achieve act add adapt address align allow assist become begin bring build building built carry change come communicate complete
  conduct contribute coordinate create creating deliver delivering demonstrate develop developing do drive driving enable engage
  enhance establish execute explore find focus gain give grow handle have help identify implement improve increase influence keep
  learn lead leading leverage maintain make manage managing meet move own owning participate partner perform plan play prepare
  produce provide providing put reach reduce report run serve set share show solve start stay succeed support supporting take
  thrive track translate try turn understand use using utilize work write writing`.split(/\s+/).filter(Boolean),
);

/** True for words that should never be a keyword on their own. */
export function isNoise(word: string): boolean {
  const w = word.toLowerCase();
  return STOPWORDS.has(w) || JOB_FILLER.has(w) || GENERIC_VERBS.has(w);
}
