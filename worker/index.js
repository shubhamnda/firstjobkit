/**
 * The site is plain files. This Worker runs only for /api/ (see run_worker_first in wrangler.jsonc)
 * and holds the suggestion box:
 *   POST   /api/suggest/        anyone: { text, page }
 *   GET    /api/suggest/        the owner: every suggestion, newest first
 *   DELETE /api/suggest/?id=12  the owner: remove one
 * The owner sends the SUGGEST_KEY secret as a Bearer token; /inbox/ does that.
 * The trailing slash matters: the zone redirects paths without one, which turns a POST into a GET.
 */
import { DurableObject } from "cloudflare:workers";
import { limiter, readSuggestion, sameSite } from "./suggest.js";

const KEEP = 5000;
const json = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

/** One small SQLite database for the whole site. */
export class SuggestionInbox extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS suggestion (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, page TEXT NOT NULL, text TEXT NOT NULL)");
    this.allow = limiter();
  }
  add(text, page, from) {
    if (!this.allow(from, Date.now())) return false;
    this.sql.exec("INSERT INTO suggestion (at, page, text) VALUES (?, ?, ?)", new Date().toISOString(), page, text);
    this.sql.exec("DELETE FROM suggestion WHERE id <= (SELECT MAX(id) FROM suggestion) - ?", KEEP);
    return true;
  }
  list() {
    return this.sql.exec("SELECT id, at, page, text FROM suggestion ORDER BY id DESC").toArray();
  }
  remove(id) {
    this.sql.exec("DELETE FROM suggestion WHERE id = ?", id);
  }
}

async function isOwner(request, env) {
  if (!env.SUGGEST_KEY) return false;
  const hash = (x) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(x));
  const [given, real] = await Promise.all([hash(request.headers.get("Authorization") ?? ""), hash(`Bearer ${env.SUGGEST_KEY}`)]);
  return crypto.subtle.timingSafeEqual(given, real);
}

async function suggest(request, env, url) {
  const inbox = env.SUGGESTIONS.getByName("inbox");
  if (request.method === "POST") {
    if (!sameSite(request.headers.get("Origin") ?? "", request.url)) return json({ error: "Please use the form on the site." }, 403);
    if (Number(request.headers.get("Content-Length") ?? 0) > 8000) return json({ error: "That is too long." }, 413);
    const s = readSuggestion(await request.json().catch(() => null));
    if ("ignore" in s) return json({ ok: true });
    if ("error" in s) return json(s, 400);
    const ok = await inbox.add(s.text, s.page, request.headers.get("CF-Connecting-IP") ?? "");
    return ok ? json({ ok: true }) : json({ error: "Too many suggestions right now. Please try again in an hour." }, 429);
  }
  if (request.method === "GET" || request.method === "DELETE") {
    if (!(await isOwner(request, env))) return json({ error: "Wrong password." }, 401);
    if (request.method === "GET") return json({ suggestions: await inbox.list() });
    const id = Number(url.searchParams.get("id"));
    if (!Number.isSafeInteger(id) || id < 1) return json({ error: "Which one?" }, 400);
    await inbox.remove(id);
    return json({ ok: true });
  }
  return json({ error: "Not allowed." }, 405);
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/suggest/") {
      try {
        return await suggest(request, env, url);
      } catch (e) {
        console.error(e);
        return json({ error: "Something went wrong on our side. Please try again." }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
export default worker;
