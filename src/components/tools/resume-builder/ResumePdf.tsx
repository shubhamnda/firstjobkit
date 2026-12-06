/**
 * The resume as a real, text-based PDF (@react-pdf/renderer). Loaded only when someone clicks
 * "Download PDF" (dynamic import), never in the page bundle.
 * ATS-safe by construction: one column, text drawn in reading order, the built-in Helvetica/Times
 * fonts (no downloads, works offline), no hyphenation (a split word would read as two words).
 */
import { Document, Link, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { DocItem, ResumeDoc } from "@/lib/resume/format";
import { hrefFor } from "@/lib/resume/format";
import type { FontChoice, PaperSize, TemplateId } from "@/lib/resume/schema";
import { PDF_COLORS, PDF_FONTS, TEMPLATES } from "@/lib/resume/templates";

const noHyphens = (word: string) => [word];

function makeStyles(templateId: TemplateId, font: FontChoice) {
  const t = TEMPLATES[templateId];
  const headingColor = t.accent ? PDF_COLORS.accent : PDF_COLORS.ink;
  return StyleSheet.create({
    page: {
      paddingTop: t.marginY,
      paddingBottom: t.marginY,
      paddingHorizontal: t.marginX,
      fontFamily: PDF_FONTS[font].regular,
      fontSize: t.base,
      lineHeight: t.lineHeight,
      color: PDF_COLORS.ink,
    },
    header: { textAlign: t.align, marginBottom: t.accent ? 0 : 2 },
    name: { fontSize: t.nameSize, fontWeight: "bold", lineHeight: 1.15 },
    label: { fontSize: t.labelSize, color: t.accent ? PDF_COLORS.accent : PDF_COLORS.muted, marginTop: 2 },
    contact: { fontSize: t.base * 0.95, color: PDF_COLORS.muted, marginTop: 3 },
    link: { color: PDF_COLORS.muted, textDecoration: "none" },
    accentRule: { height: 2, width: 56, backgroundColor: PDF_COLORS.accent, marginTop: 8 },
    summary: { marginTop: t.sectionGap },
    section: { marginTop: t.sectionGap },
    heading: {
      fontSize: t.headingSize,
      fontWeight: "bold",
      color: headingColor,
      paddingBottom: t.headingRule ? 2 : 0,
      marginBottom: t.headingGap,
      borderBottomWidth: t.headingRule ? 0.75 : 0,
      borderBottomColor: PDF_COLORS.rule,
    },
    item: { marginBottom: t.itemGap },
    row: { flexDirection: "row", justifyContent: "space-between" },
    title: { fontWeight: "bold", flexShrink: 1, paddingRight: 10 },
    right: { flexShrink: 0, textAlign: "right" },
    sub: { flexShrink: 1, paddingRight: 10 },
    subRight: { flexShrink: 0, textAlign: "right", color: PDF_COLORS.muted },
    text: { marginTop: 1 },
    bulletRow: { flexDirection: "row", marginTop: 1.5 },
    bulletMark: { width: t.base, flexShrink: 0 },
    bulletText: { flex: 1 },
    line: { marginBottom: 2 },
    bold: { fontWeight: "bold" },
  });
}

export function ResumePdfDocument({ doc, template, font, paper }: { doc: ResumeDoc; template: TemplateId; font: FontChoice; paper: PaperSize }) {
  const s = makeStyles(template, font);
  const t = TEMPLATES[template];
  return (
    <Document title={doc.name ? `${doc.name}, resume` : "Resume"} author={doc.name || undefined} creator="FirstJobKit resume builder" producer="FirstJobKit" language="en">
      <Page size={paper} style={s.page}>
        <View style={s.header}>
          {doc.name ? <Text style={s.name} hyphenationCallback={noHyphens}>{doc.name}</Text> : null}
          {doc.label ? <Text style={s.label} hyphenationCallback={noHyphens}>{doc.label}</Text> : null}
          {doc.contact.length ? (
            <Text style={s.contact} hyphenationCallback={noHyphens}>
              {doc.contact.map((c, i) => {
                const isLink = /@|\.[a-z]{2,}(\/|$)/i.test(c) && !/\s/.test(c);
                return (
                  <Text key={i}>
                    {i > 0 ? " | " : ""}
                    {isLink ? (
                      <Link src={hrefFor(c)} style={s.link}>
                        {c}
                      </Link>
                    ) : (
                      c
                    )}
                  </Text>
                );
              })}
            </Text>
          ) : null}
        </View>
        {t.accent ? <View style={s.accentRule} /> : null}

        {doc.summary ? (
          <Text style={s.summary} hyphenationCallback={noHyphens}>
            {doc.summary}
          </Text>
        ) : null}

        {doc.sections.map((sec) => {
          const heading = (
            <Text style={s.heading} hyphenationCallback={noHyphens}>
              {sec.title}
            </Text>
          );
          const items = sec.items.map((it, i) => <PdfItem key={i} it={it} s={s} />);
          const lines = sec.lines.map((l, i) => (
            <Text key={i} style={s.line} hyphenationCallback={noHyphens}>
              {l.label ? <Text style={s.bold}>{l.label}: </Text> : null}
              {l.text}
            </Text>
          ));
          const all = [...items, ...lines];
          // the heading never sits alone at the foot of a page: it moves with its first entry
          return (
            <View key={sec.key} style={s.section}>
              <View wrap={false}>
                {heading}
                {all[0]}
              </View>
              {all.slice(1)}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}

type Styles = ReturnType<typeof makeStyles>;

function PdfItem({ it, s }: { it: DocItem; s: Styles }) {
  return (
    <View style={s.item}>
      <View wrap={false}>
        {it.title || it.titleRight ? (
          <View style={s.row}>
            <Text style={s.title} hyphenationCallback={noHyphens}>{it.title}</Text>
            {it.titleRight ? <Text style={s.right} hyphenationCallback={noHyphens}>{it.titleRight}</Text> : null}
          </View>
        ) : null}
        {it.sub || it.subRight ? (
          <View style={s.row}>
            <Text style={s.sub} hyphenationCallback={noHyphens}>{it.sub}</Text>
            {it.subRight ? <Text style={s.subRight} hyphenationCallback={noHyphens}>{it.subRight}</Text> : null}
          </View>
        ) : null}
      </View>
      {it.text ? <Text style={s.text} hyphenationCallback={noHyphens}>{it.text}</Text> : null}
      {it.bullets.map((b, j) => (
        <View key={j} style={s.bulletRow} wrap={false}>
          <Text style={s.bulletMark}>•</Text>
          <Text style={s.bulletText} hyphenationCallback={noHyphens}>{b}</Text>
        </View>
      ))}
    </View>
  );
}

/** Render the PDF to a Blob in the browser. */
export async function renderResumePdf(opts: { doc: ResumeDoc; template: TemplateId; font: FontChoice; paper: PaperSize }): Promise<Blob> {
  return pdf(<ResumePdfDocument {...opts} />).toBlob();
}
