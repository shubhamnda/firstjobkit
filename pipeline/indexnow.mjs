// Tell Bing (and the other IndexNow engines: Yandex, Seznam, Naver) about the pages that changed in
// this deploy. Bing's index also feeds ChatGPT search and Copilot.
// IndexNow is for added, changed or deleted URLs only: resending unchanged ones teaches the engines to
// ignore our pings. So each page's visible content (title, description and the text in <main>, not
// the asset hashes that change with every build) is fingerprinted, and compared with the fingerprints
// saved by the last successful ping. New or changed pages are sent, and so are pages that left the
// sitemap, so the engines recrawl them and see they are gone. With no saved state, everything is sent.
// The key is public by design: it is served at /<key>.txt so the engines can check we own the site.
// Usage: node pipeline/indexnow.mjs [out/sitemap.xml] [--dry-run]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const KEY = "ea04caa3d63f616adb1232e27a0e4152";
const STATE = "pipeline/.cache/indexnow.json";
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const sitemap = args.find((a) => !a.startsWith("--")) || "out/sitemap.xml";
const outDir = dirname(sitemap);
const site = (process.env.SITE_URL || "https://firstjobkit.site").replace(/\/$/, "");
const host = new URL(site).host;
const xml = readFileSync(sitemap, "utf8");
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => new URL(u).host === host);

if (!urls.length) {
  console.log("IndexNow: no URLs in the sitemap, nothing sent");
  process.exit(0);
}

// What a reader or a search engine would see change; null when the built page is missing.
function fingerprint(url) {
  const file = join(outDir, new URL(url).pathname, "index.html");
  if (!existsSync(file)) return null;
  const html = readFileSync(file, "utf8");
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const desc = html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i)?.[1] ?? "";
  const start = html.search(/<main[\s>]/i);
  const end = html.lastIndexOf("</main>");
  const body = (start >= 0 && end > start ? html.slice(start, end) : html)
    .replace(/<(script|style|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return createHash("sha256").update(`${title}\n${desc}\n${body}`).digest("hex").slice(0, 16);
}

let previous = null;
try {
  previous = JSON.parse(readFileSync(STATE, "utf8"));
} catch {
  console.log("IndexNow: no saved fingerprints, sending every URL once");
}

const current = Object.fromEntries(urls.map((u) => [u, fingerprint(u)]));
const changed = urls.filter((u) => !previous || current[u] === null || previous[u] !== current[u]);
const removed = previous ? Object.keys(previous).filter((u) => !(u in current) && new URL(u).host === host) : [];
const toSend = [...changed, ...removed];

console.log(`IndexNow: ${urls.length} URLs in the sitemap, ${changed.length} new or changed, ${removed.length} removed`);
if (!toSend.length) process.exit(0);
if (dryRun) {
  console.log(toSend.join("\n"));
  process.exit(0);
}

// one request takes up to 10,000 URLs
let ok = true;
for (let i = 0; i < toSend.length; i += 10000) {
  const urlList = toSend.slice(i, i + 10000);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${site}/${KEY}.txt`, urlList }),
  });
  // 200 and 202 both mean accepted; 202 while the key is still being checked
  console.log(`IndexNow: sent ${urlList.length} URLs, HTTP ${res.status} ${res.statusText}`);
  if (res.status >= 400) {
    ok = false;
    console.log(await res.text());
  }
}

// Save only after the engines accepted the list, so a failed ping is retried by the next deploy.
if (ok) {
  mkdirSync(dirname(STATE), { recursive: true });
  writeFileSync(STATE, JSON.stringify(Object.fromEntries(Object.entries(current).filter(([, fp]) => fp !== null))));
}
