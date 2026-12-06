"use client";

import { useEffect } from "react";
import { Star } from "lucide-react";
import { useFavoriteTools, useRecentTools } from "@/lib/prefs";

/** Star a tool; favourites are listed on /favorites/ and stay in this browser. */
export function FavButton({ slug }: { slug: string }) {
  const { isFav, toggle, loaded } = useFavoriteTools();
  const on = loaded && isFav(slug);
  return (
    <button type="button" className="fav-btn" aria-pressed={on} onClick={() => toggle(slug)}>
      <Star size={17} aria-hidden="true" />
      {on ? "In favorites" : "Add to favorites"}
    </button>
  );
}

/** Records the visit for /recent/. Renders nothing. */
export function TrackRecent({ slug }: { slug: string }) {
  const { push } = useRecentTools();
  useEffect(() => {
    push(slug);
  }, [slug, push]);
  return null;
}
