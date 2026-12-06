/**
 * Role-specific questions, one list per job family. Original writing for FirstJobKit.
 * Rows: [type, difficulty, question, checking, covers, mistake].
 */
import type { RawQuestion } from "./types";

export const SOFTWARE: RawQuestion[] = [
  [
    "role", 1, "Walk me through a project you built. What would you change now?",
    "How deeply you understand your own work, and whether you can reflect on it.",
    [
      "What it does and who it is for",
      "Your role and the main technical decisions",
      "One hard problem and how you solved it",
      "What you would improve now, and why",
    ],
    "Listing technologies without explaining why you chose them.",
  ],
  [
    "role", 1, "How do you approach a bug you have never seen before?",
    "A calm, systematic debugging method.",
    [
      "Reproduce it reliably first",
      "Narrow it down with logs, a debugger or by bisecting recent changes",
      "Test one hypothesis at a time",
      "Fix it, add a test, and note the cause",
    ],
    "Changing things at random until the bug disappears.",
  ],
  [
    "role", 2, "What happens when you type a web address into a browser and press Enter?",
    "Breadth of systems knowledge, and how you structure a long explanation.",
    [
      "The DNS lookup that finds the server's address",
      "Opening a connection (TCP, plus TLS for HTTPS)",
      "The HTTP request and the server's response",
      "The browser parsing HTML, loading assets and rendering the page",
    ],
    "Going very deep on one step and never finishing the journey.",
  ],
  [
    "role", 2, "Explain time complexity (Big O) as if to a classmate. Why does it matter?",
    "Whether you understand it well enough to explain it simply.",
    [
      "How running time or memory grows as the input grows",
      "A simple example: one loop over a list is O(n), a loop inside a loop is O(n²)",
      "Why it matters once data gets large",
      "That constant factors and real-world data still matter",
    ],
    "Reciting a definition with no example.",
  ],
  [
    "role", 2, "When would you use a hash map instead of a list?",
    "Practical judgement about data structures.",
    [
      "Fast lookup by key, constant time on average",
      "The trade-offs: extra memory, no guaranteed order, hashing cost",
      "An example from your own code",
      "When a list or a sorted structure is the better choice",
    ],
    "Saying hash maps are always faster without naming any trade-off.",
  ],
  [
    "case", 3, "Design a URL shortener. Where would you start?",
    "How you scope and structure an open design problem.",
    [
      "Clarify requirements and scale: reads versus writes, custom links, expiry",
      "The core API and data model",
      "How to generate short codes and avoid collisions",
      "Scaling: caching, database choice, rate limiting, analytics",
    ],
    "Drawing a complex architecture before asking a single question.",
  ],
  [
    "role", 2, "How do you make sure your code works?",
    "Your habits around testing and quality.",
    [
      "Unit tests for logic and integration tests for the joins between parts",
      "Testing edge cases and failure paths, not only the happy path",
      "Readable code and code review",
      "Logs or monitoring after release",
    ],
    "Answering only \"I test it manually\".",
  ],
  [
    "behavioural", 2, "Tell me about a time you disagreed with feedback in a code review.",
    "Whether you can discuss technical disagreement without ego.",
    [
      "The feedback and your reasoning",
      "How you discussed it: evidence, examples, asking questions",
      "How it was resolved",
      "What you learned, whichever way it went",
    ],
    "Treating the reviewer as an obstacle rather than a colleague.",
  ],
  [
    "role", 1, "How do you use Git day to day?",
    "Whether you can work safely in a shared codebase.",
    [
      "Branches for each feature or fix",
      "Small commits with clear messages",
      "Pull requests and review",
      "Resolving merge conflicts carefully",
    ],
    "Only ever committing straight to the main branch.",
  ],
  [
    "case", 2, "How would you design the database for a simple library app?",
    "Data modelling basics.",
    [
      "The main entities: books, copies, members, loans",
      "Keys and relationships, for example a loan links a member to a copy",
      "Indexes for the common queries",
      "Constraints that protect data quality",
    ],
    "Putting everything in one table with repeated data.",
  ],
  [
    "role", 3, "How would you choose between a relational (SQL) and a NoSQL database?",
    "Whether you choose tools by the problem rather than by fashion.",
    [
      "Relational: structured data, joins and transactions",
      "Document or key-value stores: flexible shapes and simple access patterns at scale",
      "The questions you will ask of the data and the consistency you need",
      "What the team already knows",
    ],
    "Saying one type is always better.",
  ],
  [
    "situational", 2, "You need to add a feature to code with no tests that someone else wrote. What do you do?",
    "Care and risk management in real codebases.",
    [
      "Read and run it first, and ask the original author if you can",
      "Add tests around the current behaviour before changing it",
      "Make small changes that are easy to review",
      "Write down what you learned for the next person",
    ],
    "Rewriting everything because it is not how you would have done it.",
  ],
  [
    "role", 1, "Which programming language do you know best? What are its trade-offs?",
    "Depth, and whether you can be balanced about tools.",
    [
      "Where it works well",
      "Its weak spots",
      "A project where you used it",
      "What you would choose instead for a different problem",
    ],
    "Fan-like praise with no trade-offs.",
  ],
];

