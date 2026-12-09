"use client";

import Link from "next/link";
import { useId, useMemo } from "react";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import {
  FORMATS,
  TIER_NAME,
  type EmailGuess,
  type Tier,
  coldEmail,
  detectFormat,
  guessEmails,
  parseDomain,
  parseName,
  preferFormats,
} from "@/lib/tools/email-pattern/patterns";
import { useLocalStorage } from "@/lib/useLocalStorage";
import s from "./email-pattern.module.css";

interface State {
  first: string;
  middle: string;
  last: string;
  domain: string;
  knownEmail: string;
  knownFirst: string;
  knownLast: string;
  yourName: string;
  yourLine: string;
  role: string;
  company: string;
}

const INITIAL: State = {
  first: "",
  middle: "",
  last: "",
  domain: "",
  knownEmail: "",
  knownFirst: "",
  knownLast: "",
  yourName: "",
  yourLine: "",
  role: "",
  company: "",
};

const EXAMPLE: State = {
  first: "Priya",
  middle: "",
  last: "Venkataraman",
  domain: "https://www.kestrel-labs.example/careers",
  knownEmail: "rahul.mehta@kestrel-labs.example",
  knownFirst: "Rahul",
  knownLast: "Mehta",
  yourName: "Aisha Rahman",
  yourLine: "a final-year computer science student at Anna University",
  role: "Data Analyst",
  company: "Kestrel Labs",
};

const TIERS: Tier[] = ["common", "also", "less"];
const formatLabel = (id: string) => FORMATS.find((f) => f.id === id)?.label ?? id;

/** "kestrel-labs.example" -> "Kestrel Labs", a placeholder for the company name. */
function companyFromDomain(domain: string): string {
  const base = domain.split(".")[0] ?? "";
  return base
    .split(/[-_]/)
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
    .join(" ");
}

