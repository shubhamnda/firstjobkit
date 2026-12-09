"use client";

import { Fragment, useMemo } from "react";
import { type Block, type Inline, parseMarkdown } from "@/lib/tools/github-readme/markdown";
import s from "./github-readme.module.css";

/**
 * Renders Markdown through our own small parser as React elements. No HTML string is built, so
 * nothing typed into the form can run as code. Images are not loaded (that would contact another
 * site); their alt text is shown in their place.
 */
export function MarkdownPreview({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => parseMarkdown(markdown), [markdown]);
  return (
    <div className={s.md}>
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} />
      ))}
    </div>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case "heading": {
      const kids = <Inlines nodes={b.c} />;
      // the README's own headings sit under the page's h2/h3
      if (b.level === 1) return <h3 className={s.mdH1}>{kids}</h3>;
      if (b.level === 2) return <h4 className={s.mdH2}>{kids}</h4>;
      return <h5 className={s.mdH3}>{kids}</h5>;
    }
    case "paragraph":
      return (
        <p>
          <Inlines nodes={b.c} />
        </p>
      );
    case "list": {
      const items = b.items.map((it, i) => (
        <li key={i}>
          <Inlines nodes={it} />
        </li>
      ));
      return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case "rule":
      return <hr />;
    case "code":
      return <pre className={s.mdCode}>{b.v}</pre>;
  }
}

function Inlines({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case "text":
            return <Fragment key={i}>{n.v}</Fragment>;
          case "strong":
            return (
              <strong key={i}>
                <Inlines nodes={n.c} />
              </strong>
            );
          case "em":
            return (
              <em key={i}>
                <Inlines nodes={n.c} />
              </em>
            );
          case "code":
            return (
              <code key={i} className="mono">
                {n.v}
              </code>
            );
          case "link":
            return (
              <a key={i} className="link" href={n.href} target="_blank" rel="noopener noreferrer nofollow">
                <Inlines nodes={n.c} />
              </a>
            );
          case "image":
            return (
              <span key={i} className={`tag ${s.badge}`} title="Badge image: shown on GitHub">
                {n.alt || "image"}
              </span>
            );
        }
      })}
    </>
  );
}