export const DATA: RawQuestion[] = [
  [
    "role", 1, "Walk me through an analysis you did, from question to recommendation.",
    "Your end-to-end process and whether it led to a decision.",
    [
      "The question and who needed the answer",
      "The data, and how you cleaned and checked it",
      "The method and the key finding",
      "Your recommendation and what happened next",
    ],
    "Describing the tools in detail but never stating the finding.",
  ],
  [
    "role", 2, "How do you handle missing or messy data?",
    "Judgement about data quality.",
    [
      "Find out why it is missing: at random or for a reason",
      "Options: remove, fill in, flag, or go back to the source",
      "Check how your choice changes the results",
      "Write down your assumptions",
    ],
    "Silently dropping rows without checking whether that biases the result.",
  ],
  [
    "role", 2, "Explain the difference between correlation and causation, with an example.",
    "Statistical thinking in plain words.",
    [
      "Correlation: two things move together",
      "Causation: one actually changes the other",
      "A hidden third factor that explains a correlation",
      "How you would test for causation, for example with an experiment",
    ],
    "Giving the definitions with no example.",
  ],
  [
    "role", 1, "What is the difference between an inner join and a left join?",
    "Basic SQL.",
    [
      "An inner join keeps only rows that match in both tables",
      "A left join keeps every row from the left table, with blanks where nothing matches",
      "A quick example, such as customers and orders",
      "Watching for duplicated rows from one-to-many joins",
    ],
    "Mixing them up, or not knowing how unmatched rows behave.",
  ],
  [
    "case", 2, "Weekly active users dropped 10%. How would you investigate?",
    "Structured problem-solving with data.",
    [
      "Check the data first: tracking changes, outages, changed definitions",
      "Segment: platform, region, new versus returning users, feature",
      "Line it up with timing: releases, seasons, campaigns",
      "Form hypotheses and say what data would confirm each",
    ],
    "Jumping to one cause without checking the data pipeline.",
  ],
  [
    "role", 2, "How would you explain a statistical result to someone with no technical background?",
    "Communication.",
    [
      "Lead with what it means for their decision",
      "Use plain words and one clear chart",
      "Say how confident you are, without jargon",
      "Name what the result does not tell you",
    ],
    "Leading with method and terminology.",
  ],
  [
    "role", 3, "How would you design an A/B test for a new sign-up page?",
    "Experiment design.",
    [
      "A clear hypothesis and one primary metric",
      "Random assignment, with sample size and run length decided before you start",
      "Guardrail metrics that must not get worse",
      "How you will read the result, including \"no difference\"",
    ],
    "Stopping the test the moment the result looks significant.",
  ],
  [
    "role", 1, "Which chart would you use to show change over time, and which to compare categories?",
    "Basic data visualisation judgement.",
    [
      "A line chart for change over time",
      "A bar chart for comparing categories, sorted",
      "When a table is clearer than any chart",
      "Labelling axes and units honestly",
    ],
    "Defaulting to pie charts or 3D effects.",
  ],
  [
    "role", 3, "What is a p-value, in plain words?",
    "Whether you understand inference rather than memorised definitions.",
    [
      "If there were no real effect, how surprising data like yours would be",
      "A small p-value means the data does not fit \"no effect\" well",
      "It is not the probability that your hypothesis is true",
      "Effect size and context still matter",
    ],
    "Saying a p-value is \"the chance the result is due to luck\".",
  ],
  [
    "role", 1, "How do you check your numbers are right before you share them?",
    "Care and reliability.",
    [
      "Compare totals with a trusted source",
      "Spot-check individual rows",
      "Ask whether the result makes sense",
      "Have someone review the logic of anything important",
    ],
    "Saying you trust the query because it ran without errors.",
  ],
  [
    "case", 3, "Estimate how many cups of coffee are sold in your city each day.",
    "Structured estimation under uncertainty.",
    [
      "A structure: people × share who drink coffee × cups each",
      "Round, sensible assumptions, said out loud",
      "Clean arithmetic",
      "A sanity check from another angle, such as number of cafés × cups per café",
    ],
    "Freezing because you don't know the real number.",
  ],
  [
    "role", 1, "Which tools do you use for analysis, and when do you choose each?",
    "Practical familiarity and judgement.",
    [
      "Spreadsheets for quick, small and shareable work",
      "SQL for pulling and joining data from databases",
      "Python or R for repeatable analysis and statistics",
      "A dashboard tool for numbers people check regularly",
    ],
    "Naming tools without saying what you have done with them.",
  ],
];

