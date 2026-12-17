import type { Metadata } from "next";
import { SettingsView } from "@/components/you/SettingsView";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = { ...pageMeta("/settings/", { title: "Settings", description: "Pick a theme, download or restore a backup of everything FirstJobKit saved in your browser, or clear it." }), robots: { index: false, follow: true } };

export default function SettingsPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>Settings</h1>
          <p>Pick a theme, back up your work, or clear it from this browser.</p>
        </div>
        <SettingsView />
      </div>
    </main>
  );
}
