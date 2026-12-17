import { ImageResponse } from "next/og";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { SEGMENTS, segmentBySlug } from "@/lib/jobs/segments";
import { SITE } from "@/lib/site";
import { GROUPS, TOOLS, toolBySlug } from "@/lib/tools";
import { TOOL_SEO_TITLE } from "@/lib/seo";

/**
 * Share cards (1200x630) and app icons, drawn at build time and written out as .png files:
 * /og/home.png, /og/job.png (shared job links), /og/<tool>.png, /og/jobs-<segment>.png, /og/guide-<slug>.png,
 * /og/icon-180|192|512.png.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

const ICONS = [180, 192, 512];

/* Bricolage Grotesque ExtraBold (OFL), fetched once at build as TTF; the default font is the fallback. */
const fontData: Promise<ArrayBuffer | null> = (async () => {
  try {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@800", { headers: { "User-Agent": "Mozilla/4.0" } })).text();
    const url = css.match(/url\((https:[^)]+\.ttf)\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
})();

async function fonts() {
  const data = await fontData;
  return data ? [{ name: "Bricolage", data, weight: 800 as const, style: "normal" as const }] : [];
}

export function generateStaticParams() {
  return [
    { file: "home.png" },
    { file: "job.png" },
    ...TOOLS.map((t) => ({ file: `${t.slug}.png` })),
    ...SEGMENTS.map((s) => ({ file: `jobs-${s.slug}.png` })),
    ...GUIDES.map((g) => ({ file: `guide-${g.slug}.png` })),
    ...ICONS.map((n) => ({ file: `icon-${n}.png` })),
  ];
}

const INK = "#14161a";
const LIME = "#d4f25a";
const SOFT = "#e5f89a";
const CORAL = "#ff6a4d";
const COBALT = "#2643e9";

function Mark({ size }: { size: number }) {
  const u = size / 32;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2 * u, width: size, height: size }}>
      <div style={{ width: 8 * u, height: 12 * u, borderRadius: 3 * u, background: CORAL }} />
      <div style={{ width: 8 * u, height: 19 * u, borderRadius: 3 * u, background: LIME }} />
      <div style={{ width: 8 * u, height: 27 * u, borderRadius: 3 * u, background: "#3d7bff" }} />
    </div>
  );
}

async function card(kicker: string, title: string, line: string) {
  const f = await fonts();
  const display = f.length ? "Bricolage" : "sans-serif";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: LIME, padding: 64, position: "relative", fontFamily: "sans-serif", color: INK }}>
        <div style={{ position: "absolute", right: -160, top: -220, width: 640, height: 640, borderRadius: 640, background: SOFT, display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", width: 72, height: 72, borderRadius: 18, background: INK, alignItems: "center", justifyContent: "center" }}>
            <Mark size={44} />
          </div>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, letterSpacing: -1, fontFamily: display }}>{SITE.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 1000 }}>
          <div style={{ display: "flex", fontSize: 30, color: COBALT, fontWeight: 700 }}>{kicker}</div>
          <div style={{ display: "flex", fontSize: title.length > 48 ? 64 : 80, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3, fontFamily: display }}>{title}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", padding: "14px 22px", borderRadius: 999, background: INK, color: "#fff", fontSize: 26, fontWeight: 700 }}>{line}</div>
          <div style={{ display: "flex", padding: "14px 22px", borderRadius: 999, background: "#ffffff", fontSize: 26, fontWeight: 700 }}>{new URL(SITE.url).host}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: f },
  );
}

function icon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: INK }}>
        <Mark size={Math.round(size * 0.62)} />
      </div>
    ),
    { width: size, height: size },
  );
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const key = file.replace(/\.png$/, "");
  const iconMatch = key.match(/^icon-(\d+)$/);
  if (iconMatch) return icon(Number(iconMatch[1]));
  if (key === "home") return card("Free · private · no sign-up", "Land your next job.", `Jobs updated daily + ${TOOLS.length} free tools`);
  if (key === "job") return card("Shared with you", "Take a look at this job.", "Free to apply · no sign-up");
  if (key.startsWith("jobs-")) {
    const seg = segmentBySlug(key.slice(5));
    if (seg) return card("Updated daily · free to apply", seg.name, "From company career pages");
  }
  if (key.startsWith("guide-")) {
    const g = guideBySlug(key.slice(6));
    if (g) return card(g.kicker ?? "Guide · free to read", g.shareTitle ?? g.title.split(":")[0], "Free · no sign-up");
  }
  const tool = toolBySlug(key);
  if (tool) {
    const group = GROUPS.find((g) => g.id === tool.group)?.name ?? "";
    return card(`${group} · free tool`, TOOL_SEO_TITLE[tool.slug]?.split(":")[0] ?? tool.name, "Runs in your browser · nothing uploaded");
  }
  return new Response("Not found", { status: 404 });
}