export const PRODUCT: RawQuestion[] = [
  [
    "case", 1, "What is a product you love, and how would you improve it?",
    "Product sense: users, problems and trade-offs.",
    [
      "Who it is for and the problem it solves",
      "Why it works well today",
      "One improvement tied to a real user problem",
      "How you would measure whether it worked",
    ],
    "Suggesting features you would personally like without saying who benefits.",
  ],
  [
    "case", 2, "How would you prioritise a long list of feature requests?",
    "Prioritisation and saying no.",
    [
      "Tie each request back to goals and user problems",
      "Estimate impact, confidence and effort",
      "Check with users and engineers",
      "Explain clearly what is not happening, and why",
    ],
    "Ranking by who shouted loudest.",
  ],
  [
    "case", 2, "How would you measure the success of a new feature?",
    "Whether you can define success before you build.",
    [
      "The goal of the feature in one sentence",
      "One primary metric linked to that goal",
      "Supporting metrics and guardrails",
      "A time frame and a baseline to compare against",
    ],
    "Listing many metrics with no single definition of success.",
  ],
  [
    "case", 3, "Design a product that helps older people stay in touch with family.",
    "User empathy and structured product thinking.",
    [
      "Clarify the user and their constraints: eyesight, confidence with technology",
      "Pick one key problem to solve first",
      "Propose a simple solution and explain why",
      "Success metrics and risks",
    ],
    "Designing for everyone at once, with a long feature list.",
  ],
  [
    "behavioural", 2, "Tell me about a time you had to say no to someone who wanted something built.",
    "Stakeholder management.",
    [
      "What they asked for and why",
      "Why you said no, or not yet",
      "How you explained it and what you offered instead",
      "How the relationship held up",
    ],
    "Saying no without any reasoning, or never saying no at all.",
  ],
  [
    "role", 2, "How do you work with engineers and designers?",
    "Collaboration and respect for other crafts.",
    [
      "Involve them early in the problem, not only the solution",
      "Share context: users, goals, constraints",
      "Make decisions and trade-offs together, then write them down",
      "Protect their time from churn",
    ],
    "Treating the team as people who take orders.",
  ],
  [
    "case", 2, "Use of a key feature dropped after a redesign. What do you do?",
    "Diagnosis under pressure.",
    [
      "Confirm the drop is real and not a tracking change",
      "Find who is affected and where they drop off",
      "Watch sessions and talk to users",
      "Decide: fix, roll back, or test changes",
    ],
    "Rolling back immediately without understanding why.",
  ],
  [
    "role", 1, "In your own words, what does a product manager do?",
    "Whether you understand the role you are applying for.",
    [
      "Decides what to build and why, based on user and business needs",
      "Aligns engineering, design and other teams",
      "Defines success and learns from results",
      "Communicates clearly in all directions",
    ],
    "Describing the role as \"the CEO of the product\".",
  ],
  [
    "role", 2, "How would you run a user interview?",
    "Research basics.",
    [
      "A clear goal for what you want to learn",
      "Open questions about what people actually did, not what they might do",
      "Listening more than talking, and asking for specifics",
      "Pulling out patterns across several interviews",
    ],
    "Asking leading questions such as \"Would you use this?\"",
  ],
  [
    "case", 3, "How would you decide whether to build, buy or partner for a new capability?",
    "Strategic trade-offs.",
    [
      "How central the capability is to the product",
      "Cost, time to market and maintenance",
      "Quality and control over the experience",
      "Risk: lock-in, data, partner reliability",
    ],
    "Always choosing to build because it feels more impressive.",
  ],
  [
    "case", 3, "What would you consider before launching the product in a new country?",
    "Breadth of thinking.",
    [
      "Whether the user problem is the same there",
      "Local competition, pricing and payment methods",
      "Language, regulation and data rules",
      "How you would test demand before a full launch",
    ],
    "Treating it as only a translation job.",
  ],
];

