import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/seo";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/settings/", "/recent/", "/favorites/"] }],
    sitemap: absUrl("/sitemap.xml"),
  };
}
