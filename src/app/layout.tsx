import type { Metadata, Viewport } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Bricolage_Grotesque, Caveat, DM_Mono, Instrument_Sans } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { JsonLd, siteJsonLd } from "@/components/seo/JsonLd";
import { BOOT_SCRIPT } from "@/lib/prefs";
import { analyticsScript } from "@/lib/analytics";
import { SITE, withBase } from "@/lib/site";
import type { JobsMeta } from "@/lib/jobs/schema";
import "./globals.css";

const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument", axes: ["wdth"], display: "swap" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", axes: ["opsz", "wdth"], display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap", preload: false });
const dmMono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-dm-mono", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: free job search and job search tools`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: ["find jobs for free", "job search", "jobs", "remote jobs", "internships", "entry level jobs", "fresher jobs", "free resume builder", "ATS resume checker", "interview questions", "salary calculator", "job scam checker"],
  icons: { icon: [{ url: withBase("/icon.svg"), type: "image/svg+xml" }], apple: [{ url: withBase("/og/icon-180.png"), sizes: "180x180" }] },
  manifest: withBase("/manifest.webmanifest"),
  formatDetection: { telephone: false, email: false, address: false },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f5f1",
};

async function jobsTotal(): Promise<number | null> {
  try {
    const meta = JSON.parse(await readFile(path.join(process.cwd(), "public", "data", "meta.json"), "utf8")) as JobsMeta;
    return meta.total;
  } catch {
    return null;
  }
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const total = await jobsTotal();
  return (
    <html
      lang="en"
      data-theme="light"
      data-radius="round"
      data-buttons="pill"
      suppressHydrationWarning
      className={`${instrument.variable} ${bricolage.variable} ${caveat.variable} ${dmMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <JsonLd data={siteJsonLd()} />
        {SITE.analyticsId && <script dangerouslySetInnerHTML={{ __html: analyticsScript(SITE.analyticsId) }} />}
      </head>
      <body>
        <AppShell jobsTotal={total}>{children}</AppShell>
      </body>
    </html>
  );
}
