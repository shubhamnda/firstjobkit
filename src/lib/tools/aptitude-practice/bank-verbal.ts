/**
 * Verbal ability questions. Original sentences and passages, written for this site.
 */
import { type Question, fixed, mc } from "./types";

const PASSAGE_INTERNSHIP =
  "Many students treat an internship as a line on a resume. A more useful view is to treat it as a trial run of a career. In eight to twelve weeks, an intern can learn what a team actually does each day, which tasks feel energising and which feel draining, and which skills the full-time staff rely on most. Those observations are worth more than the certificate at the end, because they help the student choose the next step with evidence rather than guesswork.";

const PASSAGE_BICYCLES =
  "When a mid-sized city introduced shared bicycles, planners expected them to replace short car trips. A year later, the data showed something different: most bicycle trips replaced walking or bus rides, not car journeys. The planners did not call the scheme a failure. Instead, they added protected lanes on the busiest routes, reasoning that drivers would switch only if cycling felt safe. The lesson they drew was that a new option changes behaviour only when it removes the obstacle that kept people from choosing it.";

const PASSAGE_FEEDBACK =
  "Feedback is most useful when it is specific and arrives soon after the work. A comment such as “good job” feels pleasant but gives the listener nothing to repeat. By contrast, “your summary on the first slide let the client decide quickly” names the behaviour and its effect, so it can be repeated on purpose. Feedback given weeks later loses much of this value, because the details of the work have already faded.";

const ERR = (parts: [string, string, string]): [string, string, string, string] => [...parts, "No error"];
const errText = (parts: [string, string, string]) => `Which part of the sentence has an error?\n${parts.join(" / ")}`;

