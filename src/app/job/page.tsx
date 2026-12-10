import type { Metadata } from "next";
import { SharedJob } from "@/components/jobs/SharedJob";
import { pageMeta } from "@/lib/seo";

/** Shared job links (/job/?id=...). One static page for every job, so it stays out of search results. */
export const metadata: Metadata = {
  ...pageMeta("/job/", {
    title: "A job shared with you",
    description: "Open the job, apply on the original posting and see more like it. Free, with no sign-up.",
    image: "job",
  }),
  robots: { index: false, follow: true },
};

export default function SharedJobPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>A job shared with you</h1>
          <p>Applying is free, and the button opens the original posting.</p>
        </div>
        <SharedJob />
      </div>
    </main>
  );
}
