/**
 * Questions every candidate meets: general and HR, behavioural, and internship / first job.
 * Original writing for FirstJobKit. Rows: [type, difficulty, question, checking, covers, mistake].
 */
import type { RawQuestion } from "./types";

export const GENERAL: RawQuestion[] = [
  [
    "fit", 1, "Tell me about yourself.",
    "Whether you can give a short, relevant summary and steer the conversation toward this job.",
    [
      "Present: what you study or do now, in one or two lines",
      "Past: one or two experiences that connect to this role",
      "Proof: a specific result or skill that matters for this job",
      "Next: why this role is the logical next step",
    ],
    "Reciting your whole resume (CV) in order, or talking for more than two minutes.",
  ],
  [
    "fit", 1, "Why do you want to work here?",
    "Whether you have looked into the organisation and have reasons beyond \"it's a good company\".",
    [
      "Something specific about their product, clients, mission or way of working",
      "How it connects to your own interests or experience",
      "What you would bring to them, not only what you would get",
    ],
    "Praise that could apply to any company, or reasons that are only about pay, perks or location.",
  ],
  [
    "fit", 1, "Why are you interested in this role?",
    "Whether you understand what the job involves day to day.",
    [
      "The parts of the work you would enjoy, named concretely",
      "Evidence you have done similar tasks in a course, project or job",
      "How the role fits the direction you want to grow in",
    ],
    "Describing the job title instead of the actual work.",
  ],
  [
    "fit", 2, "What are your greatest strengths?",
    "Self-awareness, and whether your strengths match what the job needs.",
    [
      "Two or three strengths that matter for this role",
      "A short example that proves each one",
      "How each strength would help this team",
    ],
    "Listing adjectives such as \"hard-working\" or \"passionate\" with no proof.",
  ],
  [
    "fit", 2, "What is a weakness you are working on?",
    "Honesty, and whether you take practical steps to improve.",
    [
      "A real weakness that is not central to this job",
      "How it has shown up, briefly",
      "What you are doing about it and the progress so far",
    ],
    "A disguised strength (\"I work too hard\") or a weakness at the core of the role.",
  ],
  [
    "fit", 1, "Where do you see yourself in five years?",
    "Whether your goals are realistic and fit what the organisation can offer.",
    [
      "The skills or responsibilities you want to build",
      "A direction rather than an exact job title",
      "How this role is a sensible first step on that path",
    ],
    "Saying you plan to leave for something unrelated, or naming a goal this employer cannot support.",
  ],
  [
    "fit", 2, "Why should we hire you?",
    "Whether you can connect your evidence to their needs, briefly and confidently.",
    [
      "Their two or three main needs, taken from the job post",
      "Your matching evidence for each need",
      "One extra thing you bring: a language, a tool, a perspective",
    ],
    "General claims (\"I'm a fast learner\") with nothing to back them up.",
  ],
  [
    "fit", 1, "What do you know about our company?",
    "How well you prepared.",
    [
      "What they do and who their customers or users are",
      "A recent development (a product, an expansion, a report) in your own words",
      "Why that development interests you",
    ],
    "Reading back the \"About us\" page, or getting basic facts wrong.",
  ],
  [
    "fit", 2, "What are your salary expectations?",
    "Whether your expectations fit their budget, and whether you researched the market.",
    [
      "A researched range for this role, level and location",
      "Openness to discuss the whole package, not only base pay",
      "Asking for their range if it is early in the process",
    ],
    "Naming a number with no research behind it, or refusing to engage at all.",
  ],
  [
    "fit", 1, "What are you looking for in your next role?",
    "Whether what you want matches what they can offer.",
    [
      "The kind of work and learning you want",
      "The team or environment where you do your best work",
      "How this role offers those things",
    ],
    "A list of demands (pay, remote work, perks) with no mention of the work itself.",
  ],
  [
    "fit", 2, "Why did you choose your degree or course?",
    "Your reasoning, and how your studies connect to this job.",
    [
      "The honest original reason, kept short",
      "What you found you enjoyed or were good at",
      "Skills from it that transfer to this role",
    ],
    "Apologising for a degree that does not match the job instead of explaining what transfers.",
  ],
  [
    "fit", 2, "Can you walk me through this gap or change on your resume (CV)?",
    "Whether you can explain it calmly and honestly.",
    [
      "A short, factual explanation",
      "What you did or learned during that time",
      "Why you are ready and focused now",
    ],
    "Over-explaining, sounding defensive, or sharing more personal detail than you want to.",
  ],
  [
    "fit", 1, "Do you prefer working alone or in a team?",
    "Flexibility and self-knowledge.",
    [
      "That you can do both, with a short example of each",
      "When you prefer each, and why",
      "How you keep others informed when you work alone",
    ],
    "Choosing an extreme, such as \"I really dislike group work\".",
  ],
  [
    "fit", 2, "What other roles or companies are you applying to?",
    "How focused your search is and how likely you are to accept an offer.",
    [
      "The type of roles you are applying for, in general terms",
      "A consistent theme that this role fits",
      "Clear interest in this role in particular",
    ],
    "Naming competitors in detail, or saying you will take whatever comes first.",
  ],
  [
    "fit", 1, "How would your classmates or colleagues describe you?",
    "Self-awareness and how you work with others.",
    [
      "Two or three traits people actually notice",
      "A short story that shows one of them",
      "How that trait helps at work",
    ],
    "Traits that sound rehearsed, with no example.",
  ],
  [
    "fit", 2, "What motivates you?",
    "Whether this job will keep you engaged.",
    [
      "A specific motivator: solving problems, helping people, building things",
      "A time it pushed you to do your best work",
      "How this role provides it",
    ],
    "Naming only outside rewards such as money or titles.",
  ],
  [
    "fit", 2, "Tell me about something you taught yourself.",
    "Curiosity, and how you learn without a teacher.",
    [
      "What you learned and why",
      "How you went about it: resources, practice, feedback",
      "What you can do now as a result",
    ],
    "Picking something with no visible effort or outcome.",
  ],
  [
    "fit", 1, "When could you start, and is there anything we should plan around?",
    "Practical fit: availability, notice, exams, visas or relocation.",
    [
      "A realistic start date",
      "Any notice period, exam dates or visa timelines",
      "Where you are flexible",
    ],
    "Guessing a date you cannot keep.",
  ],
  [
    "fit", 2, "Do you have any questions for us?",
    "Interest and preparation, and what you care about.",
    [
      "Two or three prepared questions about the work, the team and growth",
      "One question that builds on something said in this interview",
      "A question about next steps and timing",
    ],
    "Saying \"No, I think you covered everything.\"",
  ],
];

