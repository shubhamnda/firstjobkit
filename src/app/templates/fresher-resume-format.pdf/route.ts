import { createElement as h } from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { sampleBlocks } from "@/lib/resume/fresher-sample";

export const dynamic = "force-static";

const s = StyleSheet.create({
  page: { paddingVertical: 36, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 10, color: "#111" },
  name: { fontFamily: "Helvetica-Bold", fontSize: 16, textAlign: "center", marginBottom: 3 },
  contact: { textAlign: "center", fontSize: 9.5, color: "#333" },
  heading: { fontFamily: "Helvetica-Bold", fontSize: 10.5, marginTop: 10, marginBottom: 3, paddingBottom: 2, borderBottomWidth: 0.75, borderBottomColor: "#999" },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  bold: { fontFamily: "Helvetica-Bold" },
  bullet: { flexDirection: "row", marginTop: 2, paddingLeft: 8 },
  dot: { width: 10 },
  text: { flex: 1 },
});

/** The fresher resume sample as a one-page, text-based PDF, written at build time. */
export async function GET() {
  const body = sampleBlocks().map((b, i) => {
    if (b.kind === "name") return h(Text, { key: i, style: s.name }, b.text);
    if (b.kind === "contact") return h(Text, { key: i, style: s.contact }, b.text);
    if (b.kind === "heading") return h(Text, { key: i, style: s.heading }, b.text);
    if (b.kind === "bullet") return h(View, { key: i, style: s.bullet }, h(Text, { style: s.dot }, "•"), h(Text, { style: s.text }, b.text));
    return b.right
      ? h(View, { key: i, style: s.row }, h(Text, { style: s.bold }, b.text), h(Text, null, b.right))
      : h(Text, { key: i, style: { marginTop: 2 } }, b.text);
  });
  const doc = h(Document, { title: "Fresher resume format (sample)", author: "FirstJobKit" }, h(Page, { size: "A4", style: s.page }, ...body));
  const buf = await renderToBuffer(doc);
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/pdf" } });
}
