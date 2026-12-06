/** A plain reading page (about, privacy, terms, credits): h1, one line, then prose at 62 characters. */
export function TextPage({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <main id="main" className="app-page">
      <div className="wrap">
        <div className="app-head">
          <h1>{title}</h1>
          {lead && <p>{lead}</p>}
        </div>
        <div className="prose">{children}</div>
      </div>
    </main>
  );
}
