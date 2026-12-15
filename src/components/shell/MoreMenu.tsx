"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Coffee, Ellipsis, Heart, Info, Lightbulb, Settings, Shield, X } from "lucide-react";
import { SITE } from "@/lib/site";
import { STEP, fromMarker, picked, settle, swell, turnTo } from "@/lib/dial";
import { SuggestButton } from "@/components/site/SuggestButton";
import { usePopover } from "@/components/jobs/usePopover";

const NAMES = ["Sponsor FirstJobKit", "Guides", "Suggest a feature", "Buy me a coffee", "How it works", "Privacy", "Settings"];
const COUNT = NAMES.length;
const FIRST = 3; // the coffee button starts under the marker
const MARKER = 45; // degrees above the right-hand horizon
const RADIUS = 180; // of the circle the buttons sit on
const ZOOM = 0.4; // how much bigger the button at the marker gets
const PUSH = 4; // degrees the others move aside for it
const GHOSTS = [-1, -0.5, 0.5, 1];

/** One ring of tick marks: every 2 degrees, longer at 10 and at 20, drawn as dashes around circles. */
const Ticks = () => (
  <g className="more__ticks">
    <circle r="227" pathLength="180" strokeWidth="8" strokeDasharray=".26 .74" strokeDashoffset=".13" opacity=".35" />
    <circle r="225" pathLength="36" strokeWidth="12" strokeDasharray=".07 .93" strokeDashoffset=".035" opacity=".6" />
    <circle r="223" pathLength="18" strokeWidth="16" strokeDasharray=".05 .95" strokeDashoffset=".025" />
  </g>
);

/** The round button in the sidebar's corner. It opens a dial with the less used links: drag, flick or
    scroll to turn it, click any button on it. */
