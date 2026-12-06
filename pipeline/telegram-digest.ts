/**
 * Optional daily Telegram digest: posts today's newest internships and new-grad
 * jobs to a channel/chat. Skips cleanly when TELEGRAM_BOT_TOKEN or
 * TELEGRAM_CHAT_ID is not set.
 *
 *   TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=... tsx pipeline/telegram-digest.ts [--dry-run]
 *
 * Reads the v2 search index in public/data with the site's own engine (a few files, not every job).
 * Jobs from feeds whose terms forbid passing them on (NO_REDISTRIBUTION) are left out.
 * Env: SITE_URL (link to the site in the footer), DIGEST_MAX (default 15).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createEngine, NotFoundError } from "../src/lib/jobs/engine";
import { EMPTY_FILTERS } from "../src/lib/jobs/filter";
import type { CompactJob, Level } from "../src/lib/jobs/schema";
import { NO_REDISTRIBUTION } from "./feeds";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = join(ROOT, "public", "data", "v2");
const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const dryRun = process.argv.includes("--dry-run");
const max = Number(process.env.DIGEST_MAX ?? 15);

if (!dryRun && (!token || !chatId)) {
  console.log("Telegram digest skipped: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID not set.");
  process.exit(0);
}
if (!existsSync(join(DATA, "index.json"))) {
  console.log("Telegram digest skipped: no public/data/v2/index.json.");
  process.exit(0);
}

async function main() {
  const engine = createEngine(async (path) => {
    try {
      return JSON.parse(readFileSync(join(DATA, path), "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new NotFoundError(path);
      throw e;
    }
  });
  const m = await engine.manifest();
  // "today" = the newest date present (crawl day), falling back one day so morning runs aren't empty
  const newest = m.dates[0]?.[0] ?? m.updatedAt.slice(0, 10);
  const cutoff = new Date(new Date(`${newest}T00:00:00Z`).getTime() - 86_400_000).toISOString().slice(0, 10);

  async function newestOf(lv: Level): Promise<{ list: CompactJob[]; total: number }> {
    const r = await engine.search("", { ...EMPTY_FILTERS, lv: [lv], noExp: true }, 0, 200);
    const list = r.jobs.filter((j) => j.d >= cutoff && !NO_REDISTRIBUTION.has(j.s));
    return { list, total: list.length };
  }
  const interns = (await newestOf("internship")).list;
  const grads = (await newestOf("new_grad")).list;

  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

  function section(title: string, list: CompactJob[]): string {
    if (!list.length) return "";
    const lines = list.slice(0, max).map((j) => {
      const where = j.l || (j.w === "remote" ? "Remote" : "");
      const extra = [where, j.v === "yes" ? "visa ✓" : ""].filter(Boolean).join(" · ");
      return `• <a href="${esc(j.u)}">${esc(j.t)}</a> — ${esc(j.c)}${extra ? ` (${esc(extra)})` : ""}`;
    });
    return `<b>${title}</b>\n${lines.join("\n")}`;
  }

  if (!interns.length && !grads.length) {
    console.log("Telegram digest: nothing new today.");
    return;
  }
  const site = process.env.SITE_URL;
  function build(n: number): string {
    return [
      `<b>FirstJobKit daily · ${newest}</b>`,
      `${interns.length} new internships · ${grads.length} new-grad roles · ${m.total.toLocaleString("en")} open jobs at every level`,
      section("Internships", interns.slice(0, n)),
      section("New grad roles", grads.slice(0, n)),
      site ? `More: ${esc(site)}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  // Telegram's limit is 4096 chars; drop items (never cut mid-tag) until it fits.
  let n = max;
  let text = build(n);
  while (text.length > 4000 && n > 1) text = build(--n);

  if (dryRun) {
    console.log(text);
    process.exit(0);
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!res.ok) {
    console.error(`Telegram API error ${res.status}: ${await res.text()}`);
    process.exit(1);
  }
  console.log(`Telegram digest sent (${interns.length} internships, ${grads.length} new grad).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