export const DESIGN: RawQuestion[] = [
  [
    "role", 1, "Walk me through a project in your portfolio.",
    "Your process and reasoning, not only the final screens.",
    [
      "The problem and who it was for",
      "Your process and your exact role",
      "Key decisions and the evidence behind them",
      "The outcome and what you would change",
    ],
    "Showing polished screens with no reasoning.",
  ],
  [
    "role", 2, "How do you take feedback on a design you care about?",
    "Openness and how you separate yourself from the work.",
    [
      "Ask what problem the feedback is pointing at",
      "Separate preference from evidence",
      "Explain your reasoning without defending every pixel",
      "Test when opinions disagree",
    ],
    "Treating feedback as an attack, or changing everything to please the last person.",
  ],
  [
    "role", 2, "How do you make your designs accessible?",
    "Whether accessibility is part of your process from the start.",
    [
      "Colour contrast, and never relying on colour alone",
      "Keyboard and screen reader support: labels, focus order, headings",
      "Readable text sizes and large enough touch targets",
      "Testing with real users, including disabled people",
    ],
    "Treating accessibility as a checklist for the end of the project.",
  ],
  [
    "case", 2, "How would you improve the checkout of an online shop?",
    "Applied UX thinking.",
    [
      "Find where people drop off and why",
      "Remove steps and unnecessary fields",
      "Make costs and delivery clear early",
      "Test the changes and measure completion",
    ],
    "Redesigning the visuals without looking at the data.",
  ],
  [
    "role", 2, "How do you decide what to test with users, and how?",
    "Research judgement.",
    [
      "Test the riskiest assumptions first",
      "Choose a method that fits: interviews, usability tests, surveys",
      "A handful of participants is often enough to find major problems",
      "Turn findings into clear decisions",
    ],
    "Testing everything, or nothing.",
  ],
  [
    "behavioural", 2, "Tell me about a time a developer said your design could not be built.",
    "Collaboration and compromise.",
    [
      "What the constraint was",
      "How you understood it rather than arguing",
      "The alternative you found together",
      "How the final version served the user",
    ],
    "Insisting on the original design regardless of the cost.",
  ],
  [
    "role", 1, "Name a well-designed product you use. Why does it work?",
    "Design taste with reasons.",
    [
      "Who it serves and what it helps them do",
      "Specific design choices that help",
      "One thing that could be better",
    ],
    "Talking only about how it looks.",
  ],
  [
    "role", 3, "How do you balance user needs with business goals?",
    "Maturity about real-world trade-offs.",
    [
      "Look for solutions that serve both",
      "Make the trade-off visible, with evidence",
      "Push back on patterns that trick or trap users",
      "Agree how success will be measured",
    ],
    "Treating the business as the enemy, or ignoring users.",
  ],
  [
    "role", 2, "How do you work within an existing design system?",
    "Consistency and teamwork.",
    [
      "Use existing components first",
      "Propose changes when a real need appears",
      "Document new patterns",
      "Work with the developers who maintain it",
    ],
    "Creating one-off components for every screen.",
  ],
  [
    "case", 3, "Design an app that helps students find study partners.",
    "End-to-end design thinking.",
    [
      "Clarify the users, the context and the goal",
      "Map the key journey",
      "Sketch the core screens and explain your choices",
      "Safety, privacy and how you would measure success",
    ],
    "Jumping straight to screens without understanding the problem.",
  ],
  [
    "role", 2, "How do you know if a design worked after launch?",
    "Whether you follow through after delivery.",
    [
      "Success measures agreed before launch",
      "Behaviour data alongside user feedback",
      "Follow-up research",
      "Iterating based on what you find",
    ],
    "Considering the work done once it ships.",
  ],
];

export const MARKETING: RawQuestion[] = [
  [
    "role", 1, "Tell me about a campaign or brand you admire. Why does it work?",
    "Marketing judgement and curiosity.",
    [
      "The audience it was aimed at",
      "The message and the channel",
      "Why it worked, with any evidence you know of",
      "What you would borrow from it",
    ],
    "Choosing something famous but saying nothing beyond \"it's creative\".",
  ],
  [
    "case", 2, "How would you market our product to students?",
    "Audience thinking and practical channel choice.",
    [
      "What students need from the product and what stops them",
      "Where they actually spend time",
      "A clear message and an offer",
      "How you would measure and adjust",
    ],
    "Listing every social platform without a reason.",
  ],
  [
    "role", 2, "Which metrics would you track for a social media campaign?",
    "Linking metrics to goals.",
    [
      "The goal first: awareness, traffic or sign-ups",
      "Reach and engagement for awareness; clicks and conversions for action",
      "Cost per result for paid campaigns",
      "How you would report results and act on them",
    ],
    "Tracking only likes and followers.",
  ],
  [
    "role", 2, "How would you define the target audience for a new product?",
    "Research and segmentation.",
    [
      "Who has the problem most strongly",
      "Their needs, habits and where to reach them",
      "Evidence from interviews, data or competitors",
      "A focused first segment",
    ],
    "Saying the audience is \"everyone\".",
  ],
  [
    "case", 2, "You have a small budget for a product launch. How do you spend it?",
    "Prioritisation and creativity with constraints.",
    [
      "One clear goal",
      "The cheapest channels that reach the right people",
      "Small tests before spending more",
      "Reusing content across channels",
    ],
    "Spreading the budget thinly across everything.",
  ],
  [
    "role", 2, "How would you test which of two email subject lines works better?",
    "Testing basics.",
    [
      "Send each to a random half of a test group",
      "Pick one metric, such as opens or clicks",
      "Use a big enough group before deciding",
      "Send the winner to everyone else",
    ],
    "Choosing on gut feeling.",
  ],
  [
    "role", 1, "Which marketing channels do you know best, and when would you use each?",
    "Practical knowledge.",
    [
      "Two or three channels you have actually used",
      "What each is good for",
      "A result you achieved with one of them",
    ],
    "Claiming to be an expert in every channel.",
  ],
  [
    "role", 2, "What makes content work for both search engines and people?",
    "Search basics and content quality.",
    [
      "Answering the question people actually search for",
      "A clear structure: headings, short paragraphs",
      "Original, accurate and up-to-date information",
      "A fast page that works on phones",
    ],
    "Stuffing in keywords.",
  ],
  [
    "behavioural", 2, "Tell me about a time data changed a creative decision.",
    "Balancing creativity with evidence.",
    [
      "The original idea",
      "What the data showed",
      "How you changed course",
      "The result",
    ],
    "A story where data and creativity were treated as opponents.",
  ],
  [
    "case", 3, "Our sign-ups grew but sales did not. What could be happening?",
    "Funnel thinking.",
    [
      "Check the quality of sign-ups by source",
      "Find where people drop off after signing up",
      "Ask whether the messaging matches the product",
      "Run tests to confirm the cause",
    ],
    "Blaming the sales team straight away.",
  ],
  [
    "role", 2, "How do you keep a brand voice consistent across channels?",
    "Attention to detail and working with others.",
    [
      "A short guide: tone, words to use and avoid, examples",
      "Adapting format to each channel without changing the voice",
      "Reviewing drafts",
      "Updating the guide as you learn",
    ],
    "Making every channel sound the same regardless of context.",
  ],
];

