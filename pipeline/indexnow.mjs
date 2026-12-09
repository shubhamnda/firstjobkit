// Tell Bing (and the other IndexNow engines: Yandex, Seznam, Naver) about every URL in the built
// sitemap, after each deploy. Bing's index also feeds ChatGPT search and Copilot.
// The key is public by design: it is served at /<key>.txt so the engines can check we own the site.
// Usage: node pipeline/indexnow.mjs [out/sitemap.xml]
import { readFileSync } from "node:fs";

const KEY = "ea04caa3d63f616adb1232e27a0e4152";
const site = (process.env.SITE_URL || "https://firstjobkit.site").replace(/\/$/, "");
const host = new URL(site).host;
const xml = readFileSync(process.argv[2] || "out/sitemap.xml", "utf8");
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => new URL(u).host === host);

if (!urls.length) {
  console.log("IndexNow: no URLs in the sitemap, nothing sent");
  process.exit(0);
}

// one request takes up to 10,000 URLs
for (let i = 0; i < urls.length; i += 10000) {
  const urlList = urls.slice(i, i + 10000);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${site}/${KEY}.txt`, urlList }),
  });
  // 200 and 202 both mean accepted; 202 while the key is still being checked
  console.log(`IndexNow: sent ${urlList.length} URLs, HTTP ${res.status} ${res.statusText}`);
  if (res.status >= 400) console.log(await res.text());
}
