"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Briefcase,
  ChevronDown,
  Clock3,
  Coffee,
  Heart,
  House,
  Info,
  LayoutGrid,
  Menu,
  Moon,
  PanelLeft,
  Search,
  Settings,
  Shield,
  Star,
  Sun,
  X, BookOpen } from "lucide-react";
import { GROUPS, toolBySlug, toolsInGroup } from "@/lib/tools";
import { SITE } from "@/lib/site";
import { applyTheme, useTheme } from "@/lib/prefs";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { GROUP_COLOUR, GROUP_ICON, IconTile } from "./icons";
import { CommandPalette } from "./CommandPalette";
import { Logo } from "./Logo";

/** a crawlable link to the most searched tools on every page, since the sidebar only links tool groups */
const FOOTER_TOOLS: [string, string][] = [
  ["/tools/in-hand-salary-calculator/", "In-hand salary calculator"],
  ["/tools/ats-checker/", "ATS score checker"],
  ["/tools/interview-questions/", "Interview questions"],
  ["/tools/interview-questions/freshers/", "Interview questions for freshers"],
  ["/tools/scam-checker/", "Job scam checker"],
  ["/tools/resume-builder/", "Resume builder"],
  ["/tools/resume-format-for-freshers/", "Resume format for freshers"],
  ["/tools/gratuity-calculator/", "Gratuity calculator"],
  ["/tools/pf-calculator/", "PF calculator"],
  ["/tools/resignation-letter/", "Resignation letter"],
];

function titleFor(pathname: string): string {
  const p = pathname.replace(/\/$/, "") || "/";
  if (p === "/") return "Dashboard";
  if (p === "/tools") return "All tools";
  if (p === "/job") return "Jobs / Shared job";
  if (p === "/tools/in-hand-salary-calculator") return "Offers and pay / In-hand salary calculator";
  if (p === "/tools/resume-format-for-freshers") return "Resume / Resume format for freshers";
  if (p === "/tools/interview-questions/freshers") return "Interviews / Interview questions for freshers";
  const m = p.match(/^\/tools\/([^/]+)/);
  if (m) {
    const t = toolBySlug(m[1]);
    if (t) return `${GROUPS.find((g) => g.id === t.group)?.name} / ${t.name}`;
  }
  const seg = p.split("/").filter(Boolean)[0] ?? "";
  return seg.charAt(0).toUpperCase() + seg.slice(1);
}

