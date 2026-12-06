import type { Metadata } from "next";
import Link from "next/link";
import { Feeds } from "@/components/jobs/Feeds";
import { TextPage } from "@/components/site/TextPage";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/alerts/", {
  title: "Job alerts",
  description: "Get new jobs by RSS, or save a search and see what is new each visit. No account needed.",
});

export default function AlertsPage() {
  return (
    <TextPage title="Job alerts without an account" lead="Two ways to hear about new jobs: saved searches in your browser, or RSS feeds in any reader.">
      <h2>Saved searches</h2>
      <p>
        On the <Link href="/jobs/">job search</Link>, set your filters and choose “Save this search”. Each time you come
        back, the saved search shows how many matching jobs were posted since your last look. Saved searches stay in this
        browser.
      </p>
      <h2>RSS feeds</h2>
      <p>
        Add a feed to an RSS reader, or to an app that turns RSS into email, Slack or Telegram messages. Each feed holds
        the 100 newest matching jobs and updates once a day.
      </p>
      <Feeds />
    </TextPage>
  );
}
