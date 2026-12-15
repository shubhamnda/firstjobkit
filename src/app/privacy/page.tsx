import type { Metadata } from "next";
import { TextPage } from "@/components/site/TextPage";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/privacy/", { title: "Privacy", description: "No accounts, and your files never leave your device. Anonymous usage statistics only, and you can turn them off." });

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy" lead="FirstJobKit has no accounts, and nothing you type or upload into a tool ever leaves your device.">
      <h2>What we collect</h2>
      <p>
        No personal details. There are no accounts and no advertising trackers. We count visits with Google Analytics to
        learn which pages and tools are useful: pages viewed, clicks, the kind of device and browser, and an approximate
        country. Google may set cookies for this.
      </p>
      <ul>
        <li>Advertising features, Google signals and ad personalisation are switched off.</li>
        <li>In the European Economic Area, the UK and Switzerland, analytics cookies stay off by default.</li>
        <li>If your browser sends Global Privacy Control or Do Not Track, analytics does not load at all.</li>
        <li>You can turn it off any time in <a href="/settings/">Settings</a>.</li>
      </ul>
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
      <h2>Ask AI buttons</h2>
      <p>
        “Ask AI” on a job opens ChatGPT or Claude with a question about that job, or copies it for another assistant. The
        question holds only the posting’s public details: title, company, location, level, skills and link. Nothing you saved or typed
        here is included. Once you are there, that company’s privacy policy applies, so leave your phone number, email and
        address out of anything you paste. We count which button is used, not which job.
      </p>
      <h2>Suggestions</h2>
      <p>
        When you use “Suggest a feature”, what you write and the page you were on are stored with our host, Cloudflare, so we
        can read them. Your name, email and IP address are not stored with it. To have a suggestion removed, message us on X
        with its wording.
      </p>
      <h2>Fonts and hosting</h2>
      <p>Fonts are served with the site, not from a third party. The hosting provider may keep standard server logs, such as IP addresses, for security.</p>
    </TextPage>
  );
}
