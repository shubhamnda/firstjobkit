import { landPoints } from "./land";

/**
 * A small dotted globe on a 2D canvas: no library, no WebGL, no map tiles.
 * It draws only while it is on screen and moving: about 30 frames a second when turning by itself,
 * every frame while dragged, and nothing at all when it is still, hidden or scrolled away.
 */
export interface GlobePoint {
  lat: number;
  lon: number;
  /** 0 to 1: how big the marker is */
  size: number;
}
export interface Globe {
  setPoints(points: GlobePoint[]): void;
  select(index: number, turn?: boolean): void;
  setSpinning(on: boolean): void;
  setVisible(on: boolean): void;
  destroy(): void;
}
interface Options {
  points: GlobePoint[];
  selected: number;
  spinning: boolean;
  /** skip the glide when turning to a place */
  still: boolean;
  land: string;
  marker: string;
  onPick(index: number): void;
  onGrab(): void;
}

const RAD = Math.PI / 180;
const SPIN = 0.00009; // radians per millisecond: a full turn in about 70 seconds
const MAX_TILT = 60 * RAD;

export function createGlobe(canvas: HTMLCanvasElement, opt: Options): Globe {
  const ctx = canvas.getContext("2d")!;
  const land = landPoints();
  const count = land.length / 3;
  let pts: (GlobePoint & { x: number; y: number; z: number; sx: number; sy: number; front: boolean })[] = [];
  let selected = opt.selected;
  let spinning = opt.spinning;
  let visible = true;
  let size = 0;
  let dpr = 1;
  let lon = 0;
  let lat = 0;
  let vx = 0;
  let glide: { lon0: number; lat0: number; dLon: number; dLat: number; t0: number } | null = null;
  let drag: { x: number; y: number; moved: number; t: number } | null = null;
  let raf = 0;
  let last = 0;

  const load = (points: GlobePoint[]) => {
    pts = points.map((p) => {
      const c = Math.cos(p.lat * RAD);
      return { ...p, x: c * Math.sin(p.lon * RAD), y: Math.sin(p.lat * RAD), z: c * Math.cos(p.lon * RAD), sx: 0, sy: 0, front: false };
    });
  };

  const draw = () => {
    if (!size) return;
    const half = size / 2;
    const R = half - 10;
    const cl = Math.cos(lon), sl = Math.sin(lon), ct = Math.cos(lat), st = Math.sin(lat);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = opt.land;
    const d = Math.max(1.6, size / 190);
    // two passes, so the dots fade towards the edge with only two colour changes a frame
    for (let pass = 0; pass < 2; pass++) {
      ctx.globalAlpha = pass ? 0.85 : 0.35;
      for (let i = 0; i < count; i++) {
        const X = land[i * 3], Y = land[i * 3 + 1], Z = land[i * 3 + 2];
        const z0 = Z * cl + X * sl;
        const z = Y * st + z0 * ct;
        if (z < 0.04 || z > 0.45 !== (pass === 1)) continue;
        ctx.fillRect(half + (X * cl - Z * sl) * R - d / 2, half - (Y * ct - z0 * st) * R - d / 2, d, d);
      }
    }
    const k = size / 460;
    ctx.fillStyle = opt.marker;
    for (const p of pts) {
      const z0 = p.z * cl + p.x * sl;
      const z = p.y * st + z0 * ct;
      p.front = z > 0.08;
      if (!p.front) continue;
      p.sx = half + (p.x * cl - p.z * sl) * R;
      p.sy = half - (p.y * ct - z0 * st) * R;
      const r = (2.2 + p.size * 8) * k;
      const a = Math.min(1, z * 3);
      ctx.globalAlpha = 0.25 * a;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r * 1.9, 0, 7);
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r, 0, 7);
      ctx.fill();
    }
    const s = pts[selected];
    if (s?.front) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.sx, s.sy, (2.2 + s.size * 8) * k + 4, 0, 7);
      ctx.stroke();
    }
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(64, now - last);
    if (!drag && !glide && Math.abs(vx) < 0.00002 && dt < 30) return run(); // turning by itself: every other frame is enough
    last = now;
    if (glide) {
      const t = Math.min(1, (now - glide.t0) / 700);
      const e = 1 - (1 - t) ** 3;
      lon = glide.lon0 + glide.dLon * e;
      lat = glide.lat0 + glide.dLat * e;
      if (t === 1) glide = null;
    } else if (!drag) {
      if (Math.abs(vx) >= 0.00002) {
        lon += vx * dt;
        vx *= 0.95 ** (dt / 16);
      } else {
        vx = 0;
        if (spinning) lon += SPIN * dt;
      }
    }
    draw();
    run();
  };
  const run = () => {
    if (!raf && visible && !document.hidden && (spinning || glide || drag || vx)) raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    last = performance.now();
    run();
  };

  const turnTo = (p: GlobePoint, glideThere: boolean) => {
    const toLon = p.lon * RAD;
    const toLat = Math.max(-MAX_TILT, Math.min(MAX_TILT, p.lat * RAD * 0.8));
    const dLon = Math.atan2(Math.sin(toLon - lon), Math.cos(toLon - lon));
    vx = 0;
    if (glideThere && !opt.still) glide = { lon0: lon, lat0: lat, dLon, dLat: toLat - lat, t0: performance.now() };
    else {
      glide = null;
      lon = toLon;
      lat = toLat;
      draw();
    }
    wake();
  };

  const resize = new ResizeObserver(([e]) => {
    size = Math.round(e.contentRect.width);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = canvas.height = size * dpr;
    draw();
  });

  const down = (e: PointerEvent) => {
    if (e.button) return;
    drag = { x: e.clientX, y: e.clientY, moved: 0, t: e.timeStamp };
    glide = null;
    vx = 0;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) opt.onGrab();
    drag.moved += Math.abs(dx) + Math.abs(dy);
    const turn = -dx / (size / 2);
    lon += turn;
    if (e.pointerType === "mouse") lat = Math.max(-MAX_TILT, Math.min(MAX_TILT, lat + dy / (size / 2)));
    vx = turn / Math.max(8, e.timeStamp - drag.t);
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved, t: e.timeStamp };
    wake();
  };
  const up = (e: PointerEvent) => {
    if (!drag) return;
    const tap = !drag.moved && e.type === "pointerup";
    if (e.timeStamp - drag.t > 80 || opt.still) vx = 0;
    drag = null;
    if (tap) {
      const box = canvas.getBoundingClientRect();
      let best = -1, near = e.pointerType === "mouse" ? 18 : 28;
      pts.forEach((p, i) => {
        // a bigger marker wins a close call
        const away = Math.hypot(p.sx - (e.clientX - box.left), p.sy - (e.clientY - box.top)) - p.size * 6;
        if (p.front && away < near) {
          near = away;
          best = i;
        }
      });
      if (best >= 0) opt.onPick(best);
    }
    wake();
  };
  const onHidden = () => wake();

  load(opt.points);
  const first = opt.points[selected];
  if (first) {
    lon = first.lon * RAD;
    lat = first.lat * RAD * 0.8;
  }
  resize.observe(canvas);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  document.addEventListener("visibilitychange", onHidden);
  wake();

  return {
    setPoints(points) {
      load(points);
      draw();
    },
    select(i, turn = false) {
      selected = i;
      if (turn && pts[i]) turnTo(pts[i], true);
      else draw();
    },
    setSpinning(on) {
      spinning = on;
      wake();
    },
    setVisible(on) {
      visible = on;
      wake();
    },
    destroy() {
      cancelAnimationFrame(raf);
      visible = false;
      resize.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      document.removeEventListener("visibilitychange", onHidden);
    },
  };
}
