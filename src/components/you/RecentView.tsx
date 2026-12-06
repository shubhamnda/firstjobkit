"use client";

import Link from "next/link";
import { useRecentTools } from "@/lib/prefs";
import { ToolList } from "./ToolList";

export function RecentView() {
  const { recent, clear, loaded } = useRecentTools();
  if (!loaded) return null;
  if (recent.length === 0)
    return (
      <div className="tool-panel">
        <p>No tools opened yet. <Link href="/tools/" className="link">Browse all tools</Link></p>
      </div>
    );
  return (
    <div style={{ display: "grid", gap: 20 }}>
      <ToolList slugs={recent} />
      <div>
        <button type="button" className="btn btn--secondary btn--sm" onClick={clear}>Clear history</button>
      </div>
    </div>
  );
}
