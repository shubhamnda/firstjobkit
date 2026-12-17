import type { Metadata } from "next";
import { RecentView } from "@/components/you/RecentView";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = { ...pageMeta("/recent/", { title: "Recent tools", description: "The FirstJobKit tools you opened recently, newest first, kept in this browser only." }), robots: { index: false, follow: true } };

export default function RecentPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>Recent</h1>
          <p>The tools you opened lately, newest first. Kept in this browser only.</p>
        </div>
        <RecentView />
      </div>
    </main>
  );
}
