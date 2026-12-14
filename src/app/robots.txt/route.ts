import { absUrl } from "@/lib/seo";

export const dynamic = "force-static";

/**
 * robots.txt, written out by hand so it can carry a Content-Signal line (search and AI answers may
 * use the pages; no preference stated on training). Private pages of the browser app are kept out.
 */
export function GET() {
  const body = [
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes",
    "Allow: /",
    "Disallow: /settings/",
    "Disallow: /recent/",
    "Disallow: /favorites/",
    "",
    `Sitemap: ${absUrl("/sitemap.xml")}`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
