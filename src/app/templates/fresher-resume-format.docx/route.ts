import { makeDocx } from "@/lib/resume/docx";
import { sampleBlocks } from "@/lib/resume/fresher-sample";

export const dynamic = "force-static";

/** The fresher resume sample as an editable Word file, written at build time. */
export function GET() {
  return new Response(Buffer.from(makeDocx(sampleBlocks())), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  });
}
