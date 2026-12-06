"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Briefcase, CornerDownLeft, FileText, Search } from "lucide-react";
import { GROUPS, TOOLS } from "@/lib/tools";
import { GROUP_COLOUR, IconTile, TOOL_ICON } from "./icons";

interface Item {
  id: string;
  label: string;
  hint: string;
  href: string;
  haystack: string;
  kind: "tool" | "page" | "jobs";
  slug?: string;
  group?: string;
}

const PAGES: Item[] = [
  { id: "p-jobs", label: "Search jobs", hint: "Jobs", href: "/jobs/", haystack: "jobs search all levels internships graduate senior remote", kind: "page" },
  { id: "p-intern", label: "Internships", hint: "Jobs", href: "/jobs/?lv=internship", haystack: "internship intern summer", kind: "page" },
  { id: "p-visa", label: "Jobs that mention visa sponsorship", hint: "Jobs", href: "/jobs/?visa=1", haystack: "visa sponsorship h1b skilled worker relocation", kind: "page" },
  { id: "p-remote", label: "Remote jobs", hint: "Jobs", href: "/jobs/?w=remote", haystack: "remote work from home anywhere", kind: "page" },
  { id: "p-alerts", label: "Job alerts and RSS feeds", hint: "Jobs", href: "/alerts/", haystack: "alerts rss feed email notify", kind: "page" },
  { id: "p-tools", label: "All tools", hint: "Tools", href: "/tools/", haystack: "tools all list", kind: "page" },
  { id: "p-fav", label: "Favorite tools and saved jobs", hint: "You", href: "/favorites/", haystack: "favorites starred saved jobs", kind: "page" },
  { id: "p-recent", label: "Recently used tools", hint: "You", href: "/recent/", haystack: "recent history", kind: "page" },
  { id: "p-settings", label: "Settings, theme and your data", hint: "You", href: "/settings/", haystack: "settings theme dark light export backup clear data", kind: "page" },
  { id: "p-sponsor", label: "Sponsor FirstJobKit", hint: "About", href: "/sponsor/", haystack: "sponsor advertise contact brand", kind: "page" },
  { id: "p-about", label: "How FirstJobKit works", hint: "About", href: "/about/", haystack: "about how it works sources", kind: "page" },
];

const TOOL_ITEMS: Item[] = TOOLS.map((t) => {
  const g = GROUPS.find((x) => x.id === t.group)!;
  return {
    id: `t-${t.slug}`,
    label: t.name,
    hint: g.name,
    href: `/tools/${t.slug}/`,
    haystack: [t.name, t.summary, g.name, ...t.keywords].join(" ").toLowerCase(),
    kind: "tool",
    slug: t.slug,
    group: t.group,
  };
});

/** Common job searches: shown as "Popular searches" and suggested as the user types. */
const JOB_KEYWORDS = [
  "Software engineer", "Frontend developer", "Backend developer", "Full stack developer", "Data analyst",
  "Data scientist", "Machine learning engineer", "AI engineer", "DevOps engineer", "Cloud engineer",
  "Cybersecurity", "QA engineer", "Android developer", "iOS developer", "Product manager", "Product designer",
  "UX designer", "Graphic designer", "Marketing", "Digital marketing", "Content writer", "Sales", "Business analyst",
  "Financial analyst", "Accountant", "Consultant", "Project manager", "Operations", "HR", "Recruiter",
  "Customer support", "Mechanical engineer", "Electrical engineer", "Civil engineer", "Research",
  "Python", "Java", "JavaScript", "TypeScript", "React", "Node.js", "SQL", "AWS", "Excel", "Figma", "Salesforce",
  "Remote", "Internship", "Graduate", "Part time", "Bangalore", "Hyderabad", "Pune", "Mumbai", "Delhi", "London",
  "Berlin", "Amsterdam", "Dublin", "New York", "San Francisco", "Toronto", "Singapore", "Sydney", "Dubai",
];
const POPULAR = ["Software engineer", "Data analyst", "Product manager", "Remote", "Internship", "Marketing", "Bangalore", "London"];

const jobsHref = (q: string) => `/jobs/?q=${encodeURIComponent(q)}`;

