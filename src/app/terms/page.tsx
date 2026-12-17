import type { Metadata } from "next";
import { TextPage } from "@/components/site/TextPage";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/terms/", { title: "Terms", description: "Terms of use for FirstJobKit: how job listings are collected, what the tool estimates are for, and who owns what you create. Free to use, as it is." });

export default function TermsPage() {
  return (
    <TextPage title="Terms of use" lead="FirstJobKit is free to use, as it is, for your own job search.">
      <h2>Job listings</h2>
      <p>
        Listings are collected automatically from companies’ public job boards. We do not check them, and they can be
        out of date or sorted wrongly. Always read the original posting and verify an employer before sharing personal
        documents. Never pay to apply for a job.
      </p>
      <h2>Tools and estimates</h2>
      <p>
        Scores, tax figures, take-home pay and offer comparisons are estimates to help you think, not financial, tax or
        legal advice. Tax rules change and depend on your situation; check with the official tax authority or a
        professional before you decide.
      </p>
      <h2>Your content</h2>
      <p>What you create with the tools is yours. It stays on your device, and you are responsible for keeping a copy.</p>
      <h2>No warranty</h2>
      <p>The site is provided without warranty of any kind. We are not liable for decisions made using it.</p>
    </TextPage>
  );
}
