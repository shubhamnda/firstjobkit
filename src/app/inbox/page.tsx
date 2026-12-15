import type { Metadata } from "next";
import { Inbox } from "@/components/site/Inbox";

// the owner's page: not linked from the site, not in the sitemap, and empty without the password
export const metadata: Metadata = { title: "Suggestions", robots: { index: false, follow: false } };

export default function InboxPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>Suggestions</h1>
        </div>
        <Inbox />
      </div>
    </main>
  );
}
