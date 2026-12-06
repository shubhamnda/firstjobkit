"use client";

import Link from "next/link";
import { useFavoriteTools, useRecentTools } from "@/lib/prefs";
import { toolBySlug } from "@/lib/tools";
import { GROUP_COLOUR, IconTile, TOOL_ICON } from "@/components/shell/icons";
import s from "./home.module.css";

/** "Pick up where you left off": favourites, then recent tools. Hidden until there are some. */
export function RecentStrip() {
  const { recent, loaded } = useRecentTools();
  const { favs } = useFavoriteTools();
  const slugs = [...favs, ...recent.filter((r) => !favs.includes(r))].slice(0, 6);
  const tools = slugs.map(toolBySlug).filter((t) => t !== undefined);
  if (!loaded || tools.length === 0) return null;
  return (
    <section className={s.block} aria-labelledby="recent-h">
      <div className="section-title">
        <h2 id="recent-h">Pick up where you left off</h2>
        <Link href="/recent/">See history</Link>
      </div>
      <ul className={s.chipsRow}>
        {tools.map((t) => (
          <li key={t.slug}>
            <Link href={`/tools/${t.slug}/`} className={s.toolChip}>
              <IconTile icon={TOOL_ICON[t.slug]} colour={GROUP_COLOUR[t.group]} size={30} />
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
