/**
 * The three ATS-safe templates. All are single column, real text, standard headings, no tables,
 * graphics or icons. Sizes are in PDF points (1pt = 1/72 inch) and are shared by the on-screen
 * preview (CSS `pt` units) and the PDF, so both lay out the same way.
 */
import type { FontChoice, PaperSize, TemplateId } from "./schema";

export interface TemplateStyle {
  id: TemplateId;
  name: string;
  description: string;
  /** page margins: top/bottom and left/right */
  marginY: number;
  marginX: number;
  base: number;
  lineHeight: number;
  nameSize: number;
  align: "center" | "left";
  labelSize: number;
  headingSize: number;
  /** a thin rule under each section heading */
  headingRule: boolean;
  /** accent colour on headings and a short rule under the header (Modern) */
  accent: boolean;
  sectionGap: number;
  itemGap: number;
  headingGap: number;
}

export const TEMPLATES: Record<TemplateId, TemplateStyle> = {
  classic: {
    id: "classic",
    name: "Classic",
    description: "Centred name, ruled headings. Works for every field.",
    marginY: 36,
    marginX: 44,
    base: 10,
    lineHeight: 1.32,
    nameSize: 20,
    align: "center",
    labelSize: 11,
    headingSize: 11.5,
    headingRule: true,
    accent: false,
    sectionGap: 10,
    itemGap: 6,
    headingGap: 5,
  },
  compact: {
    id: "compact",
    name: "Compact",
    description: "Tighter type and spacing to fit more on one page.",
    marginY: 28,
    marginX: 34,
    base: 9.5,
    lineHeight: 1.28,
    nameSize: 16,
    align: "left",
    labelSize: 10,
    headingSize: 10.5,
    headingRule: true,
    accent: false,
    sectionGap: 8,
    itemGap: 4.5,
    headingGap: 3.5,
  },
  modern: {
    id: "modern",
    name: "Modern",
    description: "Left-aligned name with one accent rule and accent headings.",
    marginY: 36,
    marginX: 44,
    base: 10,
    lineHeight: 1.34,
    nameSize: 22,
    align: "left",
    labelSize: 11,
    headingSize: 11.5,
    headingRule: false,
    accent: true,
    sectionGap: 11,
    itemGap: 7,
    headingGap: 5,
  },
};

export const TEMPLATE_LIST: TemplateStyle[] = [TEMPLATES.classic, TEMPLATES.compact, TEMPLATES.modern];

/** page sizes in points */
export const PAPER: Record<PaperSize, { w: number; h: number; label: string }> = {
  A4: { w: 595.28, h: 841.89, label: "A4" },
  LETTER: { w: 612, h: 792, label: "US Letter" },
};

/** colours used inside the PDF document (the page itself, not the site UI) */
export const PDF_COLORS = {
  ink: "#111111",
  muted: "#3d3d3d",
  rule: "#8a8a8a",
  /** the site accent (teal), used only by the Modern template */
  accent: "#06525c",
};

/** the 14 standard PDF fonts need no embedding and work offline */
export const PDF_FONTS: Record<FontChoice, { regular: string; css: string }> = {
  sans: { regular: "Helvetica", css: 'Helvetica, Arial, "Liberation Sans", sans-serif' },
  serif: { regular: "Times-Roman", css: '"Times New Roman", Times, "Liberation Serif", serif' },
};

export const PT_TO_PX = 96 / 72;