export const VERBAL: Question[] = [
  // ---------- synonyms ----------
  mc({ id: "v-syn-01", topic: "synonyms", difficulty: "easy", text: "Choose the word closest in meaning to “abundant”.", explanation: "Abundant means existing in large amounts: plentiful." }, "Plentiful", ["Scarce", "Narrow", "Hidden"]),
  mc({ id: "v-syn-02", topic: "synonyms", difficulty: "easy", text: "Choose the word closest in meaning to “brief”.", explanation: "Brief means lasting a short time or using few words." }, "Short", ["Long", "Loud", "Honest"]),
  mc({ id: "v-syn-03", topic: "synonyms", difficulty: "medium", text: "Choose the word closest in meaning to “candid”.", explanation: "Candid means open and honest in what one says: frank." }, "Frank", ["Secretive", "Careful", "Cheerful"]),
  mc({ id: "v-syn-04", topic: "synonyms", difficulty: "medium", text: "Choose the word closest in meaning to “diligent”.", explanation: "Diligent means showing steady care and effort in work: industrious." }, "Industrious", ["Lazy", "Careless", "Clever"]),
  mc({ id: "v-syn-05", topic: "synonyms", difficulty: "medium", text: "Choose the word closest in meaning to “mitigate”.", explanation: "To mitigate is to make something less severe: to lessen it." }, "Lessen", ["Worsen", "Measure", "Explain"]),
  mc({ id: "v-syn-06", topic: "synonyms", difficulty: "medium", text: "Choose the word closest in meaning to “reluctant”.", explanation: "Reluctant means not willing to do something: unwilling." }, "Unwilling", ["Eager", "Ready", "Angry"]),
  mc({ id: "v-syn-07", topic: "synonyms", difficulty: "hard", text: "Choose the word closest in meaning to “ephemeral”.", explanation: "Ephemeral means lasting for a very short time." }, "Short-lived", ["Eternal", "Heavenly", "Transparent"]),
  mc({ id: "v-syn-08", topic: "synonyms", difficulty: "hard", text: "Choose the word closest in meaning to “pragmatic”.", explanation: "Pragmatic means dealing with things in a sensible, practical way." }, "Practical", ["Idealistic", "Dramatic", "Stubborn"]),
  mc({ id: "v-syn-09", topic: "synonyms", difficulty: "hard", text: "Choose the word closest in meaning to “ubiquitous”.", explanation: "Ubiquitous means present or found everywhere." }, "Found everywhere", ["Rare", "Unique", "Ancient"]),

  // ---------- antonyms ----------
  mc({ id: "v-ant-01", topic: "antonyms", difficulty: "easy", text: "Choose the word most nearly opposite in meaning to “expand”.", explanation: "To expand is to grow larger; to contract is to grow smaller." }, "Contract", ["Grow", "Extend", "Spread"]),
  mc({ id: "v-ant-02", topic: "antonyms", difficulty: "easy", text: "Choose the word most nearly opposite in meaning to “ancient”.", explanation: "Ancient means very old; modern means of the present time." }, "Modern", ["Old", "Antique", "Historic"]),
  mc({ id: "v-ant-03", topic: "antonyms", difficulty: "easy", text: "Choose the word most nearly opposite in meaning to “scarce”.", explanation: "Scarce means in short supply; abundant means plentiful." }, "Abundant", ["Rare", "Limited", "Few"]),
  mc({ id: "v-ant-04", topic: "antonyms", difficulty: "medium", text: "Choose the word most nearly opposite in meaning to “transparent”.", explanation: "Transparent means see-through; opaque means light cannot pass through it." }, "Opaque", ["Clear", "Shiny", "Thin"]),
  mc({ id: "v-ant-05", topic: "antonyms", difficulty: "medium", text: "Choose the word most nearly opposite in meaning to “optimistic”.", explanation: "Optimistic means expecting good outcomes; pessimistic means expecting bad ones." }, "Pessimistic", ["Hopeful", "Positive", "Cheerful"]),
  mc({ id: "v-ant-06", topic: "antonyms", difficulty: "medium", text: "Choose the word most nearly opposite in meaning to “generous”.", explanation: "Generous means giving freely; stingy means unwilling to give or spend." }, "Stingy", ["Kind", "Wealthy", "Giving"]),
  mc({ id: "v-ant-07", topic: "antonyms", difficulty: "hard", text: "Choose the word most nearly opposite in meaning to “verbose”.", explanation: "Verbose means using more words than needed; concise means using few words." }, "Concise", ["Wordy", "Loud", "Vague"]),
  mc({ id: "v-ant-08", topic: "antonyms", difficulty: "hard", text: "Choose the word most nearly opposite in meaning to “benevolent”.", explanation: "Benevolent means wishing others well; malevolent means wishing them harm." }, "Malevolent", ["Kindly", "Charitable", "Generous"]),
  mc({ id: "v-ant-09", topic: "antonyms", difficulty: "hard", text: "Choose the word most nearly opposite in meaning to “frugal”.", explanation: "Frugal means careful not to waste money; extravagant means spending too much." }, "Extravagant", ["Thrifty", "Careful", "Simple"]),

  // ---------- error spotting ----------
  fixed(
    { id: "v-err-01", topic: "error-spotting", difficulty: "easy", text: errText(["She don't like", "to travel", "by bus."]), explanation: "With a singular subject (she), the verb is “doesn't”: “She doesn't like to travel by bus.”" },
    ERR(["She don't like", "to travel", "by bus."]),
    0,
  ),
  fixed(
    { id: "v-err-02", topic: "error-spotting", difficulty: "easy", text: errText(["Each of the students", "have submitted", "the assignment."]), explanation: "“Each” is singular, so the verb is “has submitted”." },
    ERR(["Each of the students", "have submitted", "the assignment."]),
    1,
  ),
  fixed(
    { id: "v-err-03", topic: "error-spotting", difficulty: "easy", text: errText(["We discussed about", "the plan", "at length."]), explanation: "“Discuss” takes a direct object: “We discussed the plan at length.”" },
    ERR(["We discussed about", "the plan", "at length."]),
    0,
  ),
  fixed(
    { id: "v-err-04", topic: "error-spotting", difficulty: "easy", text: errText(["The meeting will start", "at 10 a.m.", "on Monday."]), explanation: "The sentence is correct as written." },
    ERR(["The meeting will start", "at 10 a.m.", "on Monday."]),
    3,
  ),
  fixed(
    { id: "v-err-05", topic: "error-spotting", difficulty: "medium", text: errText(["He is senior", "than me", "in the office."]), explanation: "“Senior” is followed by “to”, not “than”: “senior to me”." },
    ERR(["He is senior", "than me", "in the office."]),
    1,
  ),
  fixed(
    { id: "v-err-06", topic: "error-spotting", difficulty: "medium", text: errText(["I have been living", "in Pune", "since five years."]), explanation: "Use “for” with a length of time and “since” with a point in time: “for five years”." },
    ERR(["I have been living", "in Pune", "since five years."]),
    2,
  ),
  fixed(
    { id: "v-err-07", topic: "error-spotting", difficulty: "medium", text: errText(["She is one of the best", "singer", "in the city."]), explanation: "“One of the best” is followed by a plural noun: “one of the best singers”." },
    ERR(["She is one of the best", "singer", "in the city."]),
    1,
  ),
  fixed(
    {
      id: "v-err-08",
      topic: "error-spotting",
      difficulty: "hard",
      text: errText(["Neither the manager nor", "his assistants", "was present at the meeting."]),
      explanation: "With “neither … nor”, the verb agrees with the nearer subject. “Assistants” is plural, so it should be “were present”.",
    },
    ERR(["Neither the manager nor", "his assistants", "was present at the meeting."]),
    2,
  ),
  fixed(
    { id: "v-err-09", topic: "error-spotting", difficulty: "hard", text: errText(["No sooner did he reach", "the station", "when the train left."]), explanation: "“No sooner” is followed by “than”: “No sooner did he reach the station than the train left.”" },
    ERR(["No sooner did he reach", "the station", "when the train left."]),
    2,
  ),

  // ---------- sentence completion ----------
  mc({ id: "v-sc-01", topic: "sentence-completion", difficulty: "easy", text: "She was so tired that she ___ asleep as soon as she sat down.", explanation: "The sentence is in the past tense (was, sat), so the past of “fall”: fell." }, "fell", ["fall", "falls", "felled"]),
  mc({ id: "v-sc-02", topic: "sentence-completion", difficulty: "easy", text: "Please send me the report ___ Friday.", explanation: "“By Friday” means no later than Friday, which fits a deadline." }, "by", ["since", "from", "at"]),
  mc({ id: "v-sc-03", topic: "sentence-completion", difficulty: "easy", text: "If I ___ you, I would accept the offer.", explanation: "Imagined situations use “were” for all subjects: “If I were you”." }, "were", ["am", "will be", "have been"]),
  mc({ id: "v-sc-04", topic: "sentence-completion", difficulty: "medium", text: "Despite the heavy rain yesterday, the match ___ on time.", explanation: "“Yesterday” needs the simple past: started." }, "started", ["starts", "will start", "starting"]),
  mc({ id: "v-sc-05", topic: "sentence-completion", difficulty: "medium", text: "The new policy is meant to ___ waste, not increase it.", explanation: "The contrast with “increase” needs a word meaning make smaller: reduce." }, "reduce", ["produce", "induce", "deduce"]),
  mc({ id: "v-sc-06", topic: "sentence-completion", difficulty: "medium", text: "Her explanation was so ___ that everyone understood it at once.", explanation: "Being understood at once fits “lucid”, meaning clear." }, "lucid", ["vague", "obscure", "tedious"]),
  mc({ id: "v-sc-07", topic: "sentence-completion", difficulty: "medium", text: "The company ___ 200 people since it opened in 2019.", explanation: "“Since” with an action continuing to now takes the present perfect: has hired." }, "has hired", ["hired", "hires", "was hiring"]),
  mc({ id: "v-sc-08", topic: "sentence-completion", difficulty: "hard", text: "The scientist remained ___ about the results until the experiment had been repeated.", explanation: "Waiting for a repeat before believing the results means doubtful: sceptical." }, "sceptical", ["certain", "boastful", "careless"]),
  mc({ id: "v-sc-09", topic: "sentence-completion", difficulty: "hard", text: "Although he was ___ by nature, he spoke confidently at the interview.", explanation: "“Although” sets up a contrast with speaking confidently, so a word meaning quiet or shy: reserved." }, "reserved", ["talkative", "outgoing", "bold"]),

  // ---------- reading comprehension ----------
  mc(
    { id: "v-rc-01", topic: "reading-comprehension", difficulty: "easy", passage: PASSAGE_INTERNSHIP, text: "According to the passage, what is the more useful way to view an internship?", explanation: "The second sentence says to treat it as a trial run of a career." },
    "As a trial run of a career",
    ["As a line on a resume", "As a way to earn a certificate", "As a break from studies"],
  ),
  mc(
    { id: "v-rc-02", topic: "reading-comprehension", difficulty: "medium", passage: PASSAGE_INTERNSHIP, text: "Why does the author value an intern's observations more than the certificate?", explanation: "The last sentence: they help the student choose the next step with evidence rather than guesswork." },
    "They help the student choose the next step with evidence",
    ["Employers ask for them in interviews", "They last longer than a certificate", "They count towards a degree"],
  ),
  mc(
    { id: "v-rc-03", topic: "reading-comprehension", difficulty: "medium", passage: PASSAGE_INTERNSHIP, text: "As used in the passage, “draining” most nearly means:", explanation: "It is set against “energising”, so it means tiring." },
    "Tiring",
    ["Emptying", "Exciting", "Flowing"],
  ),
  mc(
    { id: "v-rc-04", topic: "reading-comprehension", difficulty: "easy", passage: PASSAGE_BICYCLES, text: "What did the planners expect the shared bicycles to replace?", explanation: "The first sentence: planners expected them to replace short car trips." },
    "Short car trips",
    ["Bus rides", "Walking", "Long train journeys"],
  ),
  mc(
    { id: "v-rc-05", topic: "reading-comprehension", difficulty: "medium", passage: PASSAGE_BICYCLES, text: "What did the planners do after seeing the data?", explanation: "They added protected lanes on the busiest routes." },
    "Added protected lanes on the busiest routes",
    ["Ended the scheme", "Raised the price of bus tickets", "Bought more bicycles"],
  ),
  mc(
    { id: "v-rc-06", topic: "reading-comprehension", difficulty: "hard", passage: PASSAGE_BICYCLES, text: "Why, according to the planners' reasoning, had drivers not switched to bicycles?", explanation: "They reasoned that drivers would switch only if cycling felt safe, which implies it did not yet feel safe." },
    "Cycling did not feel safe enough",
    ["Bicycles cost too much to hire", "There were too few bicycles", "Drivers did not know about the scheme"],
  ),
  mc(
    { id: "v-rc-07", topic: "reading-comprehension", difficulty: "hard", passage: PASSAGE_BICYCLES, text: "Which statement best expresses the main lesson of the passage?", explanation: "The last sentence states it: a new option changes behaviour only when it removes the obstacle to choosing it." },
    "A new option changes behaviour only if it removes what stopped people choosing it",
    ["Shared bicycle schemes usually fail", "Planners should rely on data less", "Buses and bicycles compete for the same riders"],
  ),
  mc(
    { id: "v-rc-08", topic: "reading-comprehension", difficulty: "easy", passage: PASSAGE_FEEDBACK, text: "According to the passage, when is feedback most useful?", explanation: "The first sentence: when it is specific and arrives soon after the work." },
    "When it is specific and comes soon after the work",
    ["When it is pleasant to hear", "When it is given in writing", "When it comes from a manager"],
  ),
  mc(
    { id: "v-rc-09", topic: "reading-comprehension", difficulty: "medium", passage: PASSAGE_FEEDBACK, text: "Why is “good job” described as less useful?", explanation: "It “gives the listener nothing to repeat”: it does not name what worked." },
    "It does not say what to repeat",
    ["It is too long", "It is unkind", "It comes too late"],
  ),
];