export const SALES: RawQuestion[] = [
  [
    "case", 1, "Sell me this pen.",
    "Whether you ask questions before you pitch.",
    [
      "Ask how they use pens and what matters to them",
      "Link one feature to the need they mentioned",
      "Handle an objection calmly",
      "Ask for the sale or a clear next step",
    ],
    "Listing features without asking a single question.",
  ],
  [
    "role", 2, "How do you handle rejection?",
    "Resilience.",
    [
      "Treat it as information, not as personal",
      "Look for what you can learn from each \"no\"",
      "Routines that keep your activity steady",
      "An example of bouncing back",
    ],
    "Saying rejection never bothers you.",
  ],
  [
    "role", 2, "How would you prepare for a first call with a prospect?",
    "Preparation and discovery.",
    [
      "Research the company, the person and their likely problems",
      "Prepare questions, not just a pitch",
      "Set a goal for the call",
      "Plan the next step you will propose",
    ],
    "Planning to wing it.",
  ],
  [
    "role", 2, "How would you handle the objection \"It's too expensive\"?",
    "Objection handling.",
    [
      "Acknowledge it and ask what they are comparing it with",
      "Bring the conversation back to value and their costs today",
      "Offer options if they fit, such as a smaller package",
      "Know when to walk away",
    ],
    "Offering a discount immediately.",
  ],
  [
    "behavioural", 2, "Tell me about a time you persuaded someone to change their mind.",
    "Influence.",
    [
      "Their starting position",
      "How you understood their reasons",
      "The evidence or approach you used",
      "The result",
    ],
    "A story about pressure rather than persuasion.",
  ],
  [
    "fit", 1, "Why do you want to work in sales?",
    "Motivation that will last.",
    [
      "What you enjoy: people, targets, solving problems",
      "Evidence that you have done similar things",
      "An understanding of what the day-to-day involves",
    ],
    "Mentioning only commission.",
  ],
  [
    "role", 2, "How do you organise your week to hit a target?",
    "Discipline and planning.",
    [
      "Work backwards from the target to weekly activity",
      "Block time for prospecting",
      "Track a few numbers that predict results",
      "Review and adjust each week",
    ],
    "Having no system at all.",
  ],
  [
    "situational", 3, "A customer you sold to is unhappy soon after buying. What do you do?",
    "Integrity and relationships after the sale.",
    [
      "Contact them quickly and listen",
      "Find the real problem",
      "Involve the right people to fix it",
      "Follow up until it is resolved",
    ],
    "Passing it to support and moving on.",
  ],
  [
    "role", 2, "What questions would you ask to find out if a prospect is a good fit?",
    "Qualification.",
    [
      "The problem and how much it costs them today",
      "Who makes the decision and how",
      "Budget and timing",
      "What they have tried before",
    ],
    "Treating every lead as a good fit.",
  ],
  [
    "role", 3, "How would you build a pipeline in a new territory with no existing customers?",
    "Strategic prospecting.",
    [
      "Define the ideal customer",
      "Build a target list from research",
      "Use several channels: email, calls, events, referrals",
      "Track what works and double down",
    ],
    "Planning to cold-call randomly.",
  ],
];

