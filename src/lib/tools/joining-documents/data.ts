/**
 * Documents new employers commonly ask for during onboarding and background verification, by
 * country and situation. General guidance, not legal advice: employers differ, and HR has the
 * final list. "law" is used only where a law or the official body clearly requires the check or
 * the document; everything else is "often" (commonly asked) or "some" (only for some roles or
 * people). Reviewed December 2026.
 */

export type CountryId = "in" | "us" | "uk" | "ca" | "au" | "de" | "sg" | "ie" | "other";
export type Situation = "fresher" | "experienced" | "intern";
export type Category = "identity" | "tax" | "education" | "employment" | "bank" | "forms" | "receive";
export type Status = "law" | "often" | "some";

export interface DocItem {
  /** unique across all countries: "<country>-<name>" */
  id: string;
  title: string;
  detail: string;
  category: Category;
  status: Status;
  /** who it applies to */
  for: Situation[];
}

export interface Country {
  id: CountryId;
  name: string;
  /** the official bodies behind the items, one short line */
  source: string;
  items: DocItem[];
}

export const SITUATIONS: { id: Situation; name: string; line: string }[] = [
  { id: "fresher", name: "Fresher", line: "First full-time job after study" },
  { id: "experienced", name: "Switching jobs", line: "Joining from another employer" },
  { id: "intern", name: "Intern", line: "Internship while you study" },
];

export const CATEGORIES: { id: Category; name: string }[] = [
  { id: "identity", name: "Identity and right to work" },
  { id: "tax", name: "Tax and social security" },
  { id: "education", name: "Education" },
  { id: "employment", name: "Previous jobs" },
  { id: "bank", name: "Pay and bank details" },
  { id: "forms", name: "Forms and other documents" },
  { id: "receive", name: "Documents you should receive" },
];

export const STATUS_NAME: Record<Status, string> = {
  law: "Required by law",
  often: "Often asked",
  some: "If it applies to you",
};

const ALL: Situation[] = ["fresher", "experienced", "intern"];
const JOB: Situation[] = ["fresher", "experienced"];
const EXP: Situation[] = ["experienced"];
const NEW: Situation[] = ["fresher", "intern"];
const INT: Situation[] = ["intern"];

