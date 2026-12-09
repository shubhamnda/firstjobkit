"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useDeferredValue, useId, useMemo } from "react";
import { CopyButton } from "@/components/tools/cover-letter/CopyButton";
import w from "@/components/tools/cover-letter/writer.module.css";
import { plural } from "@/lib/text/count";
import {
  CATEGORY_NAME,
  GROUP_NAME,
  MAX_POSTS,
  MIN_POSTS,
  type CompareResult,
  type CompareTerm,
  type Group,
  type PostInput,
  comparePosts,
  postLabel,
  sharedToCsv,
  sharedToList,
  sharedToText,
} from "@/lib/tools/jd-keywords/compare";
import { SAMPLE_POSTS, SAMPLE_RESUME } from "@/lib/tools/jd-keywords/sample";
import { downloadFile, useLocalStorage } from "@/lib/useLocalStorage";
import s from "./jd-keywords.module.css";

interface State {
  posts: PostInput[];
  resume: string;
}

const EMPTY_POST: PostInput = { label: "", text: "" };
const INITIAL: State = { posts: [EMPTY_POST, EMPTY_POST], resume: "" };
const SHARED_GROUPS: Group[] = ["all", "most", "some"];
/** keep long "only one post" lists readable */
const ONLY_LIMIT = 30;

const typeName = (t: CompareTerm) => (t.kind === "skill" && t.category ? CATEGORY_NAME[t.category] : "Phrase");