export function EmailPattern() {
  const [raw, setState] = useLocalStorage<State>("email-pattern:v1", INITIAL);
  const v: State = { ...INITIAL, ...raw };
  const set = <K extends keyof State>(k: K, val: State[K]) => setState((prev) => ({ ...INITIAL, ...prev, [k]: val }));
  const ids = useId();

  const domain = useMemo(() => (v.domain.trim() ? parseDomain(v.domain) : null), [v.domain]);
  const name = useMemo(() => parseName(v.first, v.last, v.middle), [v.first, v.last, v.middle]);
  const known = useMemo(
    () => (v.knownEmail.trim() && (v.knownFirst.trim() || v.knownLast.trim()) ? detectFormat(v.knownEmail, v.knownFirst, v.knownLast) : null),
    [v.knownEmail, v.knownFirst, v.knownLast],
  );
  // a known address can also supply the domain
  const usedDomain = domain?.ok ? domain.domain : !v.domain.trim() && known?.domain ? known.domain : null;
  const result = useMemo(() => (usedDomain ? guessEmails(name, usedDomain) : null), [name, usedDomain]);
  const guesses = result ? preferFormats(result.guesses, known?.formats ?? []) : [];
  const knownSet = new Set(known?.formats ?? []);
  const top = guesses[0];
  const fieldErr = (f: "first" | "middle" | "last") => name.errors.find((e) => e.field === f)?.message;

  const company = v.company.trim() || (usedDomain ? companyFromDomain(usedDomain) : "");
  const email = coldEmail({ theirFirst: v.first, yourName: v.yourName, yourLine: v.yourLine, role: v.role, company });

  const allText = guesses.map((g) => g.email).join("\n");

  return (
    <div className={`${w.layout} ${w.layoutNarrowLeft}`}>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Name and company" className={w.stackLg}>
        <div className="tool-panel tool-panel--surface">
          <div className={w.stack}>
            <div className={w.head}>
              <h2 className="t-card">Person and company</h2>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setState(EXAMPLE)}>
                Try an example
              </button>
            </div>
            <div className={w.row2}>
              <div className="field">
                <label htmlFor={`${ids}-first`}>First name</label>
                <input id={`${ids}-first`} className="input" value={v.first} autoComplete="off" onChange={(e) => set("first", e.target.value)} aria-describedby={fieldErr("first") ? `${ids}-first-err` : undefined} />
                {fieldErr("first") && (
                  <p id={`${ids}-first-err`} className={s.err}>
                    {fieldErr("first")}
                  </p>
                )}
              </div>
              <div className="field">
                <label htmlFor={`${ids}-last`}>Last name</label>
                <input id={`${ids}-last`} className="input" value={v.last} autoComplete="off" onChange={(e) => set("last", e.target.value)} aria-describedby={fieldErr("last") ? `${ids}-last-err` : undefined} />
                {fieldErr("last") && (
                  <p id={`${ids}-last-err`} className={s.err}>
                    {fieldErr("last")}
                  </p>
                )}
              </div>
            </div>
            <div className="field">
              <label htmlFor={`${ids}-middle`}>
                Middle name or initial <span className="muted">(optional)</span>
              </label>
              <input id={`${ids}-middle`} className="input" value={v.middle} autoComplete="off" onChange={(e) => set("middle", e.target.value)} />
              {fieldErr("middle") && <p className={s.err}>{fieldErr("middle")}</p>}
            </div>
            <div className="field">
              <label htmlFor={`${ids}-domain`}>Company website or email domain</label>
              <input
                id={`${ids}-domain`}
                className="input"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={v.domain}
                placeholder="company.com"
                onChange={(e) => set("domain", e.target.value)}
                aria-describedby={`${ids}-domain-hint${domain && !domain.ok ? ` ${ids}-domain-err` : ""}`}
                aria-invalid={domain && !domain.ok ? true : undefined}
              />
              {domain && !domain.ok && (
                <p id={`${ids}-domain-err`} className={s.err}>
                  {domain.error}
                </p>
              )}
              {domain?.warning && <p className={s.warn}>{domain.warning}</p>}
              {domain?.ok && domain.note && <p className={w.hint}>{domain.note}</p>}
              <p id={`${ids}-domain-hint`} className={w.hint}>
                A link to their site, company.com, or any address at the company. Initials and accents in names are handled for you.
              </p>
            </div>
          </div>
        </div>

        <div className="tool-panel">
          <div className={w.stack}>
            <h2 className="t-card">One real address you know (optional)</h2>
            <p className={w.hint}>
              An address from the company’s website, a press release or a colleague’s email signature shows the format the company uses. The list then puts that format first.
            </p>
            <div className="field">
              <label htmlFor={`${ids}-known`}>Known address</label>
              <input id={`${ids}-known`} className="input" type="email" autoComplete="off" spellCheck={false} value={v.knownEmail} placeholder="someone@company.com" onChange={(e) => set("knownEmail", e.target.value)} />
            </div>
            <div className={w.row2}>
              <div className="field">
                <label htmlFor={`${ids}-kfirst`}>Their first name</label>
                <input id={`${ids}-kfirst`} className="input" autoComplete="off" value={v.knownFirst} onChange={(e) => set("knownFirst", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={`${ids}-klast`}>Their last name</label>
                <input id={`${ids}-klast`} className="input" autoComplete="off" value={v.knownLast} onChange={(e) => set("knownLast", e.target.value)} />
              </div>
            </div>
          </div>
        </div>
      </form>

      <section aria-labelledby={`${ids}-res-h`} className={w.stackLg}>
        <h2 id={`${ids}-res-h`} className="t-h3">
          Likely addresses
        </h2>
        <div className="tool-panel tool-panel--surface">
          <p>
            <strong>These are guesses, not checked addresses.</strong> This page does not connect to the internet, so it cannot tell whether any address exists. It lists the formats companies
            commonly use, most common first.
          </p>
        </div>

        <div aria-live="polite" className={w.stackLg}>
          {!usedDomain || !guesses.length ? (
            <div className="tool-panel">
              <p>{!v.first.trim() && !v.last.trim() ? "Enter a name and the company’s website to see the likely email formats." : !usedDomain ? "Enter the company’s website or email domain." : "Enter a first or last name in Latin letters."}</p>
            </div>
          ) : (
            <>
              {known && (
                <p className={w.hint}>
                  {known.formats.length ? (
                    <>
                      <span className="tag tag--ok">Format found</span> The known address uses <span className="mono">{known.formats.map(formatLabel).join(" or ")}</span>.
                      {known.domain && known.domain !== usedDomain && ` Note: it is at ${known.domain}, not ${usedDomain}. Check which domain the company uses for email.`}
                    </>
                  ) : (
                    "The known address does not match a common format for that name. Check the spelling, or follow its pattern by hand."
                  )}
                </p>
              )}
              {top && (
                <div className={`tool-panel ${s.top}`}>
                  <span className="t-label">{knownSet.has(top.format) ? "Start with (matches the known address)" : "Start with"}</span>
                  <p className={s.topEmail} id={`${ids}-top`}>
                    {top.email}
                  </p>
                  <div className="btn-row">
                    <CopyButton text={top.email} label="Copy address" className="btn btn--primary" describedBy={`${ids}-top`} />
                    <CopyButton text={allText} label={`Copy all ${guesses.length} addresses`} />
                  </div>
                  <p className={w.hint}>Send to one address. If it bounces, try the next one. Sending the same email to many guesses looks like spam.</p>
                </div>
              )}
              {result!.notes.map((n) => (
                <p key={n} className={w.hint}>
                  {n}
                </p>
              ))}
              {TIERS.map((t) => {
                const gs = guesses.slice(1).filter((g) => g.tier === t);
                return gs.length ? <GuessList key={t} title={TIER_NAME[t]} guesses={gs} known={knownSet} ids={ids} /> : null;
              })}
              {result!.variants.length > 0 && (
                <GuessList title="Other spellings of the name" guesses={result!.variants} known={knownSet} ids={ids} hint="For hyphenated or multi-part names, some companies keep the hyphen or use one part." />
              )}
            </>
          )}
        </div>

        <div className="tool-panel">
          <div className={w.stack}>
            <h3 className="t-card">How to find the real format</h3>
            <ul className={s.tips}>
              <li>Look on the company’s website: contact, press and team pages, and blog posts often show a real address.</li>
              <li>Press releases and news articles list a media contact at the company. Its format is usually the same for everyone.</li>
              <li>If you know anyone who works there, or have had an email from the company, use that address above.</li>
              <li>Some companies use a different domain for email than for their website, such as a parent company’s domain.</li>
              <li>When you cannot confirm the address, a LinkedIn message or the contact named in the job post is often the better route.</li>
            </ul>
          </div>
        </div>

        <div className="tool-panel">
          <div className={w.stack}>
            <div className={w.head}>
              <h3 className="t-card">A short first email</h3>
            </div>
            <div className={w.row2}>
              <div className="field">
                <label htmlFor={`${ids}-you`}>Your name</label>
                <input id={`${ids}-you`} className="input" autoComplete="name" value={v.yourName} onChange={(e) => set("yourName", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={`${ids}-role`}>Role or team</label>
                <input id={`${ids}-role`} className="input" value={v.role} placeholder="e.g. Data Analyst" onChange={(e) => set("role", e.target.value)} />
              </div>
            </div>
            <div className={w.row2}>
              <div className="field">
                <label htmlFor={`${ids}-line`}>You, in one line</label>
                <input id={`${ids}-line`} className="input" value={v.yourLine} placeholder="e.g. a final-year commerce student at Christ University" onChange={(e) => set("yourLine", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor={`${ids}-company`}>Company name</label>
                <input id={`${ids}-company`} className="input" value={v.company} placeholder={usedDomain ? companyFromDomain(usedDomain) : "e.g. Kestrel Labs"} onChange={(e) => set("company", e.target.value)} />
              </div>
            </div>
            <p className={w.subject}>
              <span className="muted">Subject: </span>
              {email.subject}
            </p>
            <pre className={w.output} tabIndex={0} aria-label="Email text">
              {email.body}
            </pre>
            <div className="btn-row">
              <CopyButton text={email.body} label="Copy email" />
              <CopyButton text={email.subject} label="Copy subject" />
            </div>
            <p className={w.hint}>
              Replace anything in [brackets]. For referral requests and other messages, use{" "}
              <Link className="link" href="/tools/outreach-messages/">
                referral and cold messages
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function GuessList({ title, guesses, known, ids, hint }: { title: string; guesses: EmailGuess[]; known: Set<string>; ids: string; hint?: string }) {
  return (
    <div className={w.stackSm}>
      <h3 className="t-card">{title}</h3>
      {hint && <p className={w.hint}>{hint}</p>}
      <ul className={s.list}>
        {guesses.map((g) => {
          const id = `${ids}-${g.email.replace(/[^a-z0-9]/g, "-")}`;
          return (
            <li key={g.email} className={s.row}>
              <span>
                <span id={id} className={`${s.email} ${known.has(g.format) ? s.known : ""}`}>
                  {g.email}
                </span>
                <span className={s.meta}>
                  {g.formatLabel}
                  {known.has(g.format) ? " · matches the known address" : ""}
                  {g.hint ? ` · ${g.hint}` : ""}
                </span>
              </span>
              <CopyButton text={g.email} label="Copy" className="btn btn--secondary btn--sm" describedBy={id} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
