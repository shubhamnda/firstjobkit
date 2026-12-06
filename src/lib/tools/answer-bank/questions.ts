/**
 * The questions application forms ask most, with what a good answer covers and a structure to
 * follow. Advice only: no invented statistics about what recruiters want.
 */
export type WordLimit = 50 | 100 | 150 | 250;
export const LIMITS: WordLimit[] = [50, 100, 150, 250];

export interface Question {
  id: string;
  question: string;
  /** other ways forms word it */
  alsoAsked: string[];
  covers: string[];
  structure: string[];
  defaultLimit: WordLimit;
  /** a short starter the user can adapt; uses [brackets] for their details */
  starter: string;
  note?: string;
}

export const QUESTIONS: Question[] = [
  {
    id: "about-you",
    question: "Tell us about yourself",
    alsoAsked: ["Introduce yourself", "Give us a short summary of your background"],
    covers: ["What you study or do now", "One or two experiences that match this job", "What you want to do next, and why this role fits"],
    structure: ["Present: who you are now", "Past: one or two relevant experiences, with a result", "Future: why this role is the next step"],
    defaultLimit: 100,
    starter:
      "I'm a [year] [subject] student at [school]. Over the last year I [relevant experience], which [result]. I want to [what you want to do next], and this role would let me [specific part of the job].",
  },
  {
    id: "why-company",
    question: "Why do you want to work at this company?",
    alsoAsked: ["Why us?", "What interests you about [company]?"],
    covers: ["Something specific to them: a product, project, value, report or way of working", "How it connects to your experience or goals", "No generic praise (“leading company”, “great culture”)"],
    structure: ["The specific thing you noticed", "Why it matters to you, with evidence", "What you would bring to it"],
    defaultLimit: 150,
    starter:
      "I first noticed [company] when [specific moment: used the product, read a report, met the team]. What stands out is [specific thing], because [link to your experience]. I'd like to bring my [skill] to [team or project].",
    note: "Write a fresh first sentence for each company. Keep the rest as a reusable base.",
  },
  {
    id: "why-role",
    question: "Why are you interested in this role?",
    alsoAsked: ["What attracts you to this position?", "Why this programme?"],
    covers: ["Two or three tasks from the job description that you want to do", "Proof you have done something like them", "Where it leads for you"],
    structure: ["The part of the role you want most", "When you did something similar and enjoyed it", "What you hope to learn or grow into"],
    defaultLimit: 150,
    starter:
      "The part of this role I'm most drawn to is [task from the job post]. I enjoyed something similar when I [experience], where [result]. I'd like to build on that by [what you want to learn].",
  },
  {
    id: "why-hire",
    question: "Why should we hire you?",
    alsoAsked: ["What makes you a good fit?", "What would you bring to the team?"],
    covers: ["Two or three things the job asks for, matched to evidence", "One thing that makes you different", "Confident, not boastful"],
    structure: ["Requirement one, with evidence", "Requirement two, with evidence", "The extra you bring"],
    defaultLimit: 150,
    starter:
      "You're looking for [requirement 1] and [requirement 2]. I [evidence for 1], and I [evidence for 2]. I'd also bring [something extra: a language, a domain, a tool].",
  },
  {
    id: "challenge",
    question: "Describe a challenge you faced and how you solved it",
    alsoAsked: ["Tell us about a problem you solved", "Describe a difficult situation"],
    covers: ["A real problem with stakes", "What you did, personally (“I”, not only “we”)", "The result, ideally with a number", "What you learned"],
    structure: ["Situation: the context in one sentence", "Task: what had to happen", "Action: the steps you took", "Result: what changed, and what you learned"],
    defaultLimit: 250,
    starter:
      "During [project or job], [the problem]. I needed to [goal]. I [action 1], then [action 2]. As a result, [outcome with a number]. I learned to [lesson].",
  },
  {
    id: "teamwork",
    question: "Tell us about a time you worked in a team",
    alsoAsked: ["Describe a successful group project", "How do you work with others?"],
    covers: ["The team and the goal", "Your specific role", "A moment of disagreement or difficulty, and how you handled it", "The team's result"],
    structure: ["Situation and team", "Your role", "What you did when something got hard", "The result"],
    defaultLimit: 150,
    starter:
      "In a team of [number] for [project], I was responsible for [your part]. When [problem or disagreement], I [what you did]. We [result], and I learned [lesson].",
  },
  {
    id: "leadership",
    question: "Describe a time you showed leadership or initiative",
    alsoAsked: ["When have you taken the lead?", "Tell us about something you started"],
    covers: ["Something you started or took charge of without being asked", "How you brought others along", "The result"],
    structure: ["What needed doing and why nobody was doing it", "What you did to start it", "How others joined", "The result"],
    defaultLimit: 150,
    starter: "I noticed [problem or gap] in [context]. I [what you started], and persuaded [who] to [help] by [how]. As a result, [outcome].",
  },
  {
    id: "failure",
    question: "Tell us about a time you failed or made a mistake",
    alsoAsked: ["Describe a setback", "What would you do differently?"],
    covers: ["A real, moderate mistake (not a disguised strength)", "That you owned it", "What you changed afterwards, with proof"],
    structure: ["What happened, briefly", "What you did to fix it", "What you do differently now, with an example"],
    defaultLimit: 150,
    starter: "In [context], I [mistake], which meant [consequence]. I [how you fixed it]. Since then I [new habit], and on [later example] it [result].",
  },
  {
    id: "strengths",
    question: "What are your strengths?",
    alsoAsked: ["What are you good at?", "What would your friends say you're good at?"],
    covers: ["Two strengths that the job needs", "Evidence for each", "Specific words, not “hard-working”"],
    structure: ["Strength one, with an example", "Strength two, with an example", "How they help in this role"],
    defaultLimit: 100,
    starter: "I'm good at [strength 1]: for example, I [evidence]. I'm also [strength 2], which showed when [evidence]. Both matter for [part of the role].",
  },
  {
    id: "weakness",
    question: "What is a weakness or area you want to improve?",
    alsoAsked: ["What are you working on?", "What would you like to develop?"],
    covers: ["A real but manageable weakness, not one central to the job", "What you are doing about it", "Progress so far"],
    structure: ["The weakness, plainly", "What you are doing about it", "Evidence it is improving"],
    defaultLimit: 100,
    starter: "I've found [weakness] hard, for example when [situation]. To work on it I [action], and recently [sign of progress].",
    note: "Avoid “I'm a perfectionist” or “I work too hard”. They read as a dodge.",
  },
  {
    id: "salary",
    question: "What are your salary (or stipend) expectations?",
    alsoAsked: ["Expected CTC", "Desired salary", "Expected stipend"],
    covers: ["A researched range, not a single number", "The basis: role, city, market data", "Openness to the full package"],
    structure: ["Thank them / note you've researched it", "Your range and what it is based on", "Openness to discuss the whole package"],
    defaultLimit: 50,
    starter:
      "Based on what I've seen for [role] roles in [city], I'm looking for [range, with currency and period]. I'm open to discussing the full package, including [benefits that matter to you].",
    note: "Some places restrict asking about pay history. Answer about expectations, not your previous pay. In India, forms often ask for CTC (total cost to company), which is more than in-hand pay.",
  },
  {
    id: "availability",
    question: "When can you start? (notice period or availability)",
    alsoAsked: ["Notice period", "Earliest start date", "Availability for the internship dates"],
    covers: ["A specific date or month", "Constraints: exams, graduation, notice period, visa timing", "Any flexibility"],
    structure: ["The earliest date", "What it depends on", "Flexibility"],
    defaultLimit: 50,
    starter: "I can start on [date], after [graduation, exams or notice period]. I'm flexible by [amount] if the team needs it.",
  },
  {
    id: "relocation",
    question: "Are you willing to relocate?",
    alsoAsked: ["Are you open to working from [city]?", "Location preference"],
    covers: ["A clear yes, no, or yes with conditions", "Any timing or support you would need", "Honesty: don't say yes if it is a no"],
    structure: ["Your answer", "Conditions or timing", "Preferred locations, if asked"],
    defaultLimit: 50,
    starter: "Yes, I'm happy to relocate to [city] for this role. I could move by [date]. [Optional: I'd be grateful for any relocation support the company offers.]",
  },
  {
    id: "sponsorship",
    question: "Do you need visa sponsorship?",
    alsoAsked: ["Are you authorised to work in [country]?", "Work authorisation status", "Right to work"],
    covers: ["A truthful, exact answer", "Your current status and its end date", "What you would need, and when"],
    structure: ["Yes or no", "Your current status and dates", "What sponsorship you would need, if any"],
    defaultLimit: 50,
    starter: "I'm currently on [visa or status], which allows me to work [conditions] until [date]. I [will / will not] need sponsorship [from when] to continue in this role.",
    note: "Answer exactly. Rules differ by country (for example post-study work routes, OPT or graduate visas). Check your own status on the official government site.",
  },
  {
    id: "gap",
    question: "Can you explain a gap in your education or work?",
    alsoAsked: ["Account for any gaps in your CV", "What did you do between [dates]?"],
    covers: ["A short, honest reason (health, family, caring, study, travel, job search)", "What you did or learned in that time, if relevant", "That you are ready now"],
    structure: ["The reason, in one line", "Anything useful you did", "Why you are ready now"],
    defaultLimit: 50,
    starter: "Between [dates] I [reason]. During that time I also [course, project, volunteering], and I'm now ready to [start full-time].",
    note: "You do not have to share medical or private details. “For personal reasons, now resolved” is enough.",
  },
  {
    id: "goals",
    question: "Where do you see yourself in five years?",
    alsoAsked: ["What are your career goals?", "What do you want to achieve?"],
    covers: ["A direction, not a job title at another company", "Skills you want to build", "How this role starts that path"],
    structure: ["The direction", "The skills on the way", "How this role is the first step"],
    defaultLimit: 100,
    starter: "In five years I'd like to be [direction, e.g. leading small projects in data engineering]. To get there I want to build [skills]. This role is a strong start because [reason].",
  },
  {
    id: "anything-else",
    question: "Is there anything else you'd like us to know?",
    alsoAsked: ["Additional information", "Cover note"],
    covers: ["Something useful that the form had no room for", "A link to a portfolio or project", "Context that helps them read your application"],
    structure: ["One fact or link that adds something", "Why it is relevant"],
    defaultLimit: 100,
    starter: "You can see [project or portfolio] at [link]. It shows [what it shows that is relevant to the role].",
    note: "Leaving this blank is fine. Never repeat the cover letter here.",
  },
];
