import type { MetadataRoute } from "next";
import { SITE, withBase } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name}: free job search tools`,
    short_name: SITE.name,
    description: SITE.description,
    start_url: withBase("/"),
    scope: withBase("/"),
    display: "standalone",
    background_color: "#111215",
    theme_color: "#111215",
    categories: ["business", "education", "productivity"],
    icons: [
      { src: withBase("/icon.svg"), sizes: "any", type: "image/svg+xml" },
      { src: withBase("/og/icon-192.png"), sizes: "192x192", type: "image/png" },
      { src: withBase("/og/icon-512.png"), sizes: "512x512", type: "image/png" },
      { src: withBase("/og/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
