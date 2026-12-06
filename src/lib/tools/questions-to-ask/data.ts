/** Questions to ask the interviewer, grouped by round and by what they reveal. Original writing. */

export type Round = "recruiter" | "manager" | "team" | "final" | "internship";
export type Reveal = "team" | "growth" | "culture" | "expectations" | "conversion";

export const ROUNDS: { id: Round; name: string; line: string }[] = [
  { id: "recruiter", name: "Recruiter screen", line: "Process, timing and the basics of the role." },
  { id: "manager", name: "Hiring manager", line: "What success looks like and how they manage." },
  { id: "team", name: "Team or peers", line: "How the work really happens day to day." },
  { id: "final", name: "Final or executive", line: "Direction, priorities and what matters at the top." },
  { id: "internship", name: "Internship", line: "Learning, support and the path to a full-time role." },
];

export const REVEALS: { id: Reveal; name: string }[] = [
  { id: "expectations", name: "Expectations" },
  { id: "team", name: "Team" },
  { id: "growth", name: "Growth" },
  { id: "culture", name: "Culture" },
  { id: "conversion", name: "Path to full-time" },
];

export interface AskQuestion {
  id: string;
  text: string;
  rounds: Round[];
  reveals: Reveal;
  why: string;
}

export const ASK_QUESTIONS: AskQuestion[] = [
  // recruiter screen
  { id: "r1", text: "What are the next stages of the process, and roughly how long does it take?", rounds: ["recruiter"], reveals: "expectations", why: "Helps you plan, prepare for each stage and follow up at the right time." },
  { id: "r2", text: "Is this a new role, or is someone moving on from it?", rounds: ["recruiter", "manager"], reveals: "team", why: "A new role suggests the team is growing; a replacement lets you ask what the last person did well." },
  { id: "r3", text: "Which skills matter most for someone to do well in the first few months?", rounds: ["recruiter", "manager"], reveals: "expectations", why: "Tells you what to emphasise in later rounds." },
  { id: "r4", text: "How would you describe the team this role sits in?", rounds: ["recruiter"], reveals: "team", why: "Size, seniority and location of the team shape your day to day." },
  { id: "r5", text: "Is there anything in my background you would like me to explain further?", rounds: ["recruiter", "manager", "final"], reveals: "expectations", why: "Gives you a chance to clear up a doubt before they decide." },
  { id: "r6", text: "What do people who join this team often say surprised them?", rounds: ["recruiter", "team"], reveals: "culture", why: "An indirect way to hear about the reality of the job." },
  { id: "r7", text: "Is the role office-based, hybrid or remote, and how does that work in practice?", rounds: ["recruiter"], reveals: "expectations", why: "A practical question the recruiter can answer directly, framed around how work happens." },
  // hiring manager
  { id: "m1", text: "What would a great first 90 days look like in this role?", rounds: ["manager"], reveals: "expectations", why: "Shows you are thinking about delivering, and tells you how you will be judged early on." },
  { id: "m2", text: "What is the biggest challenge the team is working on right now?", rounds: ["manager", "final"], reveals: "team", why: "Reveals priorities and where you could help." },
  { id: "m3", text: "How do you like to give feedback, and how often do you meet one to one?", rounds: ["manager"], reveals: "growth", why: "Your manager's habits matter more than almost anything else in a first job." },
  { id: "m4", text: "What have people in this role gone on to do next?", rounds: ["manager", "recruiter"], reveals: "growth", why: "Shows whether the role leads somewhere." },
  { id: "m5", text: "How is performance measured in this role?", rounds: ["manager"], reveals: "expectations", why: "Clear measures make it easier to succeed and to ask for more later." },
  { id: "m6", text: "What does a typical week look like for someone in this role?", rounds: ["manager", "team", "internship"], reveals: "expectations", why: "Turns the job description into real tasks and meetings." },
  { id: "m7", text: "How does the team decide what to work on?", rounds: ["manager", "team"], reveals: "culture", why: "Shows how much say people have and how decisions get made." },
  { id: "m8", text: "What do you enjoy most about leading this team?", rounds: ["manager"], reveals: "culture", why: "A warm question that often shows what the manager values." },
  { id: "m9", text: "What training or learning support do new joiners get?", rounds: ["manager", "recruiter"], reveals: "growth", why: "Tells you how you will be brought up to speed." },
  { id: "m10", text: "Which other teams does this role work with most?", rounds: ["manager"], reveals: "team", why: "Shows who you will depend on and who depends on you." },
  // team or peers
  { id: "t1", text: "What does a good day at work look like for you here?", rounds: ["team"], reveals: "culture", why: "People answer this honestly, and the answer tells you what they enjoy." },
  { id: "t2", text: "When someone new gets stuck, how do they usually get help?", rounds: ["team", "internship"], reveals: "culture", why: "Shows how supportive the team is in practice." },
  { id: "t3", text: "Can you think of something the team changed because someone suggested it?", rounds: ["team"], reveals: "culture", why: "Tells you whether ideas from anyone are taken seriously." },
  { id: "t4", text: "Which tools and processes do you use every day?", rounds: ["team"], reveals: "expectations", why: "Helps you prepare and spot any gaps to close before you start." },
  { id: "t5", text: "How are mistakes handled on the team?", rounds: ["team", "manager"], reveals: "culture", why: "A safe place to learn matters a lot early in a career." },
  { id: "t6", text: "What do you wish you had known in your first month?", rounds: ["team", "internship"], reveals: "growth", why: "Gives you practical advice and shows you plan ahead." },
  { id: "t7", text: "How does the team share work and stay in touch, especially across locations?", rounds: ["team"], reveals: "team", why: "Tells you how communication works day to day." },
  { id: "t8", text: "What has kept you at the company?", rounds: ["team", "final"], reveals: "culture", why: "A positive question that still reveals what is good and what isn't mentioned." },
  // final or executive
  { id: "f1", text: "Where do you see this team or the company in the next two or three years?", rounds: ["final"], reveals: "growth", why: "Shows the direction you would be joining." },
  { id: "f2", text: "What do the people who do best here have in common?", rounds: ["final", "manager"], reveals: "culture", why: "Tells you what is rewarded, in their own words." },
  { id: "f3", text: "How does this team's work connect to the company's main goals?", rounds: ["final"], reveals: "team", why: "Teams close to the core goals tend to get attention and resources." },
  { id: "f4", text: "What would you want someone in this role to have achieved after a year?", rounds: ["final", "manager"], reveals: "expectations", why: "Sets a clear target and shows ambition." },
  { id: "f5", text: "What are the biggest challenges for the business at the moment?", rounds: ["final"], reveals: "growth", why: "Shows interest in the bigger picture and tells you about stability." },
  { id: "f6", text: "Is there anything you would like me to clarify about my fit for the role?", rounds: ["final", "manager"], reveals: "expectations", why: "Lets you address a concern while you are still in the room, without sounding pushy." },
  { id: "f7", text: "What are the next steps, and when can I expect to hear back?", rounds: ["final", "recruiter", "manager"], reveals: "expectations", why: "A clear close, and you know when it is fair to follow up." },
  // internship
  { id: "i1", text: "What kinds of projects have past interns worked on?", rounds: ["internship"], reveals: "expectations", why: "Shows whether the work is real and what you could put on your resume (CV) afterwards." },
  { id: "i2", text: "Who would I work with day to day, and who would I go to with questions?", rounds: ["internship"], reveals: "team", why: "A named mentor or buddy makes a big difference to an internship." },
  { id: "i3", text: "How do interns get feedback during the internship?", rounds: ["internship"], reveals: "growth", why: "Regular feedback means you can improve before the end-of-internship decision." },
  { id: "i4", text: "Have interns joined full-time after previous internships?", rounds: ["internship"], reveals: "conversion", why: "Shows how real the path to a full-time role is. Ask about the pattern, not for a promise." },
  { id: "i5", text: "How does the process for a full-time offer work, and when does it happen?", rounds: ["internship"], reveals: "conversion", why: "Timing matters if you are also applying elsewhere." },
  { id: "i6", text: "What would make an intern's work stand out to you?", rounds: ["internship", "manager"], reveals: "conversion", why: "Tells you exactly what to aim for." },
  { id: "i7", text: "Do interns present their work at the end, and to whom?", rounds: ["internship"], reveals: "conversion", why: "A final presentation is often your best chance to be noticed." },
  { id: "i8", text: "Are there chances to meet people outside the immediate team?", rounds: ["internship"], reveals: "growth", why: "A wider network helps with future roles, inside or outside the company." },
  { id: "i9", text: "What skills do you hope interns leave with?", rounds: ["internship"], reveals: "growth", why: "Shows whether the internship is designed for learning." },
  { id: "i10", text: "How are graduate or full-time openings shared with interns?", rounds: ["internship"], reveals: "conversion", why: "Some teams hire interns directly; others expect you to apply like everyone else." },
];