export function AppShell({ children, jobsTotal }: { children: React.ReactNode; jobsTotal: number | null }) {
  const pathname = usePathname() || "/";
  const [theme, setTheme] = useTheme();
  const [collapsed, setCollapsed] = useLocalStorage<boolean>("ui:sidebar:v1", false);
  // the drawer is open for the page it was opened on, so navigating closes it
  const [drawerOn, setDrawerOn] = useState<string | null>(null);
  const drawer = drawerOn === pathname;
  const [palette, setPalette] = useState(false);
  const [openGroups, setOpenGroups] = useState<string[]>([]);

  const currentTool = toolBySlug(pathname.match(/^\/tools\/([^/]+)/)?.[1] ?? "");
  const currentGroup = currentTool?.group;

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);

  useEffect(() => {
    if (collapsed) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
  }, [collapsed]);

  useEffect(() => {
    document.body.classList.toggle("nav-locked", drawer);
  }, [drawer]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      } else if (e.key === "Escape") {
        setDrawerOn(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isDark = theme === "dark" || (theme === "system" && typeof window !== "undefined" && document.documentElement.dataset.theme === "dark");
  const here = (href: string) => {
    const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
    return p === href;
  };
  const groupOpen = (id: string) => openGroups.includes(id) !== (id === currentGroup);
  const toggleGroup = (id: string) => setOpenGroups((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));

  const mainLinks = [
    { href: "/", label: "Home", icon: House },
    { href: "/jobs/", label: "Jobs", icon: Briefcase, count: jobsTotal },
    { href: "/tools/", label: "Tools", icon: LayoutGrid },
    { href: "/recent/", label: "Recent", icon: Clock3 },
    { href: "/favorites/", label: "Favorites", icon: Star },
  ];

  return (
    <div className={`shell${drawer ? " is-drawer" : ""}`}>
      <a className="skip" href="#main">Skip to content</a>

      <aside className="side" aria-label="Site">
        <div className="side__head">
          <Logo />
          <button
            type="button"
            className="side__collapse"
            aria-label={collapsed ? "Expand the sidebar" : "Collapse the sidebar"}
            aria-pressed={collapsed}
            onClick={() => setCollapsed((c) => !c)}
          >
            <PanelLeft size={20} />
          </button>
          <button type="button" className="side__close" aria-label="Close the menu" onClick={() => setDrawerOn(null)}>
            <X size={20} />
          </button>
        </div>

        <div className="side__scroll">
          <button type="button" className="side__search" onClick={() => setPalette(true)}>
            <Search size={18} aria-hidden="true" />
            <span className="side__text">Search</span>
            <kbd className="side__kbd">Ctrl K</kbd>
          </button>

          <nav className="side__nav" aria-label="Main">
            {mainLinks.map(({ href, label, icon: Icon, count }) => (
              <Link key={href} href={href} className="side__link" aria-current={here(href) ? "page" : undefined} title={label}>
                <Icon size={20} aria-hidden="true" />
                <span className="side__text">{label}</span>
                {count ? <span className="side__count num">{count >= 1000 ? `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k` : count}</span> : null}
              </Link>
            ))}
          </nav>

          <p className="side__label">Tools</p>
          <ul className="side__groups">
            {GROUPS.map((g) => {
              const tools = toolsInGroup(g.id);
              const open = groupOpen(g.id);
              return (
                <li key={g.id}>
                  {collapsed ? (
                    <Link href={`/tools/#${g.id}`} className="side__link side__group" title={g.name}>
                      <IconTile icon={GROUP_ICON[g.id]} colour={GROUP_COLOUR[g.id]} />
                    </Link>
                  ) : (
                    <button type="button" className="side__link side__group" aria-expanded={open} onClick={() => toggleGroup(g.id)}>
                      <IconTile icon={GROUP_ICON[g.id]} colour={GROUP_COLOUR[g.id]} />
                      <span className="side__text">{g.name}</span>
                      <span className="side__count num">{tools.length}</span>
                      <ChevronDown size={16} className="side__chev" aria-hidden="true" />
                    </button>
                  )}
                  {open && !collapsed && (
                    <ul className="side__sub">
                      {tools.map((t) => (
                        <li key={t.slug}>
                          <Link href={`/tools/${t.slug}/`} className="side__sublink" aria-current={currentTool?.slug === t.slug ? "page" : undefined}>
                            {t.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="side__foot">
          <a href={SITE.coffee} className="side__sponsor" title="Buy me a coffee" target="_blank" rel="noopener">
            <Coffee size={19} aria-hidden="true" />
            <span className="side__text">Buy me a coffee</span>
          </a>
          <Link href="/sponsor/" className="side__link side__link--sm" aria-current={here("/sponsor/") ? "page" : undefined} title="Sponsor FirstJobKit">
            <Heart size={18} aria-hidden="true" />
            <span className="side__text">Sponsor FirstJobKit</span>
          </Link>
          <Link href="/guides/" className="side__link side__link--sm" aria-current={pathname.startsWith("/guides/") ? "page" : undefined} title="Guides">
            <BookOpen size={18} aria-hidden="true" />
            <span className="side__text">Guides</span>
          </Link>
          <Link href="/about/" className="side__link side__link--sm" aria-current={here("/about/") ? "page" : undefined} title="How it works">
            <Info size={18} aria-hidden="true" />
            <span className="side__text">How it works</span>
          </Link>
          <Link href="/privacy/" className="side__link side__link--sm" aria-current={here("/privacy/") ? "page" : undefined} title="Privacy">
            <Shield size={18} aria-hidden="true" />
            <span className="side__text">Privacy</span>
          </Link>
          <Link href="/settings/" className="side__link side__link--sm" aria-current={here("/settings/") ? "page" : undefined} title="Settings">
            <Settings size={18} aria-hidden="true" />
            <span className="side__text">Settings</span>
          </Link>
        </div>
      </aside>

      <button type="button" className="scrim" aria-label="Close the menu" tabIndex={drawer ? 0 : -1} onClick={() => setDrawerOn(null)} />

      <div className="col">
        <header className="top">
          <button type="button" className="icon-btn top__menu" aria-label="Open the menu" onClick={() => setDrawerOn(pathname)}>
            <Menu size={20} />
          </button>
          <span className="top__logo">
            <Logo />
          </span>
          <p className="top__title">{titleFor(pathname)}</p>
          <div className="top__actions">
            <button type="button" className="icon-btn top__search" aria-label="Search tools and jobs" onClick={() => setPalette(true)}>
              <Search size={19} />
            </button>
            <a href={SITE.coffee} className="icon-btn top__coffee" aria-label="Buy me a coffee" title="Buy me a coffee" target="_blank" rel="noopener">
              <Coffee size={19} />
            </a>
            <button
              type="button"
              className="icon-btn"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(isDark ? "light" : "dark")}
            >
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <Link href="/settings/" className="icon-btn" aria-label="Settings">
              <Settings size={19} />
            </Link>
          </div>
        </header>
        <div className="main">{children}</div>
        <footer className="foot">
          <nav aria-label="Popular tools" className="wrap foot__row foot__tools">
            <span className="foot__label">Popular tools</span>
            <span className="foot__links">
              {FOOTER_TOOLS.map(([href, label]) => (
                <Link key={href} href={href}>{label}</Link>
              ))}
              <Link href="/tools/">All tools</Link>
            </span>
          </nav>
          <div className="wrap foot__row">
            <span>
              © 2026 {SITE.name} · Free, and we will never ask you for money
            </span>
            <nav aria-label="Legal" className="foot__links">
              <Link href="/about/">How it works</Link>
              <Link href="/guides/">Guides</Link>
              <Link href="/alerts/">Job alerts</Link>
              <a href={SITE.coffee} target="_blank" rel="noopener">Buy me a coffee</a>
              <Link href="/sponsor/">Sponsor</Link>
              <Link href="/privacy/">Privacy</Link>
              <Link href="/terms/">Terms</Link>
            </nav>
          </div>
        </footer>
      </div>

      {palette && <CommandPalette onClose={() => setPalette(false)} />}
    </div>
  );
}
