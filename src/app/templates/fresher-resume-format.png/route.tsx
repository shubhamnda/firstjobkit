import { ImageResponse } from "next/og";
import { sampleBlocks } from "@/lib/resume/fresher-sample";

export const dynamic = "force-static";

/** A picture of the fresher resume sample as a page, for the resume format page. Drawn at build time. */
export function GET() {
  const W = 620;
  const H = 877;
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: "#fff", color: "#111", padding: "34px 36px", fontSize: 11.5, lineHeight: 1.35 }}>
        {sampleBlocks().map((b, i) => {
          if (b.kind === "name") return <div key={i} style={{ display: "flex", justifyContent: "center", fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{b.text}</div>;
          if (b.kind === "contact") return <div key={i} style={{ display: "flex", justifyContent: "center", fontSize: 10.5, color: "#444" }}>{b.text}</div>;
          if (b.kind === "heading")
            return <div key={i} style={{ display: "flex", fontWeight: 700, fontSize: 12, marginTop: 12, paddingBottom: 3, marginBottom: 4, borderBottom: "1px solid #999" }}>{b.text}</div>;
          if (b.kind === "bullet")
            return (
              <div key={i} style={{ display: "flex", paddingLeft: 10, marginTop: 2 }}>
                <div style={{ display: "flex", width: 12 }}>•</div>
                <div style={{ display: "flex", flex: 1 }}>{b.text}</div>
              </div>
            );
          return (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <div style={{ display: "flex", fontWeight: b.right ? 700 : 400 }}>{b.text}</div>
              {b.right ? <div style={{ display: "flex" }}>{b.right}</div> : null}
            </div>
          );
        })}
      </div>
    ),
    { width: W, height: H },
  );
}
