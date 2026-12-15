"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import type { Globe } from "@/lib/globe/globe";
import type { PlaceCount } from "@/lib/jobs/places";
import s from "./job-globe.module.css";

/** Buttons under the globe, when the crawl has jobs there. */
const SHORTCUTS = ["London", "New York", "Singapore", "Bengaluru", "Hyderabad", "Pune", "Mumbai", "Delhi NCR"];

/**
 * Where today's jobs are. The page arrives with the card and buttons already working; the globe's
 * code and map are fetched only when it is about to be seen and the browser has nothing else to do.
 */
export function JobGlobe({ places, earlyParam }: { places: PlaceCount[]; earlyParam: string }) {
  const [early, setEarly] = useState(false);
  const [picked, setPicked] = useState(() => Math.max(0, places.findIndex((p) => p[0] === SHORTCUTS[0])));
  const [spinning, setSpinning] = useState<boolean | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe | null>(null);
  // what the globe starts with, read once when its code has arrived
  const now = useRef({ picked, early });

  useEffect(() => {
    now.current = { picked, early };
  }, [picked, early]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    let started = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const idle = (fn: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 300));
    const start = async () => {
      const { createGlobe } = await import("@/lib/globe/globe");
      if (gone) return;
      const css = getComputedStyle(el);
      globe.current = createGlobe(el, {
        points: points(places, now.current.early),
        selected: now.current.picked,
        spinning: !still,
        still,
        land: css.getPropertyValue("--globe-land").trim(),
        marker: css.getPropertyValue("--globe-marker").trim(),
        onPick: (i) => pick(i, false),
        onGrab: () => stop(),
      });
      setSpinning(!still);
    };
    const stop = () => {
      globe.current?.setSpinning(false);
      setSpinning(false);
    };
    const pick = (i: number, turn: boolean) => {
      stop();
      setPicked(i);
      globe.current?.select(i, turn);
    };
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started) {
          started = true;
          idle(() => void start());
        }
        globe.current?.setVisible(e.isIntersecting);
      },
      { rootMargin: "100px" },
    );
    seen.observe(el);
    return () => {
      gone = true;
      seen.disconnect();
      globe.current?.destroy();
      globe.current = null;
    };
  }, [places]);

  const choose = (i: number) => {
    globe.current?.setSpinning(false);
    if (spinning) setSpinning(false);
    setPicked(i);
    globe.current?.select(i, true);
  };
  const toggleEarly = (on: boolean) => {
    setEarly(on);
    globe.current?.setPoints(points(places, on));
  };
  const toggleSpin = () => {
    globe.current?.setSpinning(!spinning);
    setSpinning(!spinning);
  };

  const [name, , , all, young, params] = places[picked];
  const total = early ? young : all;

  return (
    <section className={s.card} aria-labelledby="globe-h">
      <div className={s.head}>
        <h2 id="globe-h" className={s.title}>Jobs around the world</h2>
        <label className={s.switch}>
          <input type="checkbox" checked={early} onChange={(e) => toggleEarly(e.target.checked)} />
          <span>Freshers only</span>
        </label>
      </div>

      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} role="img" aria-label="Globe with a dot for each city, bigger where there are more jobs. Use the city buttons below to choose one." />
        {spinning !== null && (
          <button type="button" className={s.spin} onClick={toggleSpin} aria-label={spinning ? "Stop the globe" : "Turn the globe"}>
            {spinning ? <Pause size={16} /> : <Play size={16} />}
          </button>
        )}
      </div>

      {total > 0 ? (
        <Link className={s.place} href={`/jobs/?${params}${early ? earlyParam : ""}`} prefetch={false}>
          <span className={s.placeText} aria-live="polite">
            <strong>{name}</strong>
            <span>
              {total.toLocaleString("en")} {early ? "fresher and entry-level" : "open"} {total === 1 ? "job" : "jobs"}
            </span>
          </span>
          <span className={s.placeGo}>
            See jobs <ArrowRight size={17} aria-hidden="true" />
          </span>
        </Link>
      ) : (
        <p className={s.place} aria-live="polite">No fresher jobs in {name} today. Pick another place.</p>
      )}

      <div className={s.cities} role="group" aria-label="Choose a place">
        {SHORTCUTS.map((c) => places.findIndex((p) => p[0] === c))
          .filter((i) => i >= 0)
          .map((i) => (
            <button key={i} type="button" className={s.city} aria-pressed={i === picked} onClick={() => choose(i)}>
              {places[i][0]}
            </button>
          ))}
      </div>
    </section>
  );
}

/** Marker sizes by area, against the busiest place. Order matches `places`, so an index means the same in both. */
function points(places: PlaceCount[], early: boolean) {
  const n = (p: PlaceCount) => (early ? p[4] : p[3]);
  const max = Math.max(1, ...places.map(n));
  return places.map((p) => ({ lat: p[1], lon: p[2], size: Math.sqrt(n(p) / max) }));
}
