import type { Metadata } from "next";
import { FavoritesView } from "@/components/you/FavoritesView";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = { ...pageMeta("/favorites/", { title: "Favorites", description: "Your starred FirstJobKit tools and saved jobs in one place, kept in this browser only." }), robots: { index: false, follow: true } };

export default function FavoritesPage() {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>Favorites</h1>
          <p>Starred tools and saved jobs, kept in this browser only.</p>
        </div>
        <FavoritesView />
      </div>
    </main>
  );
}