export const FINANCE: RawQuestion[] = [
  [
    "role", 1, "Walk me through the three financial statements.",
    "Core accounting knowledge.",
    [
      "Income statement: revenue, costs and profit over a period",
      "Balance sheet: assets, liabilities and equity at a point in time",
      "Cash flow statement: cash from operations, investing and financing",
      "How they link: profit flows into equity and into the cash flow statement",
    ],
    "Describing each statement but not how they connect.",
  ],
  [
    "role", 3, "If depreciation goes up by 10, how does that affect the three statements?",
    "Whether you understand how the statements link, including tax.",
    [
      "Operating profit falls by 10; profit after tax falls by 10 × (1 − tax rate)",
      "Cash flow: depreciation is added back, so cash rises by the tax saving",
      "Balance sheet: fixed assets down 10, cash up by the tax saving, equity down by the after-tax amount",
      "Both sides of the balance sheet still balance",
    ],
    "Forgetting the effect of tax.",
  ],
  [
    "role", 2, "What is working capital, and why does it matter?",
    "Understanding of short-term financial health.",
    [
      "Current assets minus current liabilities",
      "Its main parts: receivables, inventory, payables",
      "Why it matters for paying bills on time",
      "How a business can improve it",
    ],
    "Giving only the formula.",
  ],
  [
    "role", 3, "How would you value a company?",
    "Valuation basics.",
    [
      "Intrinsic value: discounted cash flow",
      "Relative value: comparable companies or past deals",
      "That the key assumptions drive the answer",
      "Using more than one method and comparing them",
    ],
    "Naming one method as the only right one.",
  ],
  [
    "role", 1, "What is the difference between cash and accrual accounting?",
    "Accounting fundamentals.",
    [
      "Cash: recorded when money moves",
      "Accrual: recorded when earned or incurred",
      "Why most businesses use accrual",
      "A simple example, such as an invoice paid next month",
    ],
    "Mixing up which is which.",
  ],
  [
    "role", 2, "What would you look at to judge whether a company is financially healthy?",
    "Analytical breadth.",
    [
      "Profitability and margins over time",
      "Cash flow from operations",
      "Debt levels and liquidity",
      "Comparison with similar companies",
    ],
    "Looking only at revenue growth.",
  ],
  [
    "behavioural", 2, "Tell me about a time you found an error in some numbers.",
    "Attention to detail and how you handle it.",
    [
      "How you spotted it",
      "How you confirmed it",
      "Who you told and how",
      "How it was fixed and prevented",
    ],
    "Fixing it quietly without telling anyone who relied on the numbers.",
  ],
  [
    "role", 2, "A department spent more than its budget. How would you investigate?",
    "Variance analysis.",
    [
      "Compare actual spend with budget line by line",
      "Split the difference into volume, price and timing",
      "Talk to the budget owner",
      "Recommend actions or a reforecast",
    ],
    "Reporting the number with no explanation.",
  ],
  [
    "fit", 1, "Why finance or accounting?",
    "Motivation and understanding of the field.",
    [
      "What draws you to it",
      "Relevant courses, projects or experience",
      "The kind of work you want to do",
    ],
    "Mentioning only pay or prestige.",
  ],
  [
    "case", 3, "Should a company lease or buy its equipment? What would you consider?",
    "Applied financial thinking.",
    [
      "Total cost over time, including the cost of money",
      "Cash flow and available funding",
      "How long the equipment will stay useful and how fast it goes out of date",
      "Tax and accounting treatment, and flexibility",
    ],
    "Answering without saying what it depends on.",
  ],
  [
    "role", 1, "How do you stay accurate with large spreadsheets?",
    "Practical accuracy.",
    [
      "A clear structure: inputs, calculations, outputs",
      "Checks and reconciliations built in",
      "Consistent formulas with no hard-coded numbers hidden inside them",
      "Review by a second person for anything important",
    ],
    "Saying you are just careful.",
  ],
];