/** The label with every typed word highlighted. */
function Marked({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${esc.join("|")})`, "gi"));
  return (
    <>
      {parts.map((p, i) =>
        words.some((w) => p.toLowerCase() === w) ? (
          <mark key={i} className="palette__mark">{p}</mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function score(item: Item, words: string[]): number {
  let s = 0;
  const label = item.label.toLowerCase();
  for (const w of words) {
    if (label.startsWith(w)) s += 6;
    else if (label.includes(w)) s += 4;
    else if (item.haystack.includes(w)) s += 2;
    else return 0;
  }
  return s + (item.kind === "tool" ? 1 : 0);
}

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  const words = useMemo(() => q.toLowerCase().trim().split(/\s+/).filter(Boolean), [q]);
  const results = useMemo(() => {
    const all = [...TOOL_ITEMS, ...PAGES];
    const list = words.length
      ? all
          .map((i) => ({ i, s: score(i, words) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((x) => x.i)
          .slice(0, 9)
      : [...TOOL_ITEMS.filter((t) => ["resume-builder", "ats-checker", "tracker", "take-home-pay", "scam-checker"].includes(t.slug!)), ...PAGES.slice(0, 2)];
    if (q.trim()) {
      const typed = q.trim().toLowerCase();
      // job keyword suggestions: words starting with what was typed first, then containing it
      const kw = JOB_KEYWORDS.filter((k) => k.toLowerCase().includes(typed) && k.toLowerCase() !== typed)
        .sort((a, b) => Number(!a.toLowerCase().startsWith(typed)) - Number(!b.toLowerCase().startsWith(typed)))
        .slice(0, 4);
      list.unshift({ id: "jobs-q", label: `Search jobs for “${q.trim()}”`, hint: "Jobs", href: jobsHref(q.trim()), haystack: "", kind: "jobs" });
      const tools = list.splice(1, 5);
      list.push(
        ...kw.map<Item>((k) => ({ id: `kw-${k}`, label: `${k} jobs`, hint: "Suggested", href: jobsHref(k), haystack: "", kind: "jobs" })),
        ...tools,
      );
    }
    return list;
  }, [q, words]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    router.push(item.href);
  };

  const sel = Math.min(active, Math.max(0, results.length - 1));

  return (
    <dialog
      ref={dialog}
      className="palette"
      aria-label="Search tools and jobs"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current?.close();
      }}
    >
      <div className="palette__box">
        <label className="palette__field">
          <Search size={20} aria-hidden="true" />
          <span className="sr-only">Search</span>
          <input
            autoFocus
            className="palette__input"
            placeholder="Search tools, pages or jobs"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(results[sel]);
              }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[sel] ? `pal-${results[sel].id}` : undefined}
          />
          <kbd className="side__kbd">Esc</kbd>
        </label>
        {!q.trim() && (
          <div className="palette__popular">
            <p className="palette__group">Popular searches</p>
            <div className="palette__chips">
              {POPULAR.map((k) => (
                <button key={k} type="button" className="chip" onClick={() => go({ id: k, label: k, hint: "", href: jobsHref(k), haystack: "", kind: "jobs" })}>
                  <Search size={14} aria-hidden="true" /> {k}
                </button>
              ))}
            </div>
            <p className="palette__group">Jump to</p>
          </div>
        )}
        <ul id="palette-list" role="listbox" className="palette__list">
          {results.length === 0 && <li className="palette__empty">No match. Try “resume”, “tax” or “interview”.</li>}
          {results.map((r, i) => {
            const Icon = r.kind === "tool" ? TOOL_ICON[r.slug!] : r.kind === "jobs" ? Briefcase : r.hint === "Jobs" ? Briefcase : FileText;
            const colour = r.kind === "tool" ? GROUP_COLOUR[r.group as keyof typeof GROUP_COLOUR] : "#8a8f99";
            return (
              <li
                key={r.id}
                id={`pal-${r.id}`}
                role="option"
                aria-selected={i === sel}
                className="palette__item"
                onMouseMove={() => setActive(i)}
                onClick={() => go(r)}
              >
                <IconTile icon={Icon} colour={colour} size={32} />
                <span className="palette__label">
                  <Marked text={r.label} words={words} />
                </span>
                <span className="palette__hint">{r.hint}</span>
                {i === sel ? <CornerDownLeft size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" className="palette__arrow" />}
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}