export const BEHAVIOURAL: RawQuestion[] = [
  [
    "behavioural", 1, "Tell me about a time you worked in a team to reach a goal.",
    "How you collaborate, and what you personally contributed.",
    [
      "The goal and your specific role in the team",
      "How you coordinated and communicated with others",
      "What you did yourself, not only what \"we\" did",
      "The result, and what you learned about teamwork",
    ],
    "Saying \"we\" throughout, so the interviewer cannot tell what you did.",
  ],
  [
    "behavioural", 2, "Describe a time you had a conflict with a teammate. How did you handle it?",
    "Maturity, empathy, and whether you resolve problems directly.",
    [
      "The disagreement, described fairly from both sides",
      "How you listened and found the real issue",
      "What you did to resolve it",
      "The outcome, and how you worked together afterwards",
    ],
    "Blaming the other person, or choosing a conflict that was never resolved.",
  ],
  [
    "behavioural", 2, "Tell me about a time you failed.",
    "Ownership, resilience and learning.",
    [
      "A real failure with real stakes",
      "Your part in it, owned plainly",
      "What you did next to recover",
      "What you do differently now",
    ],
    "Offering a fake failure, or blaming circumstances and other people.",
  ],
  [
    "behavioural", 2, "Tell me about a time you showed leadership.",
    "Whether you can influence people, with or without a title.",
    [
      "Why someone needed to step up",
      "How you got others on board",
      "The decisions you made",
      "The result for the group",
    ],
    "Assuming leadership needs a title and saying you have never led anything.",
  ],
  [
    "behavioural", 1, "Describe a time you took initiative without being asked.",
    "Ownership and good judgement about when to act.",
    [
      "The gap or problem you noticed",
      "Why you decided to act, and who you checked with",
      "What you did",
      "The difference it made",
    ],
    "A story where acting alone caused problems you do not acknowledge.",
  ],
  [
    "behavioural", 1, "Tell me about a time you had to meet a tight deadline.",
    "Planning, prioritising and staying calm under pressure.",
    [
      "The deadline and why it was tight",
      "How you planned and decided what mattered most",
      "Trade-offs you made, and who you told",
      "What you delivered",
    ],
    "A story about a crunch you caused yourself, told without any reflection.",
  ],
  [
    "behavioural", 2, "Describe a difficult problem you solved.",
    "How you structure your thinking.",
    [
      "The problem and why it was hard",
      "How you broke it into parts",
      "The options you considered and why you chose one",
      "The result, with a number if you have one",
    ],
    "Jumping to the solution without showing how you got there.",
  ],
  [
    "behavioural", 1, "Tell me about a time you received critical feedback.",
    "Whether you can be coached.",
    [
      "The feedback, stated honestly",
      "How you reacted at first and what you did with it",
      "The specific changes you made",
      "Evidence that the change worked",
    ],
    "Choosing trivial feedback, or sounding defensive while you tell the story.",
  ],
  [
    "behavioural", 2, "Tell me about a time you had to persuade someone.",
    "Influence through evidence and listening rather than pressure.",
    [
      "Who you needed to persuade, and of what",
      "How you found out what they were worried about",
      "The evidence or approach you used",
      "The outcome, including any compromise",
    ],
    "Describing persuasion as simply asking again and again.",
  ],
  [
    "behavioural", 2, "Describe a mistake you made in a job or project.",
    "Honesty and how you put things right.",
    [
      "The mistake and its impact",
      "How quickly you raised it",
      "How you fixed it",
      "What you changed so it does not happen again",
    ],
    "Telling a story about someone else's mistake, or hiding how it was discovered.",
  ],
  [
    "behavioural", 2, "Tell me about a time you had several priorities at once.",
    "Organisation and judgement about what matters most.",
    [
      "The competing demands",
      "How you decided the order",
      "How you communicated anything that would be late",
      "What got done and what you let go",
    ],
    "Claiming you did everything perfectly with no trade-off at all.",
  ],
  [
    "behavioural", 1, "Describe a time you went out of your way to help a customer, user or classmate.",
    "Care for other people's outcomes.",
    [
      "Who needed help and why it mattered to them",
      "What you did beyond the minimum",
      "How you balanced it with your other work",
      "The result for them",
    ],
    "Going \"above and beyond\" in a way that broke rules or wasn't needed.",
  ],
  [
    "behavioural", 1, "Tell me about a time you had to learn something quickly.",
    "How fast and how resourcefully you learn.",
    [
      "What you had to learn and the deadline",
      "How you learned it: sources, people, practice",
      "How you checked you had it right",
      "What you were able to do as a result",
    ],
    "Saying you are a fast learner without showing your method.",
  ],
  [
    "behavioural", 3, "Describe a time you disagreed with a decision made by someone more senior.",
    "Whether you speak up respectfully and support the final call.",
    [
      "The decision and your concern",
      "How and when you raised it",
      "The evidence you used",
      "What happened, and how you supported the final decision",
    ],
    "Working around the decision after it was made, or never raising the concern.",
  ],
  [
    "behavioural", 2, "Tell me about a time you worked with someone very different from you.",
    "Inclusion and how you adapt.",
    [
      "The difference: background, working style, time zone",
      "What you did to understand them",
      "How you changed the way you worked",
      "What you achieved together",
    ],
    "Describing the difference as a problem you had to put up with.",
  ],
  [
    "behavioural", 2, "Describe a time you used data to make a decision.",
    "Whether you base decisions on evidence.",
    [
      "The decision and why it mattered",
      "Where the data came from and how you checked it",
      "What it showed, and what it could not tell you",
      "The decision and the result",
    ],
    "Using data only to confirm what you had already decided.",
  ],
  [
    "behavioural", 1, "Tell me about a time something did not go to plan.",
    "Adaptability.",
    [
      "The plan and what changed",
      "How you reassessed the situation",
      "What you did instead",
      "The outcome and what you learned",
    ],
    "Spending most of the answer on what went wrong and very little on what you did.",
  ],
  [
    "behavioural", 1, "What achievement are you most proud of?",
    "What you value and the scale of what you can do.",
    [
      "What it was and why it was hard",
      "Your specific contribution",
      "The result",
      "Why it matters to you",
    ],
    "Choosing something with no link to useful skills, or not explaining your part.",
  ],
  [
    "behavioural", 3, "Describe a time you had to deliver bad news.",
    "Honest, timely, considerate communication.",
    [
      "The news and who needed to hear it",
      "How you prepared and chose the timing",
      "How you delivered it, with options or next steps",
      "How they took it and what happened next",
    ],
    "Delaying the news or softening it until the message was lost.",
  ],
  [
    "behavioural", 2, "Tell me about a time you improved a process.",
    "Whether you look for better ways of working.",
    [
      "What was slow, error-prone or frustrating",
      "How you worked out the cause",
      "The change you made and who you involved",
      "The measurable improvement",
    ],
    "Describing the change without any evidence that it helped.",
  ],
  [
    "behavioural", 3, "Describe a time you faced an ethical dilemma.",
    "Integrity and judgement.",
    [
      "The situation, with enough context",
      "The options and the pressure you felt",
      "What you did and who you consulted",
      "The outcome and what it says about your values",
    ],
    "Picking a story where the right choice was obvious and cost nothing.",
  ],
  [
    "behavioural", 3, "Tell me about a time you kept a group going when energy was low.",
    "Leadership and how you look after morale.",
    [
      "Why the group was losing energy",
      "What you noticed and how you found out more",
      "What you did: re-planning, recognition, removing blockers",
      "How the group finished",
    ],
    "Describing pep talks only, with no practical change.",
  ],
  [
    "behavioural", 3, "Describe a time you had to act without all the information you wanted.",
    "Judgement under uncertainty.",
    [
      "What was unknown and why you could not wait",
      "How you gathered what you could quickly",
      "The decision and the assumptions behind it",
      "How you checked and adjusted afterwards",
    ],
    "Either freezing until everything was certain, or acting without naming the risks.",
  ],
];

