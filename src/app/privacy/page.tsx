import type { Metadata } from "next";
import { TextPage } from "@/components/site/TextPage";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/privacy/", { title: "Privacy", description: "FirstJobKit collects no personal data. Tools run in your browser." });

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy" lead="FirstJobKit has no accounts, no tracking and no server that receives your data.">
      <h2>What we collect</h2>
      <p>Nothing about you. The site is a set of static files. There are no accounts, cookies, analytics or advertising trackers.</p>
      <h2>Your files and text</h2>
      <p>
        Resumes, job posts, offer letters and anything else you use in a tool are processed by your own browser. They are
        never uploaded. Work you save is stored in your browser’s local storage on this device only. Clearing your
        browser data deletes it, so export anything you want to keep.
      </p>
      <h2>Job listings</h2>
      <p>
        When you open a job, you go to the company’s own website, whose privacy policy then applies. Job data comes from
        public job boards that companies publish themselves.
      </p>
      <h2>Fonts and hosting</h2>
      <p>Fonts are served with the site, not from a third party. The hosting provider may keep standard server logs, such as IP addresses, for security.</p>
    </TextPage>
  );
}