export function MoreMenu({ pathname }: { pathname: string }) {
  const { open, setOpen, root, button } = usePopover();
  const dial = useRef<HTMLDivElement>(null);
  const turned = useRef(0);
  const [at, setAt] = useState(FIRST);

  useEffect(() => {
    const el = dial.current;
    const hub = button.current;
    if (!open || !el || !hub) return;
    const items = [...el.querySelectorAll<HTMLElement>("li")];
    const [main, ...ghosts] = [...el.querySelectorAll<SVGGElement>(".more__ticks")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let turn = turned.current;
    let frame = 0;
    let idle = 0;

    /** speed in degrees per millisecond: the faster, the more the wheel smears */
    const draw = (speed: number) => {
      turned.current = turn;
      const rest = -(turn + MARKER);
      const smear = Math.min(5, Math.abs(speed) * 14);
      main.style.transform = `rotate(${rest}deg)`;
      main.style.opacity = String(1 - smear * 0.12);
      ghosts.forEach((g, i) => {
        g.style.transform = `rotate(${rest + GHOSTS[i] * smear}deg)`;
        g.style.opacity = smear < 0.15 ? "0" : "0.28";
      });
      const blur = Math.min(2.5, Math.abs(speed) * 5);
      items.forEach((li, i) => {
        const off = fromMarker(i, turn, COUNT, FIRST);
        const aside = PUSH * Math.sin(Math.max(-1, Math.min(1, off / STEP)) * (Math.PI / 2));
        const a = ((MARKER + Math.max(-54, Math.min(54, off + aside))) * Math.PI) / 180;
        const shown = Math.max(0, Math.min(1, (54 - Math.abs(off)) / 9));
        li.style.transform = `translate(${Math.cos(a) * RADIUS}px, ${-Math.sin(a) * RADIUS}px) scale(${1 + ZOOM * swell(off)})`;
        li.style.opacity = String(shown);
        li.style.pointerEvents = shown < 0.5 ? "none" : "";
        li.style.filter = blur > 0.3 ? `blur(${blur}px)` : "";
      });
      setAt(picked(turn, COUNT, FIRST));
    };

    const stop = () => cancelAnimationFrame(frame);
    /** glide to a resting place, slowing down as a real wheel does */
    const spin = (to: number, time: number) => {
      stop();
      if (still) {
        turn = to;
        draw(0);
        return;
      }
      const from = turn;
      const start = performance.now();
      const tick = (now: number) => {
        const left = (to - from) * Math.exp(-Math.max(0, now - start) / time);
        const done = Math.abs(left) < 0.05;
        turn = done ? to : to - left;
        draw(done ? 0 : left / time);
        if (!done) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    let held: { id: number; x: number; y: number; angle: number; dragging: boolean } | null = null;
    let trail: { t: number; turn: number }[] = [];
    let dragged = false;
    const angleOf = (e: PointerEvent) => {
      const b = hub.getBoundingClientRect();
      return (Math.atan2(b.top + b.height / 2 - e.clientY, e.clientX - b.left - b.width / 2) * 180) / Math.PI;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || held) return;
      stop();
      dragged = false;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: angleOf(e), dragging: false };
      trail = [{ t: e.timeStamp, turn }];
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      if (!held.dragging) {
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 5) return; // still a click
        held.dragging = dragged = true;
        held.angle = angleOf(e);
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "";
      }
      const angle = angleOf(e);
      let by = angle - held.angle;
      if (by > 180) by -= 360;
      if (by < -180) by += 360;
      held.angle = angle;
      turn += by;
      trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { t: e.timeStamp, turn }];
      const first = trail[0];
      draw(e.timeStamp > first.t ? (turn - first.turn) / (e.timeStamp - first.t) : 0);
      // held still: the blur goes
      window.clearTimeout(idle);
      idle = window.setTimeout(() => draw(0), 70);
    };
    const up = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const moved = held.dragging;
      held = null;
      window.clearTimeout(idle);
      delete el.dataset.dragging;
      const first = trail.find((p) => e.timeStamp - p.t < 90);
      const speed = moved && first && e.timeStamp > first.t ? (turn - first.turn) / (e.timeStamp - first.t) : 0;
      spin(settle(turn + Math.max(-1.6, Math.min(1.6, speed)) * 325), moved ? 325 : 160);
    };
    // letting go over a button after a drag must not open it
    const click = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      stop();
      const by = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * 0.16;
      turn += Math.max(-12, Math.min(12, by));
      draw(by / 16);
      window.clearTimeout(idle);
      idle = window.setTimeout(() => spin(settle(turn), 140), 110);
    };
    const focus = (e: FocusEvent) => {
      const i = items.findIndex((li) => li.contains(e.target as Node));
      if (i >= 0 && (e.target as Element).matches(":focus-visible")) spin(turnTo(i, turn, COUNT, FIRST), 140);
    };
    const key = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!by) return;
      e.preventDefault();
      const i = (picked(settle(turn), COUNT, FIRST) + by + COUNT) % COUNT;
      items[i].querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
    };
    const box = root.current;

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("click", click, true);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("focusin", focus);
    box?.addEventListener("keydown", key);
    // it arrives spinning, which shows that it turns
    turn = still ? 0 : -COUNT * STEP;
    draw(0);
    spin(0, 260);
    return () => {
      stop();
      window.clearTimeout(idle);
      delete el.dataset.dragging;
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("focusin", focus);
      box?.removeEventListener("keydown", key);
    };
  }, [open, button, root]);

  const here = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const link = (href: string, label: string, Icon: typeof Heart) => (
    <Link href={href} className="more__item" draggable={false} aria-current={here.startsWith(href) ? "page" : undefined} onClick={() => setOpen(false)}>
      <span className="more__ico"><Icon size={19} aria-hidden="true" /></span>
      {label}
    </Link>
  );
  const items = [
    link("/sponsor/", "Sponsor", Heart),
    link("/guides/", "Guides", BookOpen),
    <SuggestButton key="suggest" className="more__item">
      <span className="more__ico"><Lightbulb size={19} aria-hidden="true" /></span>
      Suggest
    </SuggestButton>,
    <a key="coffee" href={SITE.coffee} className="more__item more__item--coffee" draggable={false} target="_blank" rel="noopener" onClick={() => setOpen(false)}>
      <span className="more__ico"><Coffee size={19} aria-hidden="true" /></span>
      Coffee
    </a>,
    link("/about/", "About", Info),
    link("/privacy/", "Privacy", Shield),
    link("/settings/", "Settings", Settings),
  ];

  return (
    <div className="more" ref={root} data-open={open || undefined}>
      <div className="more__window">
        <div className="more__dial" id="more-links" ref={dial}>
          <svg viewBox="-234 -234 468 468" aria-hidden="true">
            <circle className="more__ring" r="138" />
            <Ticks />
            {GHOSTS.map((g) => <Ticks key={g} />)}
            <line className="more__mark" x1="147" y1="-147" x2="168" y2="-168" />
          </svg>
          <p className="more__name" aria-hidden="true">
            {NAMES[at]}
            <small>Drag to turn</small>
          </p>
          <ul>
            {items.map((item, i) => (
              <li key={i} data-at={i === at || undefined}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
      <button
        type="button"
        ref={button}
        className="more__btn"
        aria-expanded={open}
        aria-controls="more-links"
        aria-label="More links"
        title={open ? "Close" : "Coffee, guides, settings and more"}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X size={22} aria-hidden="true" /> : <Ellipsis size={24} aria-hidden="true" />}
      </button>
    </div>
  );
}