export const COUNTRIES: Country[] = [
  {
    id: "in",
    name: "India",
    source:
      "UIDAI (Aadhaar), Income Tax Department (PAN, Form 16, Form 12B), EPFO (UAN, Form 11). From tax year 2026-27 the Income-tax Act, 2025 applies and some form numbers changed, so HR may use a new name for the same document.",
    items: [
      { id: "in-pan", title: "PAN card", detail: "Needed for tax deducted at source (TDS) on your salary or stipend. Without a PAN, tax can be deducted at a higher rate.", category: "tax", status: "law", for: ALL },
      { id: "in-aadhaar", title: "Aadhaar card", detail: "Used as ID and address proof, and to link your UAN with EPFO. Many employers accept a masked Aadhaar (only the last 4 digits shown), which you can download from UIDAI.", category: "identity", status: "often", for: ALL },
      { id: "in-id-other", title: "Another photo ID: passport, voter ID or driving licence", detail: "Some employers ask for a second ID. A passport is needed for roles with travel abroad.", category: "identity", status: "often", for: ALL },
      { id: "in-address", title: "Current address proof", detail: "If you no longer live at the address on your ID: a rent agreement or a recent utility bill.", category: "identity", status: "often", for: ALL },
      { id: "in-photos", title: "Passport-size photographs", detail: "Usually 2 to 4, for your ID card and forms. Keep a digital copy too.", category: "forms", status: "often", for: ALL },
      { id: "in-10-12", title: "Class 10 and Class 12 mark sheets and pass certificates", detail: "Used for date of birth and education checks.", category: "education", status: "often", for: ALL },
      { id: "in-degree", title: "Degree certificate, or provisional certificate", detail: "If your convocation has not happened yet, the provisional certificate from your university.", category: "education", status: "often", for: JOB },
      { id: "in-marksheets", title: "Semester mark sheets or consolidated transcript", detail: "All semesters of your degree, and of any postgraduate degree.", category: "education", status: "often", for: JOB },
      { id: "in-bonafide", title: "Bonafide certificate or college ID card", detail: "Proof that you are a current student.", category: "education", status: "often", for: INT },
      { id: "in-noc", title: "No objection certificate (NOC) from your college", detail: "Many companies ask interns for a letter from the college allowing the internship.", category: "education", status: "often", for: INT },
      { id: "in-offer-prev", title: "Previous offer or appointment letters", detail: "For each past employer, to confirm dates, role and pay.", category: "employment", status: "often", for: EXP },
      { id: "in-relieving", title: "Relieving letter", detail: "From your last employer, confirming you were released. If it is not ready by your joining date, share your resignation acceptance email and send the letter later.", category: "employment", status: "often", for: EXP },
      { id: "in-experience", title: "Experience letter (service certificate)", detail: "From each past employer, with your role and dates of employment.", category: "employment", status: "often", for: EXP },
      { id: "in-payslips", title: "Last 3 months' payslips", detail: "Used to verify your last salary. Some employers also ask for a bank statement showing salary credits.", category: "employment", status: "often", for: EXP },
      { id: "in-resign-accept", title: "Resignation acceptance email", detail: "Shows your current employer has accepted your resignation and your last working day.", category: "employment", status: "often", for: EXP },
      { id: "in-form16", title: "Form 16 from previous employers", detail: "The certificate of tax deducted on salary, for past financial years.", category: "tax", status: "often", for: EXP },
      { id: "in-form12b", title: "Form 12B (salary from a previous employer this year)", detail: "If you change jobs during the financial year, so your new employer deducts the right tax on your total income for the year.", category: "tax", status: "often", for: EXP },
      { id: "in-uan", title: "UAN (Universal Account Number)", detail: "Your EPF account number from EPFO, so your provident fund continues in one account. Check on the EPFO member portal that it is activated and that Aadhaar, PAN and bank details are linked.", category: "tax", status: "often", for: EXP },
      { id: "in-form11", title: "EPF declaration (Form 11)", detail: "Filled in at joining to declare any earlier EPF membership. Your new employer gives you the form.", category: "forms", status: "often", for: JOB },
      { id: "in-bank", title: "Cancelled cheque or bank passbook copy", detail: "For your salary account: account number, IFSC and the name as on the account. Some employers open a salary account for you.", category: "bank", status: "often", for: ALL },
      { id: "in-bgv", title: "Background verification consent form", detail: "Allows the employer or an agency to check your education and past employment. Read what it covers before signing.", category: "forms", status: "often", for: JOB },
      { id: "in-references", title: "Reference contacts", detail: "Names, phone numbers and emails of past managers or HR, for background checks.", category: "employment", status: "often", for: EXP },
      { id: "in-gap", title: "Explanation of a career or education gap", detail: "Some employers ask for a short signed statement covering a gap of several months.", category: "forms", status: "some", for: JOB },
      { id: "in-medical", title: "Medical fitness certificate", detail: "Asked by some employers, often for roles in manufacturing, healthcare or field work.", category: "forms", status: "some", for: JOB },
      { id: "in-appointment", title: "Appointment letter", detail: "Your signed terms of employment. Keep a copy: you need it later when you change jobs.", category: "receive", status: "often", for: JOB },
    ],
  },
  {
    id: "us",
    name: "United States",
    source:
      "USCIS (Form I-9, Employment Eligibility Verification), IRS (Form W-4), Social Security Administration (Social Security number), your state's tax agency (state withholding form).",
    items: [
      { id: "us-i9", title: "Form I-9 and identity and work authorization documents", detail: "You complete Section 1 by your first day. Within 3 business days you show either one List A document (such as a US passport or a green card) or one List B document (such as a driver's license) plus one List C document (such as a Social Security card). You choose which documents to show from the lists; the employer cannot ask for specific ones.", category: "identity", status: "law", for: ALL },
      { id: "us-ssn", title: "Social Security number", detail: "For payroll and tax reporting. If you have applied but not yet received it, tell HR; you can usually start work while you wait.", category: "tax", status: "often", for: ALL },
      { id: "us-w4", title: "Form W-4 (Employee's Withholding Certificate)", detail: "Tells your employer how much federal income tax to withhold. If you do not submit one, the employer withholds as if you were single with no adjustments.", category: "tax", status: "often", for: ALL },
      { id: "us-state", title: "State withholding form", detail: "Most states with an income tax have their own form. A few states have no state income tax.", category: "tax", status: "some", for: ALL },
      { id: "us-dd", title: "Direct deposit form", detail: "Bank routing number and account number, sometimes with a voided check or a bank letter.", category: "bank", status: "often", for: ALL },
      { id: "us-intl", title: "International students: CPT on your Form I-20, or an EAD card for OPT", detail: "Curricular Practical Training is authorized by your school and shown on your I-20. OPT needs an Employment Authorization Document (EAD), which is also a List A document for the I-9.", category: "identity", status: "some", for: NEW },
      { id: "us-bgc", title: "Background check authorization", detail: "If the employer uses a background check company, you get a written disclosure and sign an authorization first.", category: "forms", status: "often", for: JOB },
      { id: "us-degree", title: "Degree or transcript", detail: "Some employers verify your degree directly with your school or a clearinghouse; others ask for a copy.", category: "education", status: "often", for: JOB },
      { id: "us-enrollment", title: "Proof of enrollment", detail: "Some internships, especially for academic credit, ask for proof that you are a current student.", category: "education", status: "some", for: INT },
      { id: "us-references", title: "References", detail: "Names and contact details of past managers or professors.", category: "employment", status: "often", for: ALL },
      { id: "us-emergency", title: "Emergency contact details", detail: "Name and phone number of someone to contact in an emergency.", category: "forms", status: "often", for: ALL },
      { id: "us-benefits", title: "Benefits enrollment forms", detail: "Health insurance, retirement plan (401(k)) and beneficiaries. Note the enrollment deadline.", category: "forms", status: "often", for: JOB },
      { id: "us-agreements", title: "Signed offer letter and company agreements", detail: "Such as a confidentiality or invention assignment agreement. Read them before signing and keep copies.", category: "forms", status: "often", for: ALL },
    ],
  },
  {
    id: "uk",
    name: "United Kingdom",
    source:
      "GOV.UK and the Home Office (right to work checks, eVisas and share codes), HMRC (P45, starter checklist, National Insurance number), DBS (criminal record checks).",
    items: [
      { id: "uk-rtw", title: "Right to work check", detail: "Your employer must check you can work in the UK before you start. British and Irish citizens usually show a passport. If you have an eVisa, get a share code from the GOV.UK service 'Prove your right to work to an employer'.", category: "identity", status: "law", for: ALL },
      { id: "uk-term-dates", title: "Student visa holders: your term dates", detail: "Student visas limit working hours during term time. Employers ask for your university's official term dates to check this.", category: "identity", status: "some", for: NEW },
      { id: "uk-ni", title: "National Insurance number", detail: "For tax and National Insurance. You can start work before you have one if you can prove your right to work.", category: "tax", status: "often", for: ALL },
      { id: "uk-p45", title: "P45 from your last employer", detail: "Shows your pay and tax so far this tax year. Your last employer gives it to you when you leave.", category: "tax", status: "often", for: EXP },
      { id: "uk-starter", title: "HMRC starter checklist", detail: "If you do not have a P45 (for example, your first job), you fill in the starter checklist instead. It also asks about student loans.", category: "tax", status: "often", for: NEW },
      { id: "uk-bank", title: "Bank details", detail: "Sort code and account number for your pay.", category: "bank", status: "often", for: ALL },
      { id: "uk-qualifications", title: "Degree or qualification certificates", detail: "Some employers ask for copies or check them directly.", category: "education", status: "often", for: JOB },
      { id: "uk-references", title: "References", detail: "Usually from your last employer, or from your university for a first job.", category: "employment", status: "often", for: ALL },
      { id: "uk-dbs", title: "DBS check", detail: "A criminal record check for some roles, for example work with children or vulnerable adults.", category: "forms", status: "some", for: ALL },
      { id: "uk-address", title: "Proof of address", detail: "Some employers ask for a recent bill or bank statement, often as part of a DBS check.", category: "identity", status: "some", for: ALL },
      { id: "uk-emergency", title: "Emergency contact details", detail: "Name and phone number of someone to contact in an emergency.", category: "forms", status: "often", for: ALL },
      { id: "uk-statement", title: "Written statement of employment particulars", detail: "Your employer must give you the main terms of your job in writing on or before your first day.", category: "receive", status: "law", for: ALL },
    ],
  },
  {
    id: "ca",
    name: "Canada",
    source:
      "Service Canada and Employment and Social Development Canada (Social Insurance Number), Canada Revenue Agency (TD1 forms), Revenu Québec (TP-1015.3-V), IRCC (work and study permits).",
    items: [
      { id: "ca-sin", title: "Social Insurance Number (SIN)", detail: "You must give your SIN to your employer within 3 days of starting work. It is for payroll and government reporting only.", category: "tax", status: "law", for: ALL },
      { id: "ca-td1", title: "TD1 Personal Tax Credits Return (federal and provincial)", detail: "Tells your employer how much tax to deduct. If you do not fill it in, the employer uses the basic personal amount.", category: "tax", status: "often", for: ALL },
      { id: "ca-qc", title: "Quebec: TP-1015.3-V", detail: "In Quebec you fill in this Revenu Québec form for provincial tax, alongside the federal TD1.", category: "tax", status: "some", for: ALL },
      { id: "ca-dd", title: "Direct deposit form or void cheque", detail: "For your pay: institution, transit and account numbers.", category: "bank", status: "often", for: ALL },
      { id: "ca-permit", title: "Work permit or study permit", detail: "If you are not a citizen or permanent resident. International students check the work conditions on their study permit.", category: "identity", status: "some", for: ALL },
      { id: "ca-id", title: "Government photo ID", detail: "Such as a passport or driver's licence, to confirm your identity.", category: "identity", status: "often", for: ALL },
      { id: "ca-education", title: "Degree, diploma or transcript", detail: "Some employers ask for copies or verify directly.", category: "education", status: "often", for: JOB },
      { id: "ca-enrollment", title: "Proof of enrollment", detail: "Co-op and internship programs often ask for proof that you are a current student.", category: "education", status: "some", for: INT },
      { id: "ca-references", title: "References", detail: "Past managers, or professors for a first job.", category: "employment", status: "often", for: ALL },
      { id: "ca-police", title: "Police record check", detail: "For some roles, for example work with children, vulnerable people or in finance.", category: "forms", status: "some", for: ALL },
      { id: "ca-emergency", title: "Emergency contact details", detail: "Name and phone number of someone to contact in an emergency.", category: "forms", status: "often", for: ALL },
    ],
  },
  {
    id: "au",
    name: "Australia",
    source:
      "ATO (TFN declaration, superannuation standard choice form), Fair Work Ombudsman (Fair Work Information Statement), Department of Home Affairs (visas and VEVO).",
    items: [
      { id: "au-tfn", title: "Tax file number (TFN) declaration", detail: "You do not have to give your TFN, but if you do not, your employer must withhold tax at the highest rate.", category: "tax", status: "often", for: ALL },
      { id: "au-super", title: "Superannuation standard choice form", detail: "Lets you choose your super fund. If you do not choose, your employer checks for an existing (stapled) fund before using its default fund.", category: "tax", status: "often", for: ALL },
      { id: "au-bank", title: "Bank details", detail: "BSB and account number for your pay.", category: "bank", status: "often", for: ALL },
      { id: "au-id", title: "Proof of identity", detail: "Such as a passport, or a driver's licence with another document.", category: "identity", status: "often", for: ALL },
      { id: "au-visa", title: "Visa details, if you are not a citizen or permanent resident", detail: "Your employer may check your work conditions online with VEVO. Student visas limit working hours during study periods.", category: "identity", status: "some", for: ALL },
      { id: "au-education", title: "Qualification certificates or academic transcript", detail: "Some employers ask for copies.", category: "education", status: "often", for: JOB },
      { id: "au-enrollment", title: "Proof of enrollment", detail: "Some internships, especially placements for credit, ask for proof that you are a current student.", category: "education", status: "some", for: INT },
      { id: "au-references", title: "References", detail: "Past managers, or academic referees for a first job.", category: "employment", status: "often", for: ALL },
      { id: "au-wwcc", title: "Working with Children Check or police check", detail: "For some roles. The Working with Children Check is run by each state or territory.", category: "forms", status: "some", for: ALL },
      { id: "au-emergency", title: "Emergency contact details", detail: "Name and phone number of someone to contact in an emergency.", category: "forms", status: "often", for: ALL },
      { id: "au-fwis", title: "Fair Work Information Statement", detail: "Your employer must give it to new employees, before or as soon as possible after they start. Casual employees also get the Casual Employment Information Statement.", category: "receive", status: "law", for: ALL },
    ],
  },
  {
    id: "de",
    name: "Germany",
    source:
      "Bundeszentralamt für Steuern (tax ID), Deutsche Rentenversicherung (social insurance number), your health insurer (Krankenkasse), Residence Act (Aufenthaltsgesetz) for residence titles, Nachweisgesetz for written terms.",
    items: [
      { id: "de-taxid", title: "Tax ID (Steuerliche Identifikationsnummer)", detail: "Your employer needs it and your date of birth to apply your tax class. Without it, wage tax may be deducted at the highest tax class (VI).", category: "tax", status: "often", for: ALL },
      { id: "de-sv", title: "Social insurance number (Sozialversicherungsnummer)", detail: "Issued by the Deutsche Rentenversicherung. If you do not have one yet, your employer can request it for you.", category: "tax", status: "often", for: ALL },
      { id: "de-health", title: "Health insurance membership certificate (Mitgliedsbescheinigung)", detail: "From your statutory health insurer (Krankenkasse), or proof of private insurance.", category: "tax", status: "often", for: ALL },
      { id: "de-iban", title: "Bank details (IBAN)", detail: "For your pay.", category: "bank", status: "often", for: ALL },
      { id: "de-id", title: "ID card or passport", detail: "To confirm your identity.", category: "identity", status: "often", for: ALL },
      { id: "de-permit", title: "Residence title that allows work (Aufenthaltstitel)", detail: "If you are not an EU, EEA or Swiss citizen. Employers must check that it allows the job and keep a copy.", category: "identity", status: "law", for: ALL },
      { id: "de-anmeldung", title: "Registration certificate (Meldebescheinigung)", detail: "Proof of your registered address. You get your tax ID after registering.", category: "identity", status: "some", for: ALL },
      { id: "de-certificates", title: "School and university certificates (Zeugnisse)", detail: "Copies of your degree and transcripts.", category: "education", status: "often", for: JOB },
      { id: "de-enrollment", title: "Enrollment certificate (Immatrikulationsbescheinigung)", detail: "For working students (Werkstudent) and interns, to confirm student status, which affects social insurance.", category: "education", status: "often", for: INT },
      { id: "de-arbeitszeugnis", title: "Employer references (Arbeitszeugnisse)", detail: "Written references from past employers.", category: "employment", status: "often", for: EXP },
      { id: "de-urlaub", title: "Leave certificate from your last employer (Urlaubsbescheinigung)", detail: "Shows how much paid leave you already took this year, so it is not counted twice.", category: "employment", status: "often", for: EXP },
      { id: "de-fuehrung", title: "Certificate of good conduct (Führungszeugnis)", detail: "For some roles, for example work with children.", category: "forms", status: "some", for: ALL },
      { id: "de-terms", title: "Written terms of employment", detail: "Your employer must give you the essential terms of the job in writing. Some must be given by your first working day.", category: "receive", status: "law", for: ALL },
    ],
  },
  {
    id: "sg",
    name: "Singapore",
    source: "Ministry of Manpower (work passes, Key Employment Terms), CPF Board (CPF contributions for citizens and permanent residents).",
    items: [
      { id: "sg-nric", title: "NRIC (citizens and permanent residents)", detail: "To confirm your identity. CPF contributions apply to citizens and permanent residents.", category: "identity", status: "often", for: ALL },
      { id: "sg-pass", title: "Work pass (if you are not a citizen or permanent resident)", detail: "You need a valid work pass to work. Your employer usually applies for it with the Ministry of Manpower; you provide your passport and documents. Rules for students and trainees differ, so check with MOM's guidance.", category: "identity", status: "law", for: ALL },
      { id: "sg-passport", title: "Passport", detail: "Needed for work pass applications.", category: "identity", status: "some", for: ALL },
      { id: "sg-education", title: "Education certificates and transcripts", detail: "For Employment Pass applications, MOM may ask for proof that your degree was verified.", category: "education", status: "often", for: JOB },
      { id: "sg-enrollment", title: "Proof of enrollment or school internship letter", detail: "Many internships ask for a letter from your school.", category: "education", status: "often", for: INT },
      { id: "sg-prev", title: "Previous employment letters and last payslips", detail: "To confirm your past role, dates and salary.", category: "employment", status: "often", for: EXP },
      { id: "sg-bank", title: "Bank account details", detail: "For your salary.", category: "bank", status: "often", for: ALL },
      { id: "sg-references", title: "References", detail: "Past managers, or lecturers for a first job.", category: "employment", status: "often", for: ALL },
      { id: "sg-emergency", title: "Emergency contact details", detail: "Name and phone number of someone to contact in an emergency.", category: "forms", status: "often", for: ALL },
      { id: "sg-kets", title: "Key Employment Terms (KETs) in writing", detail: "Employees covered by the Employment Act must get their key terms in writing within 14 days of starting.", category: "receive", status: "law", for: ALL },
    ],
  },
  {
    id: "ie",
    name: "Ireland",
    source:
      "Revenue (registering your job, tax credits), Department of Social Protection (PPS number), Department of Enterprise (employment permits), Workplace Relations Commission (terms of employment), National Vetting Bureau (Garda vetting).",
    items: [
      { id: "ie-ppsn", title: "PPS number", detail: "Needed for your employer's payroll. Without it, you may pay emergency tax until it is sorted.", category: "tax", status: "often", for: ALL },
      { id: "ie-register", title: "Register the job with Revenue", detail: "Once you have the employer's details, add the job in Revenue's myAccount (Jobs and Pensions), so your tax credits go to the new employer. Ireland stopped using P45s in 2019.", category: "tax", status: "often", for: ALL },
      { id: "ie-id", title: "Passport or photo ID", detail: "To confirm your identity.", category: "identity", status: "often", for: ALL },
      { id: "ie-permission", title: "Immigration permission (IRP card) or employment permit", detail: "If you are not an EU, EEA, UK or Swiss citizen. Student permission (Stamp 2) limits working hours.", category: "identity", status: "some", for: ALL },
      { id: "ie-bank", title: "Bank details (IBAN)", detail: "For your pay.", category: "bank", status: "often", for: ALL },
      { id: "ie-education", title: "Degree certificates or transcripts", detail: "Some employers ask for copies.", category: "education", status: "often", for: JOB },
      { id: "ie-enrollment", title: "Proof of enrollment or college placement letter", detail: "Work placements often need a letter from your college.", category: "education", status: "some", for: INT },
      { id: "ie-references", title: "References", detail: "Past managers, or lecturers for a first job.", category: "employment", status: "often", for: ALL },
      { id: "ie-vetting", title: "Garda vetting", detail: "Required for roles working with children or vulnerable adults.", category: "forms", status: "some", for: ALL },
      { id: "ie-emergency", title: "Emergency contact details", detail: "Name and phone number of someone to contact in an emergency.", category: "forms", status: "often", for: ALL },
      { id: "ie-terms", title: "Statement of core terms of employment", detail: "Your employer must give you the core terms in writing within 5 days of starting, and a fuller statement within a month.", category: "receive", status: "law", for: ALL },
    ],
  },
  {
    id: "other",
    name: "Another country",
    source: "Requirements differ by country. Check your government's labour or tax authority website and ask HR for their exact list.",
    items: [
      { id: "other-id", title: "Government photo ID", detail: "A passport or national ID card.", category: "identity", status: "often", for: ALL },
      { id: "other-address", title: "Proof of address", detail: "A recent utility bill, rent agreement or bank statement.", category: "identity", status: "often", for: ALL },
      { id: "other-work-auth", title: "Work permit or visa", detail: "If you are not a citizen of the country you will work in.", category: "identity", status: "some", for: ALL },
      { id: "other-tax", title: "Tax identification number", detail: "Your national tax or social security number, for payroll.", category: "tax", status: "often", for: ALL },
      { id: "other-education", title: "Degree certificates and transcripts", detail: "Copies of your highest qualification.", category: "education", status: "often", for: JOB },
      { id: "other-enrollment", title: "Proof of enrollment or internship letter from your college", detail: "To confirm you are a current student.", category: "education", status: "often", for: INT },
      { id: "other-prev", title: "Experience or relieving letters from past employers", detail: "To confirm your past roles and dates.", category: "employment", status: "often", for: EXP },
      { id: "other-payslips", title: "Recent payslips", detail: "Some employers ask for your last few payslips to confirm your last salary.", category: "employment", status: "often", for: EXP },
      { id: "other-bank", title: "Bank account details", detail: "For your pay.", category: "bank", status: "often", for: ALL },
      { id: "other-photos", title: "Passport-size photographs", detail: "For your ID card and forms.", category: "forms", status: "some", for: ALL },
      { id: "other-references", title: "References", detail: "Past managers, or teachers for a first job.", category: "employment", status: "often", for: ALL },
      { id: "other-emergency", title: "Emergency contact details", detail: "Name and phone number of someone to contact in an emergency.", category: "forms", status: "often", for: ALL },
      { id: "other-contract", title: "Signed offer letter or contract", detail: "Keep a copy of everything you sign.", category: "receive", status: "often", for: ALL },
    ],
  },
];

export const PRIVACY_TIPS: string[] = [
  "Share copies, not originals. If an employer needs to see an original (for example for a US Form I-9 or a UK right to work check), show it and take it back.",
  "Mark each copy with who it is for and why, for example \"Copy for onboarding at [company], [date]\", across the page but not over key details.",
  "Send documents only through the company's official HR portal or a work email address on the company's own domain, not to a personal email or a chat app.",
  "Share only what is asked for. Where you can, hide numbers that are not needed, such as all but the last digits of an ID or account number.",
  "Never pay a fee to join: not for document verification, training, a laptop or a uniform. A real employer does not charge you to start work.",
  "Keep a list of what you sent, to whom and when. Download this checklist to keep that record.",
];

export const COUNTRY_BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]));