export const CONSULTING: RawQuestion[] = [
  [
    "case", 2, "A café chain's profits are falling. How would you structure the problem?",
    "Structured, hypothesis-led problem-solving.",
    [
      "Clarify the goal, the time frame and what \"falling\" means",
      "Profit = revenue − costs; break each into its drivers",
      "Prioritise the likeliest areas and ask for data",
      "A recommendation with next steps and risks",
    ],
    "Forcing a memorised framework that does not fit the question.",
  ],
  [
    "case", 2, "Estimate the market size for shared e-scooters in a city.",
    "Estimation and clear assumptions.",
    [
      "Choose an approach: from the number of users, or from the number of trips",
      "Clear, round assumptions",
      "Clean arithmetic",
      "A sanity check against another method",
    ],
    "Throwing out a number with no structure.",
  ],
  [
    "role", 2, "How would you gather requirements from stakeholders who disagree?",
    "Facilitation.",
    [
      "Understand each stakeholder's goals separately",
      "Find the shared objective",
      "Make the trade-offs visible",
      "Agree who decides, and record the decision",
    ],
    "Trying to satisfy everyone by including everything.",
  ],
  [
    "fit", 1, "Why consulting (or business analysis)?",
    "Motivation and fit.",
    [
      "The kind of problems you enjoy",
      "Evidence that you like structured problem-solving",
      "An honest view of the lifestyle and the learning",
    ],
    "Saying only \"variety and exit opportunities\".",
  ],
  [
    "role", 2, "How would you present a recommendation to a senior client in five minutes?",
    "Top-down communication.",
    [
      "Lead with the answer",
      "Three supporting points with evidence",
      "Risks and what still needs confirming",
      "A clear next step",
    ],
    "Walking through the whole analysis before reaching the answer.",
  ],
  [
    "role", 2, "What is a process map, and when would you use one?",
    "Business analysis basics.",
    [
      "A visual of the steps, people and decisions in a process",
      "Using it to find delays, duplication and handoffs",
      "Mapping how it works today before designing the future",
      "Checking the map with the people who do the work",
    ],
    "Mapping how the process is supposed to work rather than how it really works.",
  ],
  [
    "behavioural", 2, "Tell me about a time you worked with an unhappy client or stakeholder.",
    "Relationship management.",
    [
      "Why they were unhappy",
      "How you listened and acknowledged it",
      "What you changed",
      "How the relationship ended up",
    ],
    "Blaming the client.",
  ],
  [
    "case", 3, "A client wants to enter a new market. What would you look at?",
    "Strategic structure.",
    [
      "Market attractiveness: size, growth, profitability",
      "Competition and barriers to entry",
      "The client's capabilities and fit",
      "Ways to enter, and the risks of each",
    ],
    "Giving a list of factors with no prioritisation.",
  ],
  [
    "role", 2, "How do you write requirements that developers can build from?",
    "Clarity and completeness.",
    [
      "Who needs what, and why (user stories)",
      "Acceptance criteria that can be tested",
      "Edge cases and needs such as speed, security and accessibility",
      "Reviewing them with users and developers",
    ],
    "Vague requirements such as \"make it user-friendly\".",
  ],
  [
    "role", 1, "How do you check your analysis before it goes to a client?",
    "Quality control.",
    [
      "Check that the numbers add up and the sources are cited",
      "Ask whether it answers the actual question",
      "Have a colleague review it",
      "Read it from the client's point of view",
    ],
    "Relying on the final slide looking polished.",
  ],
  [
    "case", 3, "Revenue is up but customer satisfaction is down. What would you ask?",
    "Diagnostic questioning.",
    [
      "Which customers and which measures fell",
      "What changed: prices, service, product, staff",
      "Whether the growth is coming from new or existing customers",
      "The long-term risk to retention",
    ],
    "Ignoring the satisfaction drop because revenue is fine.",
  ],
];

export const OPERATIONS: RawQuestion[] = [
  [
    "role", 2, "How would you improve a process that keeps causing delays?",
    "Process improvement method.",
    [
      "Map the current process and measure where time goes",
      "Find the bottleneck and its root cause",
      "Test a change on a small scale",
      "Measure, then roll out and standardise",
    ],
    "Jumping to new software as the answer.",
  ],
  [
    "role", 2, "Which metrics would you use to run a warehouse or a service team?",
    "Operational measurement.",
    [
      "Throughput or volume",
      "Speed: cycle time or response time",
      "Quality: error or rework rate",
      "Cost per unit, plus a safety or people measure",
    ],
    "Tracking only volume.",
  ],
  [
    "situational", 2, "A supplier says an order will be two weeks late. What do you do?",
    "Problem-solving and communication.",
    [
      "Understand the cause and how firm the new date is",
      "Assess the impact on customers and plans",
      "Look for options: other suppliers, partial delivery, re-prioritising",
      "Tell the people affected early",
    ],
    "Waiting and hoping it resolves itself.",
  ],
  [
    "role", 1, "How do you keep track of many tasks and deadlines?",
    "Organisation.",
    [
      "One system you trust: a list, a board or a calendar",
      "A regular review to re-prioritise",
      "Flagging risks early",
      "An example from a busy period",
    ],
    "Saying you keep it all in your head.",
  ],
  [
    "behavioural", 2, "Tell me about a time you made something more efficient.",
    "Initiative and measurable impact.",
    [
      "The inefficiency",
      "How you analysed it",
      "The change you made",
      "The time or cost saved",
    ],
    "No measurable result.",
  ],
  [
    "role", 2, "How would you handle a sudden spike in demand?",
    "Planning and adaptability.",
    [
      "Understand the size and expected length of the spike",
      "Prioritise the most important work",
      "Flex capacity: shifts, temporary help, partners",
      "Communicate expectations to customers",
    ],
    "Overworking the team with no plan.",
  ],
  [
    "role", 3, "How do you trade off speed, cost and quality?",
    "Judgement.",
    [
      "Start from what matters most to the customer",
      "Set the minimum quality that cannot be compromised",
      "Make the trade-off explicit to decision-makers",
      "Review the decision afterwards",
    ],
    "Claiming you never have to trade off.",
  ],
  [
    "situational", 2, "Two teams need the same resource at the same time. How do you decide?",
    "Fair, transparent prioritisation.",
    [
      "Clarify each team's need and deadline",
      "Compare impact against shared goals",
      "Look for creative options, such as splitting or sequencing",
      "Escalate with a recommendation if needed",
    ],
    "Giving it to whoever asked first or loudest.",
  ],
  [
    "role", 2, "What would you do in your first 30 days in an operations role?",
    "Learning before changing.",
    [
      "Learn how things work by watching and asking",
      "Meet the people involved",
      "Understand the metrics and the pain points",
      "Find a few quick wins without breaking anything",
    ],
    "Planning big changes in week one.",
  ],
  [
    "role", 2, "How do you make sure a new process is actually followed?",
    "Change management.",
    [
      "Involve the people who will use it in designing it",
      "Explain why it exists",
      "Make it easy: checklists, templates, training",
      "Check in and adjust",
    ],
    "Announcing it by email and assuming it is done.",
  ],
];