export function JdKeywords() {
  const [raw, setState, loaded] = useLocalStorage<State>("jd-keywords:v1", INITIAL);
  const state: State = { ...INITIAL, ...raw, posts: raw.posts?.length ? raw.posts : INITIAL.posts };
  const ids = useId();

  // the store returns the same object until something changes, so the comparison reruns only on edits
  const deferred = useDeferredValue(raw);
  const filled = (deferred.posts ?? []).filter((p) => p.text.trim()).length;
  const result = useMemo(
    () => (filled >= MIN_POSTS ? comparePosts(deferred.posts, deferred.resume ?? "") : null),
    [deferred, filled],
  );

  const setPost = (i: number, patch: Partial<PostInput>) =>
    setState((prev) => {
      const posts = [...(prev.posts?.length ? prev.posts : INITIAL.posts)];
      posts[i] = { ...posts[i], ...patch };
      return { ...INITIAL, ...prev, posts };
    });
  const addPost = () => setState((prev) => ({ ...INITIAL, ...prev, posts: [...(prev.posts ?? []), EMPTY_POST].slice(0, MAX_POSTS) }));
  const removePost = (i: number) =>
    setState((prev) => {
      const posts = (prev.posts ?? []).filter((_, k) => k !== i);
      while (posts.length < MIN_POSTS) posts.push(EMPTY_POST);
      return { ...INITIAL, ...prev, posts };
    });
  const hasInput = state.posts.some((p) => p.text.trim() || p.label.trim()) || !!state.resume.trim();

  return (
    <>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Job posts to compare" className={w.stackLg}>
        <div className={w.head}>
          <h2 className="t-h3">Job posts</h2>
          <div className="btn-row">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setState({ posts: SAMPLE_POSTS, resume: SAMPLE_RESUME })}>
              Try an example
            </button>
            {hasInput && (
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setState(INITIAL)}>
                Clear all
              </button>
            )}
          </div>
        </div>
        <p className={w.hint}>Paste two to six posts for the same kind of role. Labels are optional; the company name helps you read the table.</p>

        <div className={s.posts}>
          {state.posts.map((p, i) => (
            <div key={i} className={`tool-panel ${s.post}`} role="group" aria-labelledby={`${ids}-h-${i}`}>
              <div className={s.postHead}>
                <h3 id={`${ids}-h-${i}`} className="t-card">
                  {postLabel(p, i)}
                </h3>
                {state.posts.length > MIN_POSTS && (
                  <button type="button" className={w.textBtn} onClick={() => removePost(i)} aria-label={`Remove ${postLabel(p, i)}`}>
                    Remove
                  </button>
                )}
              </div>
              <div className="field">
                <label htmlFor={`${ids}-label-${i}`}>
                  Label <span className="muted">(optional)</span>
                </label>
                <input id={`${ids}-label-${i}`} className="input" value={p.label} placeholder="Company or role" maxLength={60} onChange={(e) => setPost(i, { label: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor={`${ids}-text-${i}`}>Job post</label>
                <textarea
                  id={`${ids}-text-${i}`}
                  className={`textarea ${s.postText}`}
                  value={p.text}
                  placeholder="Paste the full job post: title, duties and requirements."
                  onChange={(e) => setPost(i, { text: e.target.value })}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={addPost} disabled={state.posts.length >= MAX_POSTS}>
            {state.posts.length >= MAX_POSTS ? `Up to ${MAX_POSTS} posts` : "Add another post"}
          </button>
        </div>

        <div className="tool-panel tool-panel--surface">
          <div className="field">
            <label htmlFor={`${ids}-resume`}>
              Your resume (CV) <span className="muted">(optional)</span>
            </label>
            <textarea
              id={`${ids}-resume`}
              className={`textarea ${s.resumeText}`}
              value={state.resume}
              placeholder="Paste the text of your resume to see which shared keywords it already has."
              aria-describedby={`${ids}-resume-hint`}
              onChange={(e) => setState((prev) => ({ ...INITIAL, ...prev, resume: e.target.value }))}
            />
            <p id={`${ids}-resume-hint`} className={w.hint}>
              Everything stays in this browser. The posts and resume are saved here so you can come back to them.
            </p>
          </div>
        </div>
      </form>

      <section aria-labelledby={`${ids}-res-h`} className={w.stackLg}>
        <h2 id={`${ids}-res-h`} className="t-h3">
          Shared keywords
        </h2>
        <div aria-live="polite" className={w.stackLg}>
          {!loaded ? (
            <div className="tool-panel tool-panel--surface">
              <p className="muted">Loading your saved posts…</p>
            </div>
          ) : !result ? (
            <div className="tool-panel tool-panel--surface">
              <p>
                {filled === 0
                  ? "Paste at least two job posts to see the skills, tools and phrases they share."
                  : "Paste one more job post to compare them."}
              </p>
            </div>
          ) : (
            <Results r={result} />
          )}
        </div>
      </section>
    </>
  );
}

function Results({ r }: { r: CompareResult }) {
  const n = r.labels.length;
  const counts = SHARED_GROUPS.map((g) => ({ g, n: r.groups[g].length })).filter((x) => x.n);
  return (
    <>
      <div className={w.stack}>
        <p className={s.summary}>
          <span>
            Compared {n} posts. {r.shared.length ? `${plural(r.shared.length, "keyword")} appear in two or more of them.` : ""}
          </span>
          {counts.map((x) => (
            <span key={x.g} className="tag">
              {GROUP_NAME[x.g]}: <span className="num">{x.n}</span>
            </span>
          ))}
        </p>
        {r.notes.length > 0 && (
          <ul className={w.notes}>
            {r.notes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
        {r.shared.length > 0 && (
          <div className="btn-row">
            <CopyButton text={sharedToList(r)} label="Copy shared keywords" className="btn btn--primary" />
            <button type="button" className="btn btn--secondary" onClick={() => downloadFile("shared-keywords.csv", sharedToCsv(r), "text/csv;charset=utf-8")}>
              Download CSV
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => downloadFile("shared-keywords.txt", sharedToText(r), "text/plain;charset=utf-8")}>
              Download TXT
            </button>
          </div>
        )}
      </div>

      {r.resume.given && r.shared.length > 0 && (
        <div className="tool-panel tool-panel--surface">
          <div className={w.stack}>
            <h3 className="t-card">Your resume</h3>
            <p>
              Has <span className="num">{r.resume.sharedFound.length}</span> of the <span className="num">{r.shared.length}</span> shared keywords.
            </p>
            {r.resume.sharedMissing.length > 0 ? (
              <>
                <span className="t-label">Missing from your resume</span>
                <ul className={s.tags}>
                  {r.resume.sharedMissing.map((t) => (
                    <li key={t.key} className="tag tag--warn">
                      {t.label}
                    </li>
                  ))}
                </ul>
                <p className={w.hint}>
                  Add a keyword only if it is true of your work, in a bullet that shows how you used it. To check your resume against one post in detail, use the{" "}
                  <Link className="link" href="/tools/ats-checker/">
                    ATS resume checker
                  </Link>
                  .
                </p>
              </>
            ) : (
              <p className="muted">It has every shared keyword.</p>
            )}
          </div>
        </div>
      )}

      {SHARED_GROUPS.map((g) => (r.groups[g].length ? <Matrix key={g} title={GROUP_NAME[g]} terms={r.groups[g]} r={r} /> : null))}

      {r.groups.one.length > 0 && (
        <div className={w.stack}>
          <h3 className="t-card">{GROUP_NAME.one}</h3>
          <p className={w.hint}>Skills and repeated phrases that only one post asks for. Useful when you tailor your resume to that post.</p>
          <div className={s.onlyGrid}>
            {r.onlyIn.map((ts, i) =>
              ts.length ? (
                <div key={i} className="tool-panel">
                  <div className={w.stackSm}>
                    <span className="t-label">{r.labels[i]}</span>
                    <ul className={s.tags}>
                      {ts.slice(0, ONLY_LIMIT).map((t) => (
                        <li key={t.key} className="tag">
                          {t.label}
                        </li>
                      ))}
                    </ul>
                    {ts.length > ONLY_LIMIT && <p className={w.hint}>and {ts.length - ONLY_LIMIT} more</p>}
                  </div>
                </div>
              ) : null,
            )}
          </div>
        </div>
      )}
      <p className={w.hint}>
        Keywords are found by matching a skills list and repeated phrases, not by reading the posts the way a person would. Treat the list as a starting point.
      </p>
    </>
  );
}

function Matrix({ title, terms, r }: { title: string; terms: CompareTerm[]; r: CompareResult }) {
  const id = useId();
  return (
    <div className={w.stackSm}>
      <h3 id={id} className="t-card">
        {title} <span className="muted num">({terms.length})</span>
      </h3>
      <div className={s.tableWrap} role="region" aria-labelledby={id} tabIndex={0}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">Keyword</th>
              {r.labels.map((l, i) => (
                <th key={i} scope="col" className={s.colPost} title={l}>
                  {l}
                </th>
              ))}
              {r.resume.given && (
                <th scope="col" className={s.cell}>
                  Your resume
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {terms.map((t) => (
              <tr key={t.key}>
                <th scope="row" className={s.kw}>
                  {t.label}
                  <span className={s.kwType}>{typeName(t)}</span>
                </th>
                {t.counts.map((c, i) => (
                  <td key={i} className={s.cell}>
                    {c > 0 ? (
                      <span className={s.tick}>
                        <Check size={16} aria-hidden="true" />
                        <span className="num">{c}</span>
                        <span className="sr-only">{c === 1 ? "mentioned once" : `mentioned ${c} times`}</span>
                      </span>
                    ) : (
                      <span className={s.none}>
                        <span aria-hidden="true">–</span>
                        <span className="sr-only">not mentioned</span>
                      </span>
                    )}
                  </td>
                ))}
                {r.resume.given && (
                  <td className={s.cell}>
                    {t.inResume ? <span className="tag tag--ok">Has it</span> : <span className="tag tag--warn">Missing</span>}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
