import {
  BadgeCheck,
  BookOpenCheck,
  Briefcase,
  Calculator,
  CalendarClock,
  ClipboardList,
  FileScan,
  FileSearch,
  FileText,
  Handshake,
  HelpCircle,
  KanbanSquare,
  Layers,
  ListChecks,
  type LucideIcon,
  Mail,
  MessageCircleQuestion,
  MessagesSquare,
  Mic,
  PenLine,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Timer,
  UserRound,
  Wallet,
  ArrowLeftRight,
  Send,
  FileSignature,
} from "lucide-react";
import type { ToolGroup } from "@/lib/tools";

/** One colour per tool group: the tile behind its icon, in the sidebar, cards and tool headers. */
export const GROUP_COLOUR: Record<ToolGroup, string> = {
  resume: "#ff6a4d",
  apply: "#3d7bff",
  track: "#20b26b",
  interview: "#f2a516",
  offer: "#10b3a3",
  safety: "#ee4a6e",
};

export const GROUP_ICON: Record<ToolGroup, LucideIcon> = {
  resume: FileText,
  apply: Send,
  track: KanbanSquare,
  interview: Mic,
  offer: Wallet,
  safety: ShieldCheck,
};

export const TOOL_ICON: Record<string, LucideIcon> = {
  "resume-builder": FileText,
  "ats-checker": FileSearch,
  "pdf-ats-test": FileScan,
  "bullet-checker": ListChecks,
  "job-decoder": Layers,
  "cover-letter": PenLine,
  "outreach-messages": MessagesSquare,
  "follow-up": CalendarClock,
  "answer-bank": ClipboardList,
  "linkedin-headline": UserRound,
  tracker: KanbanSquare,
  "interview-questions": MessageCircleQuestion,
  "star-stories": Sparkles,
  "mock-interview": Timer,
  "questions-to-ask": HelpCircle,
  "take-home-pay": Calculator,
  "offer-compare": Scale,
  "salary-converter": ArrowLeftRight,
  "negotiation-script": Handshake,
  "scam-checker": ShieldAlert,
  "offer-letter-check": FileSignature,
};

export { Briefcase, BookOpenCheck, BadgeCheck, Mail };

/** A rounded tile with the icon in the group's colour. */
export function IconTile({
  icon: Icon,
  colour,
  size = 28,
  className = "",
}: {
  icon: LucideIcon;
  colour: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`ico-tile ${className}`}
      style={{ "--g": colour, width: size, height: size } as React.CSSProperties}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.56)} strokeWidth={2.2} />
    </span>
  );
}