export const CUSTOMER_SUCCESS: RawQuestion[] = [
  [
    "situational", 1, "A customer is angry about a problem that isn't your fault. How do you respond?",
    "Composure and empathy.",
    [
      "Listen without interrupting",
      "Acknowledge the impact on them",
      "Own the next steps, whoever caused it",
      "Follow up until it is resolved",
    ],
    "Explaining whose fault it is.",
  ],
  [
    "role", 2, "How would you onboard a new customer so they get value quickly?",
    "Onboarding thinking.",
    [
      "Understand what success looks like for them",
      "A short plan with early milestones",
      "Training for the people who will actually use it",
      "Check in at key moments",
    ],
    "A generic product tour for everyone.",
  ],
  [
    "role", 2, "What signs suggest a customer might leave?",
    "Spotting risk early.",
    [
      "Falling usage or logins",
      "More support tickets, or a sudden silence",
      "Their main contact leaving",
      "Missed meetings or late payments",
    ],
    "Waiting until the renewal date to find out.",
  ],
  [
    "situational", 2, "A customer asks for a feature we don't have. What do you say?",
    "Honesty and problem-solving.",
    [
      "Understand the problem behind the request",
      "Offer a workaround if there is one",
      "Pass the request to the product team with context",
      "Be honest about timing and never promise what you can't deliver",
    ],
    "Promising it is \"coming soon\".",
  ],
  [
    "behavioural", 2, "Tell me about a time you turned an unhappy customer around.",
    "Recovery skills.",
    [
      "Why they were unhappy",
      "What you did",
      "How you rebuilt trust",
      "The outcome",
    ],
    "A story without a clear result.",
  ],
  [
    "role", 2, "How do you prioritise when many customers need you at once?",
    "Triage.",
    [
      "Urgency and impact on the customer",
      "Commitments you have already made",
      "Setting clear expectations with each customer",
      "Asking for help when needed",
    ],
    "First come, first served for everything.",
  ],
  [
    "role", 1, "What is the difference between customer support and customer success?",
    "Understanding of the role.",
    [
      "Support: reacts to issues as they arise",
      "Success: works ahead to help customers reach their goals",
      "How the two work together",
    ],
    "Saying they are the same thing.",
  ],
  [
    "role", 2, "How would you explain a technical issue to a customer who is not technical?",
    "Clear communication.",
    [
      "Start with the impact on them",
      "Plain language and a simple comparison",
      "What is being done, and when",
      "Check they have understood",
    ],
    "Jargon, or hiding the facts.",
  ],
  [
    "role", 3, "How would you spot a chance to grow an account without being pushy?",
    "Commercial sense with trust.",
    [
      "Understand the customer's goals deeply",
      "Look for unmet needs that the product solves",
      "Suggest only what helps them",
      "Involve sales at the right time",
    ],
    "Pitching an upgrade in every conversation.",
  ],
  [
    "role", 2, "How do you share customer feedback with the product team?",
    "Turning feedback into useful input.",
    [
      "Collect it in one place",
      "Group it by problem, not by feature request",
      "Add context: who is asking, how often, and the impact",
      "Close the loop with customers",
    ],
    "Forwarding every request as it arrives.",
  ],
];
