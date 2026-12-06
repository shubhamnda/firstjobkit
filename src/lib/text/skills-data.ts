/**
 * The curated skills dictionary: tech and non-tech roles, early-career level.
 *
 * Each line of a block is `Name | aliases | exact forms`:
 * - Name: how the skill is shown. It is also matched, case-insensitively, unless exact forms are given.
 * - aliases: other spellings, matched case-insensitively ("js", "postgres", "ml").
 * - exact forms: matched only with this exact capitalisation, for names that are also ordinary
 *   words or letters ("R", "Go", "Excel", "React", "Swift"). When present, the name itself is only
 *   matched through these forms.
 *
 * Matching tokenizes aliases with the same tokenizer as the text and folds plurals, so hyphens,
 * slashes and dots do not matter ("CI/CD" = "ci cd", "front-end" = "front end").
 */

export type SkillCategory = "technical" | "tool" | "soft" | "certification" | "language";

export type SkillField =
  | "software"
  | "data"
  | "design"
  | "product"
  | "marketing"
  | "sales"
  | "finance"
  | "operations"
  | "hr"
  | "healthcare"
  | "legal"
  | "education"
  | "engineering"
  | "general";

export interface SkillEntry {
  /** stable id, a slug of the name */
  id: string;
  /** display name */
  name: string;
  category: SkillCategory;
  fields: SkillField[];
  /** case-insensitive spellings, including the name unless `exact` is set */
  aliases: string[];
  /** case-sensitive spellings */
  exact: string[];
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+\+/g, "pp")
    .replace(/#/g, "sharp")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const list = (s: string | undefined) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

function block(category: SkillCategory, fields: SkillField[], rows: string): SkillEntry[] {
  return rows
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const [name, aliases, exact] = r.split("|").map((x) => x.trim());
      const ex = list(exact);
      const al = list(aliases);
      return {
        id: slugify(name),
        name,
        category,
        fields,
        aliases: ex.length ? al : [name, ...al],
        exact: ex,
      };
    });
}