export const EARLY_CAREER: RawQuestion[] = [
  [
    "fit", 1, "Why do you want an internship with us in particular?",
    "Whether you chose them on purpose.",
    [
      "What you want to learn and why they are a good place to learn it",
      "Something specific about their work or team",
      "What you can contribute during the internship",
    ],
    "Saying you need an internship for your course, and stopping there.",
  ],
  [
    "fit", 1, "What have you learned in your studies that you could use here?",
    "Whether you can connect classroom learning to real work.",
    [
      "One or two specific modules, methods or tools",
      "A project where you applied them",
      "Where they would help in this role",
    ],
    "Listing course names without explaining what you can do.",
  ],
  [
    "behavioural", 1, "Tell me about a group project at university, college or school.",
    "Teamwork when you have no work history yet.",
    [
      "The project and the team",
      "Your role and what you delivered",
      "One challenge, such as uneven effort, and how you handled it",
      "The result: grade, feedback or outcome",
    ],
    "Complaining about teammates who did not pull their weight.",
  ],
  [
    "fit", 2, "You don't have much work experience. Why should we take a chance on you?",
    "Confidence and whether you can show potential.",
    [
      "Evidence from projects, part-time work, volunteering or societies",
      "How quickly you learn, with an example",
      "Your genuine interest in this work",
    ],
    "Apologising for being early in your career.",
  ],
  [
    "behavioural", 1, "How do you balance your studies with other commitments?",
    "Time management and reliability.",
    [
      "What you are balancing",
      "The system you use: calendar, lists, weekly planning",
      "A busy period you handled well",
    ],
    "Saying you never feel busy, or that one area always suffers.",
  ],
  [
    "situational", 2, "If you were given a task and did not understand the instructions, what would you do?",
    "Whether you ask good questions at the right time.",
    [
      "Re-read the brief and try to work out what is unclear",
      "Write down specific questions",
      "Ask early, ideally in one go, and confirm your understanding",
      "Check in after a first draft",
    ],
    "Guessing silently and handing in the wrong thing.",
  ],
  [
    "fit", 1, "What do you hope to learn during this internship?",
    "Whether your goals fit what the internship offers.",
    [
      "Two or three specific skills or kinds of experience",
      "How they connect to your future plans",
      "How you will make the most of the time",
    ],
    "Being vague (\"real-world experience\") or naming things the role cannot offer.",
  ],
  [
    "situational", 2, "How would you handle making a mistake in your first week?",
    "Honesty and composure while you are new.",
    [
      "Tell your manager quickly and plainly",
      "Explain what happened and its impact",
      "Suggest or help with a fix",
      "Note what you will do differently",
    ],
    "Trying to hide it or fix it quietly.",
  ],
  [
    "behavioural", 2, "Tell me about a part-time job or volunteer role. What did it teach you?",
    "Whether you can turn any experience into transferable skills.",
    [
      "The role and your responsibilities",
      "A moment that taught you something",
      "The skill you built: customer service, reliability, handling pressure",
      "How it applies to this job",
    ],
    "Dismissing the role as \"just a part-time job\".",
  ],
  [
    "fit", 2, "Would you be interested in a full-time role after the internship?",
    "Long-term interest, and whether investing in you is likely to pay off.",
    [
      "Honest interest, if it is true",
      "What would make it a good fit for you",
      "Your timeline, such as graduation date",
    ],
    "Over-committing to something you are unsure about, or sounding uninterested.",
  ],
  [
    "situational", 2, "You have finished your task and your manager is busy. What do you do?",
    "Initiative and judgement.",
    [
      "Check your work again and tidy it up",
      "Look for a related task you know is useful",
      "Offer to help a teammate",
      "Leave your manager a short note so they know you are free",
    ],
    "Waiting silently, or starting something big without checking.",
  ],
  [
    "fit", 1, "Which course or module did you enjoy most, and why?",
    "What genuinely interests you.",
    [
      "The course and what it covered",
      "What specifically you enjoyed",
      "What you did with it: a project, a grade, further reading",
    ],
    "Choosing the easiest course and saying so.",
  ],
  [
    "behavioural", 2, "Tell me about a time you asked for help.",
    "Whether you know when to ask, and how.",
    [
      "What you were stuck on and what you had already tried",
      "Who you asked and how you framed the question",
      "What you learned",
      "How you used it next time",
    ],
    "Saying you never need help.",
  ],
  [
    "situational", 3, "Two senior colleagues give you conflicting instructions. What do you do?",
    "Diplomacy and judgement.",
    [
      "Notice the conflict before acting on either instruction",
      "Ask each for the goal behind their instruction",
      "Bring them together, or ask your manager to decide",
      "Confirm the decision in writing",
    ],
    "Picking one quietly and leaving the other surprised.",
  ],
  [
    "fit", 2, "What do you expect from your first manager?",
    "Whether you will be easy to work with and realistic about support.",
    [
      "Clear goals and regular feedback",
      "Room to try things and make small mistakes",
      "What you will do in return: preparation, updates, follow-through",
    ],
    "A list of demands with nothing about your side of the relationship.",
  ],
];
