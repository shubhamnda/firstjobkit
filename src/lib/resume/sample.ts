import { newId, type Resume } from "./schema";

/**
 * A realistic but invented fresher resume, for "Try an example". Not a real person; every detail is
 * meant to be replaced.
 */
export function sampleResume(): Resume {
  const year = new Date().getFullYear();
  const y = (offset: number, month: string) => `${year + offset}-${month}`;
  return {
    basics: {
      name: "Alex Morgan",
      label: "Computer science graduate, backend and data",
      email: "alex.morgan@example.com",
      phone: "+44 7700 900123",
      url: "",
      summary:
        "Final-year computer science student who builds backend services and data pipelines, with an internship project shipped to production.",
      location: { city: "Manchester", region: "UK", countryCode: "GB" },
      profiles: [
        { id: newId(), network: "LinkedIn", username: "alexmorgan", url: "https://linkedin.com/in/alexmorgan-example" },
        { id: newId(), network: "GitHub", username: "alexmorgan", url: "https://github.com/alexmorgan-example" },
      ],
    },
    education: [
      {
        id: newId(),
        institution: "University of Northbridge",
        area: "Computer Science",
        studyType: "BSc",
        location: "Manchester, UK",
        startDate: y(-2, "09"),
        endDate: y(1, "06"),
        score: "First-class honours (predicted), 72%",
        courses: ["Algorithms", "Databases", "Distributed Systems", "Machine Learning"],
      },
    ],
    work: [
      {
        id: newId(),
        name: "Brightline Logistics",
        position: "Software Engineering Intern",
        location: "Leeds, UK",
        url: "",
        startDate: y(-1, "06"),
        endDate: y(-1, "09"),
        summary: "",
        highlights: [
          "Built a Python service that matches delivery slots to drivers, cutting manual scheduling time by 40% across 3 depots",
          "Wrote 120+ unit and integration tests and added them to the CI pipeline, raising coverage from 52% to 81%",
          "Presented a dashboard of late deliveries to the operations team; it is now reviewed in their weekly meeting",
        ],
      },
    ],
    projects: [
      {
        id: newId(),
        name: "Study Room Finder",
        description: "",
        url: "github.com/alexmorgan-example/room-finder",
        keywords: ["TypeScript", "React", "PostgreSQL"],
        startDate: y(-1, "01"),
        endDate: y(-1, "04"),
        highlights: [
          "Designed and built a web app that shows free campus study rooms in real time, used by 900+ students in its first term",
          "Reduced page load time from 3.2s to 0.9s by caching room data and paginating API responses",
        ],
      },
      {
        id: newId(),
        name: "csv-guard (open-source library)",
        description: "",
        url: "github.com/alexmorgan-example/csv-guard",
        keywords: ["Python", "pytest"],
        startDate: y(-2, "11"),
        endDate: "",
        highlights: ["Created a Python library that validates CSV files against a schema; 300+ weekly downloads and 4 outside contributors"],
      },
    ],
    skills: [
      { id: newId(), name: "Programming", level: "", keywords: ["Python", "TypeScript", "Java", "SQL"] },
      { id: newId(), name: "Tools", level: "", keywords: ["Git", "Docker", "PostgreSQL", "AWS (EC2, S3)", "Linux"] },
      { id: newId(), name: "Certifications", level: "", keywords: ["AWS Certified Cloud Practitioner (2025)"] },
      { id: newId(), name: "Spoken languages", level: "", keywords: ["English (native)", "Spanish (B1)"] },
      { id: newId(), name: "Methods", level: "", keywords: ["REST APIs", "unit testing", "CI/CD", "Agile"] },
    ],
    awards: [
      { id: newId(), title: "Second place of 40 teams, Northbridge Hackathon", awarder: "", date: y(-1, "03"), summary: "" },
    ],
    certificates: [],
    volunteer: [
      {
        id: newId(),
        organization: "Code Club Manchester",
        position: "Volunteer Mentor",
        url: "",
        startDate: y(-2, "10"),
        endDate: y(-1, "05"),
        summary: "",
        highlights: ["Taught Scratch and Python basics to 12 children aged 9 to 13 in weekly after-school sessions"],
      },
    ],
    languages: [],
    extra: {},
  };
}