export const SKILL_DATA: SkillEntry[] = [
  // ------------------------------------------------------------ software: languages and methods
  ...block("technical", ["software"], `
    Python | python3, python 3
    JavaScript | js, ecmascript, es6, javascript es6
    TypeScript | ts
    Java | java 8, java 11, java 17, core java
    C++ | cpp, c plus plus
    C# | csharp, c sharp
    C | c programming, c language, ansi c | C
    Go | golang, go lang | Go
    Rust | rust lang, rustlang | Rust
    Kotlin
    Swift | swift programming | Swift
    Objective-C | objc, objective c
    Ruby
    PHP
    Scala
    Dart
    Perl
    Shell scripting | bash, shell script, shell scripts, bash scripting, zsh, unix shell
    PowerShell
    MATLAB
    R | r programming, r language, rstudio | R
    SQL | structured query language, sql queries, t-sql, tsql, pl/sql, plsql
    NoSQL | no sql, non-relational databases
    HTML | html5
    CSS | css3
    Sass | scss
    GraphQL
    REST APIs | restful, rest api, restful api, restful apis, restful services, rest services, web apis
    gRPC
    Microservices | microservice architecture, micro services
    Object-oriented programming | oop, oops, object oriented design, ood
    Data structures | data structures and algorithms, dsa
    Algorithms | algorithm design
    System design | systems design, software architecture
    Distributed systems
    Unit testing | unit tests, automated testing, automated tests
    Test automation | automation testing, qa automation
    Manual testing | regression testing, software testing, qa testing, quality assurance testing, test cases
    CI/CD | ci cd, continuous integration, continuous delivery, continuous deployment, ci pipelines
    DevOps | dev ops
    Version control | source control, version control systems
    Web development | web dev, web applications, web apps
    Frontend development | front end, frontend, front-end development, front end development, frontend engineering, client side
    Backend development | back end, backend, back-end development, back end development, server side
    Full-stack development | full stack, fullstack, full-stack, full stack development
    Mobile development | mobile apps, mobile app development, mobile applications
    iOS development | ios, ios apps
    Android development | android, android apps
    Cloud computing | cloud, cloud infrastructure, cloud services, cloud platforms
    Computer networking | networking protocols, tcp/ip, tcp ip, network administration, lan wan
    Cybersecurity | cyber security, information security, infosec, application security, network security
    Penetration testing | pen testing, pentesting, ethical hacking, vulnerability assessment
    Linux | unix, linux administration, ubuntu, red hat, rhel
    Embedded systems | embedded software, embedded c, firmware, microcontrollers, rtos
    Computer vision | image processing, object detection, image recognition
    Natural language processing | nlp, text mining, text analytics
    Artificial intelligence | ai
    Machine learning | ml, machine-learning, statistical learning
    Deep learning | neural networks, neural network, cnn, rnn, transformers
    Generative AI | genai, gen ai, generative ai, llm, llms, large language models, large language model
    Prompt engineering
    Reinforcement learning
    MLOps | ml ops, model deployment
    Responsive design | responsive web design, mobile-first design
    Web accessibility | wcag, a11y, section 508, accessibility standards
    API design | api development, api integration, apis, api
    Blockchain | web3, smart contracts, solidity
    Game development | game design, gameplay programming
    Agile | agile methodology, agile methodologies, agile development
    Scrum | scrum framework, sprint planning
    Kanban
    Test-driven development | tdd
    Site reliability engineering | sre
    Infrastructure as code | iac
    Memory management
    Concurrency | multithreading, multi-threading, parallel programming
    Debugging | troubleshooting code
    Code review | code reviews
    Technical documentation | technical writing, api documentation, software documentation
    UML | uml diagrams
  `),
  // ------------------------------------------------------------ software: frameworks, platforms, tools
  ...block("tool", ["software"], `
    React | reactjs, react.js, react js, react hooks | React
    Angular | angularjs, angular.js
    Vue.js | vue, vuejs, vue js, nuxt, nuxt.js
    Next.js | nextjs, next js
    Node.js | node, nodejs, node js
    Express.js | expressjs, express js
    Django | django rest framework, drf
    Flask
    FastAPI | fast api
    Spring Boot | spring framework, springboot, spring mvc
    .NET | dotnet, .net core, dot net, .net framework
    ASP.NET | asp.net core, asp.net mvc
    Ruby on Rails | rails, ror
    Laravel
    jQuery
    Tailwind CSS | tailwind, tailwindcss
    Bootstrap
    Redux | redux toolkit
    React Native
    Flutter
    SwiftUI | swift ui
    Jest
    Cypress
    Selenium | selenium webdriver
    Playwright
    JUnit
    pytest
    Git | git version control
    GitHub | github
    GitLab
    Bitbucket
    Docker | containers, containerization, docker compose
    Kubernetes | k8s, eks, gke, aks, helm
    Terraform
    Ansible
    Jenkins
    GitHub Actions
    AWS | amazon web services, ec2, s3, lambda, aws lambda, cloudformation
    Microsoft Azure | azure
    Google Cloud | gcp, google cloud platform
    Firebase
    Heroku
    Vercel
    Nginx
    Apache Kafka | kafka
    RabbitMQ
    Redis
    PostgreSQL | postgres, postgre sql, psql
    MySQL
    MongoDB | mongo, mongo db
    SQLite
    Oracle Database | oracle db, oracle sql, oracle 12c, oracle 19c
    Microsoft SQL Server | sql server, mssql, ms sql
    DynamoDB | dynamo db
    Cassandra | apache cassandra
    Elasticsearch | elastic search, elk, elk stack, opensearch
    Postman
    Swagger | openapi
    Unity | unity3d, unity 3d | Unity
    Unreal Engine | unreal, ue4, ue5
    Visual Studio | visual studio code, vs code, vscode
    Jira | jira software
    Confluence
  `),
  // ------------------------------------------------------------ data
  ...block("technical", ["data"], `
    Data analysis | data analytics, analysing data, analyzing data, analyse data, analyze data, data analyses
    Data visualization | data visualisation, data viz, dashboards, dashboarding, data storytelling
    Statistics | statistical analysis, statistical methods, statistical modeling, statistical modelling, inferential statistics
    A/B testing | ab testing, split testing, experimentation, controlled experiments
    Predictive modeling | predictive modelling, predictive analytics, forecasting models
    Regression analysis | regression, linear regression, logistic regression
    Time series analysis | time series, time-series forecasting
    Data science | data scientist
    Data engineering | data pipelines, data pipeline
    ETL | elt, extract transform load, data integration
    Data modeling | data modelling, dimensional modeling, star schema
    Data warehousing | data warehouse, data warehouses, data lake, data lakes, lakehouse
    Big data
    Data cleaning | data cleansing, data wrangling, data preparation, data munging
    Data mining
    Business intelligence | bi reporting
    Data governance | data quality, master data management
    Quantitative analysis | quantitative research, quantitative methods
    Qualitative research | qualitative analysis, qualitative methods
    Survey design | surveys, questionnaire design
  `),
  ...block("tool", ["data"], `
    Snowflake
    BigQuery | google bigquery, big query
    Amazon Redshift | redshift
    Databricks
    Apache Spark | spark, pyspark, spark sql
    Hadoop | hdfs, hive, mapreduce
    Apache Airflow | airflow
    dbt | data build tool
    Pandas
    NumPy
    scikit-learn | sklearn, scikit learn
    TensorFlow | tensorflow 2
    PyTorch | torch
    Keras
    Hugging Face | huggingface, hugging face transformers
    OpenCV
    LangChain
    Jupyter | jupyter notebook, jupyter notebooks, ipython, google colab, colab
    Tableau
    Power BI | powerbi, power bi desktop, dax, power query
    Looker | looker studio, google data studio, data studio
    Qlik | qlikview, qlik sense
    Microsoft Excel | ms excel, excel spreadsheets, advanced excel, excel vba, pivot tables, pivot table, vlookup, xlookup | Excel
    Google Sheets | gsheets
    VBA | excel macros, macros
    SPSS | ibm spss
    SAS | sas programming
    Stata
    Alteryx
    Matplotlib | seaborn, plotly
    Mixpanel
    Amplitude
    Segment | | Segment
  `),
  // ------------------------------------------------------------ design
  ...block("technical", ["design"], `
    UX design | user experience, ux, user experience design, ux/ui, ui/ux
    UI design | user interface design, ui
    User research | ux research, user interviews, customer interviews, user testing
    Usability testing | usability studies, usability research
    Wireframing | wireframes, wireframe
    Prototyping | prototypes, rapid prototyping, interactive prototypes
    Interaction design | ixd
    Visual design
    Design systems | design system, component library, style guides
    Information architecture
    Typography
    Motion design | motion graphics, animation
    Graphic design | graphics design
    Brand identity | branding, brand design, visual identity
    Illustration
    Design thinking | human-centered design, human centred design, human-centered design
    Product design
    Video editing | video production
    Photography | photo editing
    3D modeling | 3d modelling, 3d design
  `),
  ...block("tool", ["design"], `
    Figma | figjam
    Sketch | sketch app | Sketch
    Adobe XD | xd
    Adobe Photoshop | photoshop
    Adobe Illustrator | illustrator
    Adobe InDesign | indesign
    Adobe Premiere Pro | premiere pro, premiere
    Adobe After Effects | after effects
    Adobe Lightroom | lightroom
    Adobe Creative Suite | adobe creative cloud, creative cloud, adobe suite
    Canva
    Blender | Blender
    Framer
    InVision
    Miro | miro board
    Final Cut Pro | final cut
    DaVinci Resolve
  `),
  // ------------------------------------------------------------ product and project
  ...block("technical", ["product", "operations"], `
    Product management | product manager, product ownership, product owner
    Product roadmapping | roadmap, roadmaps, roadmapping, product roadmap
    User stories | user story, acceptance criteria
    Requirements gathering | requirements analysis, business requirements, gathering requirements, requirement gathering
    Product analytics
    OKRs | okr, objectives and key results
    KPIs | kpi, key performance indicators, metrics tracking
    Competitive analysis | competitor analysis, competitive research, competitive landscape
    Market analysis | market sizing, industry analysis
    Go-to-market strategy | go to market, gtm, go-to-market, product launch, product launches
    Project management | project planning, project coordination, managing projects
    Program management
    Business analysis | business analyst
    Process improvement | process optimization, process optimisation, continuous improvement, process mapping, process design
    Change management
    Risk management | risk assessment, risk analysis
    Strategic planning | strategy development, business strategy
    Budget management | managing budgets, budget tracking
  `),
  // ------------------------------------------------------------ marketing
  ...block("technical", ["marketing"], `
    Digital marketing | online marketing, internet marketing
    Content marketing | content strategy
    Social media marketing | social media, social media management, smm, social media strategy, social media campaigns
    Email marketing | email campaigns, newsletters, email newsletters, lifecycle marketing, crm marketing
    SEO | search engine optimization, search engine optimisation, on-page seo, technical seo, keyword research
    SEM | search engine marketing, paid search
    PPC | pay per click, pay-per-click, paid ads, paid advertising, paid media, paid social
    Copywriting | copy writing, ad copy, marketing copy
    Content writing | content creation, blog writing, blogging, writing content, content production
    Brand management | brand strategy, brand marketing
    Market research | marketing research, consumer research, consumer insights
    Marketing analytics | campaign analytics, marketing metrics, attribution
    Growth marketing | growth hacking, performance marketing, user acquisition
    Influencer marketing | creator partnerships, influencer partnerships
    Affiliate marketing
    Campaign management | campaign planning, marketing campaigns, integrated campaigns
    Product marketing
    Public relations | media relations, press releases
    Marketing automation
    Conversion rate optimization | cro, conversion optimisation, conversion optimization, landing page optimization
    Community management | community building, online community
    Event marketing | events marketing, trade shows
    Video marketing | youtube marketing, short-form video
    Customer segmentation | segmentation, audience segmentation, personas
  `),
  ...block("tool", ["marketing"], `
    Google Analytics | ga4, google analytics 4, universal analytics
    Google Ads | google adwords, adwords
    Meta Ads | facebook ads, instagram ads, meta ads manager, facebook ads manager, meta business suite
    LinkedIn Ads | linkedin campaign manager
    Google Tag Manager | gtm container, tag manager
    Google Search Console | search console
    Semrush | sem rush
    Ahrefs
    Moz | moz pro | Moz
    Hootsuite
    Sprout Social
    Buffer | buffer app | Buffer
    Mailchimp
    Klaviyo
    Marketo | adobe marketo
    HubSpot | hubspot crm, hubspot marketing
    WordPress | wordpress.com, wp admin
    Shopify
    Webflow
    Hotjar
    Optimizely
  `),
  // ------------------------------------------------------------ sales and customer
  ...block("technical", ["sales"], `
    B2B sales | business to business sales, b2b
    B2C sales | b2c
    Lead generation | lead gen, generating leads, demand generation, demand gen
    Prospecting | sales prospecting, outbound prospecting, outbound sales
    Cold calling | cold calls, cold outreach, cold emailing
    Account management | account manager, managing accounts, client accounts
    Key account management | key accounts, strategic accounts
    Business development | biz dev, bizdev
    Pipeline management | sales pipeline, pipeline generation
    Sales forecasting
    Solution selling | consultative selling, consultative sales, value selling
    Inside sales
    Upselling | upsell, cross-selling, cross-sell, cross selling
    Customer success | client success
    Customer retention | churn reduction
    Customer relationship management | crm, client relationship management, relationship management
    Retail sales | point of sale, store sales
    Sales presentations | product demos, demos, product demonstrations
    Closing deals | deal closing, closing sales
    Quota attainment | sales targets, sales quota, revenue targets
  `),
  ...block("tool", ["sales"], `
    Salesforce | sfdc, salesforce crm, salesforce.com
    Zoho CRM | zoho
    Pipedrive
    Outreach.io | outreach.io
    Salesloft
    Apollo.io | apollo.io
    LinkedIn Sales Navigator | sales navigator
    Gong | gong.io | Gong
    Zendesk
    Freshdesk | freshworks
    Intercom
    ServiceNow
  `),
  // ------------------------------------------------------------ finance and accounting
  ...block("technical", ["finance"], `
    Financial modeling | financial modelling, financial models, 3-statement model, three statement model
    Financial analysis | financial statement analysis, ratio analysis
    Valuation | company valuation, valuations
    DCF | discounted cash flow, dcf model, dcf analysis
    LBO modeling | lbo, leveraged buyout
    Accounting | accountancy
    Bookkeeping | book keeping, general ledger, journal entries
    GAAP | us gaap
    IFRS | ind as
    Budgeting | budget planning, annual budget, budgets
    Forecasting | financial forecasting, forecasts, rolling forecasts
    FP&A | financial planning and analysis, financial planning & analysis, fp and a
    Variance analysis | budget variance
    Account reconciliation | reconciliations, reconciliation, bank reconciliation, bank reconciliations
    Accounts payable | a/p, payables
    Accounts receivable | a/r, receivables
    Payroll | payroll processing
    Taxation | tax preparation, tax returns, tax compliance, gst, vat, direct tax, indirect tax
    Auditing | audit, audits, internal audit, external audit, statutory audit
    Internal controls | sox, sarbanes-oxley, sox compliance
    Credit analysis | credit risk, underwriting
    Equity research | stock research
    Investment banking
    Mergers and acquisitions | m&a, mergers & acquisitions, mergers
    Due diligence
    Portfolio management | asset management, wealth management
    Financial reporting | management reporting, month-end close, month end close, monthly close, year-end close
    Cash flow management | cash management, treasury, working capital
    Cost accounting | costing, cost analysis, management accounting
    KYC/AML | kyc, aml, anti-money laundering, anti money laundering, know your customer
    Regulatory compliance | compliance, regulatory reporting
    Corporate finance
    Excel modeling | spreadsheet modeling, spreadsheet modelling
    Fintech
    Actuarial analysis | actuarial science, actuarial
    Pricing analysis | pricing strategy
  `),
  ...block("tool", ["finance"], `
    QuickBooks | quickbooks online, qbo
    Xero
    Tally | tally erp, tally prime, tallyprime
    SAP | sap erp, sap fico, sap fi, sap s/4hana, s/4hana, sap mm, sap sd
    Oracle NetSuite | netsuite
    Oracle Financials | oracle ebs, oracle fusion
    Bloomberg Terminal | bloomberg
    Capital IQ | s&p capital iq, capiq
    FactSet
    PitchBook
    Refinitiv | eikon, refinitiv eikon
  `),
  // ------------------------------------------------------------ operations, supply chain, admin
  ...block("technical", ["operations"], `
    Operations management | business operations
    Supply chain management | supply chain, scm, supply chain operations
    Logistics | logistics management, shipping and receiving, freight, transportation management
    Procurement | purchasing, sourcing strategy, strategic sourcing
    Inventory management | inventory control, stock management, inventory
    Vendor management | supplier management, vendor relations, vendor relationships
    Lean | lean manufacturing, lean principles, lean methodology | Lean
    Six Sigma | lean six sigma, dmaic
    Quality assurance | qa, quality management
    Quality control | qc, inspection
    Demand planning | demand forecasting, s&op, sales and operations planning
    Warehouse management | warehousing, warehouse operations, fulfillment, fulfilment
    Data entry | data input, typing
    Scheduling | calendar management, diary management, appointment scheduling
    Event planning | event management, event coordination
    Facilities management | facility management, office management
    Administrative support | office administration, clerical, admin support, administrative tasks
    Customer service | customer support, client service, customer care, customer experience, client support, helpdesk, help desk
    Technical support | it support, tech support, desktop support, troubleshooting
    Record keeping | records management, documentation management, filing
    Report writing | written reports
    Translation | translating, localisation, localization
    ERP systems | erp, enterprise resource planning
    Health and safety | ehs, osha, workplace safety, hse
    Manufacturing | production planning, manufacturing processes
  `),
  ...block("tool", ["operations", "general"], `
    Microsoft Office | ms office, microsoft office suite, office 365, microsoft 365, m365
    Microsoft Word | ms word | Word
    Microsoft PowerPoint | powerpoint, ms powerpoint, ppt
    Microsoft Outlook | outlook
    Microsoft Access | ms access
    Microsoft Visio | visio
    Microsoft Project | ms project
    Microsoft Teams | ms teams
    SharePoint
    Google Workspace | g suite, gsuite, google docs, google slides, google drive
    Trello
    Asana
    Notion
    Monday.com | monday.com
    Smartsheet
    Airtable
    Slack | | Slack
    Zapier
    Power Automate | microsoft flow
    Power Apps | powerapps
    UiPath | rpa, robotic process automation
  `),
  // ------------------------------------------------------------ people / HR
  ...block("technical", ["hr"], `
    Recruiting | recruitment, talent acquisition, full-cycle recruiting, full cycle recruiting, end-to-end recruitment
    Sourcing | candidate sourcing, talent sourcing, boolean search
    Interviewing | interview scheduling, candidate screening, phone screens
    Onboarding | employee onboarding, new hire onboarding, induction
    Employee relations | grievance handling
    HRIS | hr information systems, hr systems, hrms
    Compensation and benefits | c&b, compensation analysis, benefits administration, total rewards
    Performance management | performance reviews, appraisals, performance appraisal
    Learning and development | l&d, training and development, training programs, employee training
    Employment law | labor law, labour law, labour laws, employment legislation
    DEI programs | d&i programs, d&i initiatives, dei initiatives, diversity recruiting, diversity hiring
    Employer branding
    Workforce planning | headcount planning
    HR policies | hr policy, policy development
  `),
  ...block("tool", ["hr"], `
    Workday | workday hcm
    ADP | adp workforce now
    BambooHR | bamboo hr
    Greenhouse | greenhouse ats | Greenhouse
    Lever | | Lever
    LinkedIn Recruiter
    SuccessFactors | sap successfactors
    Applicant tracking systems | ats, applicant tracking system
  `),
  // ------------------------------------------------------------ healthcare administration
  ...block("technical", ["healthcare"], `
    Medical terminology
    Medical billing | healthcare billing, billing and coding
    Medical coding | clinical coding
    ICD-10 | icd 10, icd-10-cm, icd10
    CPT coding | cpt, cpt codes, hcpcs
    HIPAA | hipaa compliance
    Electronic health records | ehr, emr, electronic medical records, electronic health record
    Patient scheduling | patient appointments
    Insurance verification | eligibility verification, benefits verification
    Prior authorization | prior authorisation, pre-authorization, preauthorization
    Revenue cycle management | rcm, revenue cycle
    Clinical documentation
    Patient care | patient support, patient experience
    Claims processing | insurance claims, claims management, claims
    Healthcare compliance
    Phlebotomy
    Vital signs | taking vitals
    Infection control
    Clinical research | clinical trials, gcp guidelines
    Public health | epidemiology
  `),
  ...block("tool", ["healthcare"], `
    Epic | epic systems, epic ehr, epicare | Epic
    Cerner | oracle health
    Athenahealth | athena health, athenaone
    eClinicalWorks
    Meditech
  `),
  // ------------------------------------------------------------ legal
  ...block("technical", ["legal"], `
    Legal research | case law research
    Contract drafting | drafting contracts, contract review, contract management
    Litigation support | litigation, e-discovery, ediscovery
    Regulatory affairs
    GDPR | data protection, data privacy, privacy compliance, dpdp
    Intellectual property | ip law, patents, trademarks
    Corporate law
    Legal writing
  `),
  ...block("tool", ["legal"], `
    Westlaw
    LexisNexis | lexis nexis, lexis
    Clio
  `),
  // ------------------------------------------------------------ education
  ...block("technical", ["education"], `
    Lesson planning | lesson plans
    Curriculum development | curriculum design, instructional design
    Classroom management
    Tutoring | tutor, peer tutoring
    E-learning | elearning, online learning, lms, learning management system
    Student support | student services, academic advising
  `),
  // ------------------------------------------------------------ engineering (non-software)
  ...block("technical", ["engineering"], `
    CAD | computer-aided design, computer aided design, cad modeling, cad modelling
    Mechanical design | product development, mechanical engineering design
    Finite element analysis | fea, fem
    Computational fluid dynamics | cfd
    GD&T | geometric dimensioning and tolerancing
    PLC programming | plc, plcs, programmable logic controllers, ladder logic, scada
    Circuit design | circuit analysis, analog design, digital design
    PCB design | pcb, printed circuit board, pcb layout
    Signal processing | dsp, digital signal processing
    Robotics | ros, robot operating system
    Control systems | control theory
    Thermodynamics | heat transfer
    Structural analysis | structural design
    Surveying
    Laboratory techniques | lab techniques, wet lab, lab work, laboratory experience
    Root cause analysis | rca, 5 whys, fishbone
    Failure mode and effects analysis | fmea
    Technical drawing | engineering drawings, blueprints, blueprint reading
  `),
  ...block("tool", ["engineering"], `
    AutoCAD | auto cad
    SolidWorks | solid works
    Autodesk Revit | revit
    CATIA
    ANSYS
    Fusion 360 | autodesk fusion
    LabVIEW
    Simulink
    Arduino
    Raspberry Pi
    Verilog | vhdl, systemverilog
  `),
  // ------------------------------------------------------------ certifications
  ...block("certification", ["finance"], `
    CPA | certified public accountant
    CFA | chartered financial analyst, cfa level i, cfa level 1, cfa level ii, cfa level 2
    ACCA
    Chartered Accountant | chartered accountancy, ca inter, ca final, ca intermediate
    CMA | certified management accountant
    FRM | financial risk manager
    Series 7 | finra series 7, series 63, sie exam
  `),
  ...block("certification", ["product", "operations"], `
    PMP | project management professional
    CAPM | certified associate in project management
    Certified ScrumMaster | csm, scrum master, scrum master certification, psm
    Six Sigma Green Belt | green belt, lean six sigma green belt
    Six Sigma Black Belt | black belt
  `),
  ...block("certification", ["software"], `
    AWS Certified | aws certification, aws certified solutions architect, aws certified cloud practitioner, aws solutions architect
    Azure certification | az-900, az-104, azure fundamentals
    Google Cloud certification | google cloud certified, associate cloud engineer
    CompTIA Security+ | security+, security plus
    CompTIA A+ | a+ certification, comptia a plus
    CompTIA Network+ | network+
    CCNA | cisco certified network associate
    CISSP
    CEH | certified ethical hacker
  `),
  ...block("certification", ["hr"], `
    SHRM-CP | shrm cp, shrm-scp, shrm certified
    PHR | professional in human resources
    CIPD
  `),
  ...block("certification", ["healthcare"], `
    BLS certification | bls, basic life support, cpr, cpr certified, cpr certification, first aid
    Certified Medical Assistant | cma (aama), certified medical assistant
    Certified Professional Coder | cpc, aapc
    Registered Nurse | rn license, registered nurse license
  `),
  ...block("certification", ["marketing"], `
    Google Ads certification | google ads certified
    Google Analytics certification | gaiq, google analytics certified, google analytics individual qualification
    HubSpot certification | hubspot certified, hubspot inbound certification
  `),
  // ------------------------------------------------------------ soft skills
  ...block("soft", ["general"], `
    Communication | communication skills, written communication, verbal communication, oral communication, written and verbal communication, verbal and written communication, communicator, communicating
    Presentation skills | presenting, presentations, public speaking
    Teamwork | team player, team work, working in teams
    Collaboration | collaborative, collaborate, collaborating, cross-functional collaboration, cross functional, cross-functional teams, cross-functional
    Leadership | leadership skills, leading teams, team leadership, team lead
    Problem solving | problem-solving, problem solver, solving problems
    Critical thinking | analytical thinking, logical thinking
    Analytical skills | analytical, analytical mindset, analytical ability
    Attention to detail | detail-oriented, detail oriented, eye for detail, meticulous
    Time management | managing deadlines, deadline-driven, meet deadlines, meeting deadlines, prioritization, prioritisation, prioritize, prioritise
    Organization | organizational skills, organisational skills, organised, organized, highly organized, highly organised
    Multitasking | multi-tasking, juggle multiple priorities, multiple priorities
    Adaptability | adaptable, comfortable with ambiguity, ambiguity
    Interpersonal skills | interpersonal, people skills, relationship building
    Stakeholder management | stakeholder communication, stakeholders, stakeholder engagement, managing stakeholders
    Negotiation | negotiating, negotiation skills
    Mentoring | mentorship, coaching
    Conflict resolution | conflict management
    Decision making | decision-making, judgement, judgment
    Creativity | creative thinking, innovative thinking, creative problem solving
    Initiative | proactive, self-starter, self starter, self-motivated, self motivated, ownership, take ownership
    Emotional intelligence | empathy, empathetic
    Customer focus | customer-centric, customer obsession, client-focused, customer-focused
    Curiosity | curious, eagerness to learn, willingness to learn, quick learner, fast learner
    Resilience | ability to work under pressure, work under pressure, composure
    Work ethic | dependable, punctual
    Storytelling
  `),
  // ------------------------------------------------------------ spoken languages
  ...block("language", ["general"], `
    English | fluent english, english fluency, business english | English
    Spanish | Spanish
    French | French
    German | German
    Mandarin | chinese, mandarin chinese | Mandarin
    Cantonese
    Hindi | Hindi
    Japanese | Japanese
    Korean | Korean
    Arabic | Arabic
    Portuguese | Portuguese
    Italian | Italian
    Dutch | Dutch
    Tamil | Tamil
    Bengali | bangla
    Malay | bahasa malaysia, bahasa melayu
    Indonesian | bahasa indonesia
  `),
];
