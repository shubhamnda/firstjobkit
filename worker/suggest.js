/**
 * The rules of the suggestion box, apart from Cloudflare so they can be tested with plain Node.
 * A suggestion is the text and the page it was sent from. No name, email, cookie or IP address is kept.
 */
export const MAX_TEXT = 1000;
export const MIN_TEXT = 5;

/** @param {unknown} body @returns {{ text: string, page: string } | { error: string } | { ignore: true }} */
export function readSuggestion(body) {
  if (!body || typeof body !== "object") return { error: "Nothing was sent." };
  const b = /** @type {Record<string, unknown>} */ (body);
  // a field people never see: only a form-filling bot writes in it
  if (b.website) return { ignore: true };
  const text = typeof b.text === "string" ? b.text.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "").replace(/\n{3,}/g, "\n\n").trim() : "";
  if (text.length < MIN_TEXT) return { error: "Please write a few words about what is missing." };
  if (text.length > MAX_TEXT) return { error: `Please keep it under ${MAX_TEXT} characters.` };
  const page = typeof b.page === "string" && /^\/[a-z0-9/-]{0,100}$/i.test(b.page) ? b.page : "/";
  return { text, page };
}

/** Sends from other websites are refused. Requests without an Origin (not a browser) are too. */
export function sameSite(origin, url) {
  try {
    return new URL(origin).host === new URL(url).host;
  } catch {
    return false;
  }
}

/** Counts in memory only: gone when the Worker sleeps. Generous per address, as whole colleges share one. */
export function limiter({ perKey = 20, total = 400, windowMs = 3_600_000 } = {}) {
  let start = 0;
  let all = 0;
  let seen = new Map();
  return (key, now) => {
    if (now - start > windowMs) {
      start = now;
      all = 0;
      seen = new Map();
    }
    const n = (seen.get(key) ?? 0) + 1;
    if (n > perKey || all >= total) return false;
    seen.set(key, n);
    all++;
    return true;
  };
}
