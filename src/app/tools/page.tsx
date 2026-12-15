import { SuggestStrip } from "@/components/site/SuggestStrip";
import type { Metadata } from "next";
import Link from "next/link";
import { GROUPS, TOOLS, toolsInGroup } from "@/lib/tools";
import { GROUP_COLOUR, GROUP_ICON, IconTile } from "@/components/shell/icons";
import { ToolCard } from "@/components/shell/ToolCard";
import s from "./tools.module.css";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/tools/", {
  title: "Free job search tools",
  description: `${TOOLS.length} free tools for every job seeker: resume builder, ATS match, interview practice, take-home pay and more. No sign-up.`,
});

export default function ToolsPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>{TOOLS.length} free tools for your job search</h1>
          <p>Every tool runs in your browser. No account, and nothing you type or upload leaves your device.</p>
          <p className="muted">
            Most used: <Link href="/tools/in-hand-salary-calculator/">in-hand salary calculator</Link>,{" "}
            <Link href="/tools/ats-checker/">ATS score checker</Link>,{" "}
            <Link href="/tools/interview-questions/freshers/">interview questions for freshers</Link>,{" "}
            <Link href="/tools/resume-format-for-freshers/">resume format for freshers</Link>,{" "}
            <Link href="/tools/gratuity-calculator/">gratuity calculator</Link>.
          </p>
        </div>
        <nav className={s.jump} aria-label="Tool groups">
          {GROUPS.map((g) => (
            <a key={g.id} className="chip" href={`#${g.id}`}>
              {g.name} <span className="muted num">{toolsInGroup(g.id).length}</span>
            </a>
          ))}
        </nav>
        {GROUPS.map((g) => (
          <section key={g.id} id={g.id} className={s.group} aria-labelledby={`${g.id}-h`}>
            <div className={s.groupHead}>
              <IconTile icon={GROUP_ICON[g.id]} colour={GROUP_COLOUR[g.id]} size={40} />
              <div>
                <h2 id={`${g.id}-h`} className={s.groupTitle}>{g.name}</h2>
                <p className="muted">{g.line}</p>
              </div>
            </div>
            <div className="tool-grid">
              {toolsInGroup(g.id).map((t) => (
                <ToolCard key={t.slug} tool={t} />
              ))}
            </div>
          </section>
        ))}
        <SuggestStrip />
      </div>
    </main>
  );
}
