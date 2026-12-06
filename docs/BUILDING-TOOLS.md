# Building a FirstJobKit tool

FirstJobKit is a free, static (Next.js 16 `output: "export"`) website of job-search tools for students
and new graduates worldwide, plus an entry-level job search. Every tool runs entirely in the browser:
no server, no account, nothing uploaded. Read this whole file before writing a tool.

## Where things go

- Page: `src/app/tools/<slug>/page.tsx` — a **server component** that exports `metadata` and renders
  `<ToolShell slug="<slug>">` with the client tool inside.
- Tool UI: `src/components/tools/<slug>/` — client components (`"use client"`), plus an optional
  `<slug>.module.css` for layout that the system classes do not cover.
- Pure logic (scoring, parsing, tax tables, question data): `src/lib/tools/<slug>/*.ts`, typed, no
  React, so it can be unit-tested. Shared text helpers you create go in `src/lib/text/`.
- The registry `src/lib/tools.ts` already lists every tool (slug, name, summary, group). **Read-only**
  for tool builders: do not rename slugs. If a name or summary must change, say so in your report.

```tsx
// src/app/tools/salary-converter/page.tsx
import type { Metadata } from "next";
import { ToolShell } from "@/components/tool/ToolShell";
import { SalaryConverter } from "@/components/tools/salary-converter/SalaryConverter";

export const metadata: Metadata = {
  title: "Salary converter",
  description: "Convert hourly, monthly and yearly pay, and internship stipends. Free, in your browser.",
};

export default function Page() {
  return (
    <ToolShell slug="salary-converter">
      <SalaryConverter />
    </ToolShell>
  );
}
```

## Files you must not edit

`src/app/globals.css`, `src/app/layout.tsx`, `src/styles/**`, `src/components/site/**`,
`src/components/tool/ToolShell.tsx`, `src/lib/site.ts`, `src/lib/tools.ts`, `src/lib/useLocalStorage.ts`,
`src/lib/jobs/**`, `package.json`, `pipeline/**`, `public/data/**`, other agents' tool folders.
Do not run `pnpm add`, `pnpm build`, `next dev` or `next build` (several engineers work in parallel;
builds collide). Check your work with `pnpm exec tsc --noEmit` and `pnpm exec eslint <your files>`.
Installed libraries you may use: `react`, `next`, `pdfjs-dist`, `@react-pdf/renderer`, `minisearch`.
Need another? Don't install it — write it yourself or list it in your report.

## The design system (one system, never a second one)

The site uses the taste-skill system (`src/styles/taste/system.css`, `cards.css`, `motion.css`) plus
Tailwind **utilities** mapped to the same tokens (no Tailwind preflight). Use, in this order:

1. System classes: `.wrap`, `.grid` + `.span-1…12` / `.start-N` (12 columns, 24px gutter), `.btn
   .btn--primary` / `.btn .btn--secondary` (44px; exactly ONE primary per view — the main action of
   that tool), `.btn-row`, `.link`, `.card` (one card recipe), `.muted`, `.t-label`, `.t-small`,
   `.t-card`, `.faq`.
2. App classes from globals.css: `.tool-panel` (a bordered panel), `.tool-panel--surface` (a filled
   panel), `.field` + `label` + `.input` / `.select` / `.textarea` (48px fields, 13px labels, 16px
   text), `.chip` with `aria-pressed`, `.tag`, `.tag--ok|warn|bad`, `.num` (tabular figures), `.mono`.
3. Tailwind utilities for layout only: `flex`, `grid`, `gap-*`, `grid-cols-*`, `md:`/`lg:` breakpoints,
   `items-*`, `justify-*`, `w-full`, `hidden`. Colours via the mapped tokens only: `text-ink`,
   `text-muted`, `bg-surface`, `bg-bg`, `border-line`, `text-ok|warn|bad`, `rounded-lg|md|sm`.
   **Never** raw hex colours, Tailwind palette colours (`blue-500`), shadows, gradients, or new fonts.

Tokens if you write a CSS module: `var(--ink)`, `var(--muted)`, `var(--bg)`, `var(--surface)`,
`var(--line)`, `var(--action)`, `var(--ok|warn|bad)`, spacing `var(--s-1…10)` (4, 8, 12, 16, 24, 32,
48, 64, 96, 128), radii `var(--r-sm|md|lg)`, type `var(--t-label|small|body|lead|card|h3|h2)`,
`var(--font-mono)`.

Rules from the design system that apply to tools:
- Sentence case everywhere; no ALL CAPS labels, no exclamation marks, no emoji in UI.
- Text people read is 16px+; 13px only for labels and meta. Never below 13px.
- Buttons: a verb plus what you get ("Download PDF", "Copy message", "Add application"). Never
  "Submit", "Click here", "Learn more".
- Headings name things ("Missing keywords", "Your stories"), never questions or slogans.
- No filler words (seamless, powerful, unlock, supercharge, effortless, next-generation).
- Highlight by contrast and weight, not colour; colour only for state (ok/warn/bad).
- Every interactive element answers the pointer (system/motion CSS does buttons, links and `.card`
  hover; give custom controls a visible hover and focus state using tokens).
- Inside an app page **never** put a `<section>` as a direct child of `<main>` (the home page's
  full-screen section rule would apply). ToolShell already wraps you in `main > .wrap`.

## Behaviour every tool must have

- **Private and local:** persist user work with `useLocalStorage(key, initial)` from
  `@/lib/useLocalStorage` (keys like `"tracker:v1"`). Respect its `loaded` flag (render a calm
  skeleton or the defaults until loaded). Never call any network API, analytics or AI service.
- **Useful at once:** a good empty state with an example the user can load ("Try an example" as a
  secondary button) — real-looking but clearly the user's to replace. Never lorem ipsum.
- **Export what they made:** copy buttons (`copyText`), downloads (`downloadFile`) as TXT/CSV/JSON/PDF
  where it makes sense. Show "Copied" feedback inline for ~2s, never `alert()`.
- **Honest:** no invented statistics, success rates or "recruiters say" claims. Tax and pay numbers
  are labelled as estimates with the tax year and their official source names in a short note.
- **Global:** students worldwide (US, UK, EU, India, Canada, Australia, Singapore, …). Use neutral
  wording ("resume (CV)"), handle currencies with `Intl.NumberFormat`, avoid US-only assumptions.
- **Accessible:** labels on every field, `aria-live="polite"` on changing results, keyboard usable,
  visible focus, works at 390px wide (stack to one column), print-friendly where relevant.
- **Static-export safe:** no `cookies()`, `headers()`, server actions, route handlers, or dynamic
  routes without `generateStaticParams`. Access `window`/`localStorage` only inside effects/handlers.
  Lazy-load heavy libraries (`pdfjs-dist`, `@react-pdf/renderer`) with dynamic `import()` on use.
- **TypeScript strict**, no `any` unless unavoidable; small, readable components.

## Quality bar

Each tool should be the best free version of itself on the web: fast, focused, no clutter, smart
defaults, clear results. Think about what a nervous first-time job seeker needs to see first.