export interface HoldTopic {
  topic: string;
  example: string;
  why: string;
  instead: string;
}

/** Topics best held until later rounds. Guidance, not rules: customs differ by country and company. */
export const HOLD_UNTIL_LATER: HoldTopic[] = [
  {
    topic: "Pay and benefits in the first interview",
    example: "\"How much does this pay, and when is the first raise?\"",
    why: "Early rounds are about fit for the work. Pay is usually discussed with the recruiter or at the offer stage. If a recruiter asks for your expectations, answering is fine, and in some places employers must share a range.",
    instead: "With a recruiter it is widely accepted to ask: \"Is there a salary range for this role?\" Save detailed questions for the offer.",
  },
  {
    topic: "Leave, holidays and time off",
    example: "\"How many days off do I get, and can I take a week in my first month?\"",
    why: "Asked first, it can sound as if time away matters more than the work. The offer letter or HR will give exact answers.",
    instead: "Ask once you have an offer, or read the benefits summary the employer sends.",
  },
  {
    topic: "Working from home as a demand",
    example: "\"How many days a week can I work from home?\"",
    why: "Framed as a demand, it can sound like a condition. Framed around the work, it is a normal question.",
    instead: "\"How does the team split time between the office and remote work?\"",
  },
  {
    topic: "Promotion timing",
    example: "\"How soon can I be promoted?\"",
    why: "It can sound as if you are already looking past the job you are interviewing for.",
    instead: "\"What have people in this role gone on to do?\" or \"How is growth discussed with your manager?\"",
  },
  {
    topic: "Anything on the company's website",
    example: "\"So what does the company do?\"",
    why: "It suggests you did not prepare.",
    instead: "Mention what you read and ask a follow-up: \"I saw you launched in two new cities. How has that changed the team's work?\"",
  },
  {
    topic: "Personal questions to the interviewer",
    example: "Questions about age, family, religion, health or politics",
    why: "These make people uncomfortable and are off-limits in many places, for both sides of the table.",
    instead: "Keep it to their work: \"What do you enjoy most about your role here?\"",
  },
];

export function askById(id: string): AskQuestion | undefined {
  return ASK_QUESTIONS.find((q) => q.id === id);
}
