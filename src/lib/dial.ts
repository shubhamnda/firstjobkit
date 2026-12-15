/* The sidebar's dial: buttons sit STEP degrees apart on a wheel that turns without end. `turn` is how
   far the wheel has been turned, in degrees, anticlockwise positive. Only plain numbers here. */

export const STEP = 20;

/** deg brought into [-span/2, span/2) */
export const wrap = (deg: number, span: number) => ((((deg + span / 2) % span) + span) % span) - span / 2;

/** How far button i is from the marker. Buttons leaving one side come back on the other. */
export const fromMarker = (i: number, turn: number, count: number, first = 0) => wrap((first - i) * STEP + turn, count * STEP);

/** The nearest turn that puts a button under the marker. */
export const settle = (turn: number) => Math.round(turn / STEP) * STEP;

/** The button under the marker, or the closest one. */
export function picked(turn: number, count: number, first = 0): number {
  const i = first + Math.round(turn / STEP);
  return ((i % count) + count) % count;
}

/** The shortest turn from here that brings button i to the marker. */
export const turnTo = (i: number, turn: number, count: number, first = 0) => settle(turn - fromMarker(i, turn, count, first));

/** How much a button swells `away` degrees from the marker, as in the Mac's Dock: 1 right at it, 0 from a step and a half on. */
export const swell = (away: number) => Math.cos((Math.min(1, Math.abs(away) / (STEP * 1.5)) * Math.PI) / 2) ** 2;
