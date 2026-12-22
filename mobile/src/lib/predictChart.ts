/** A point on a chart, in screen units (x across, y down). */
export type Pt = readonly [number, number];

/**
 * The corners of a step line through `pts` (owner 2026-12-22, Kalshi look): the price stays flat until the next point,
 * then jumps straight up or down to it.
 */
export function stepPoints(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  pts.forEach(([x, y], i) => {
    if (i > 0 && y !== pts[i - 1][1]) out.push([x, pts[i - 1][1]]);
    out.push([x, y]);
  });
  return out;
}

/** The step line as an SVG path. */
export function stepPath(pts: readonly Pt[]): string {
  return stepPoints(pts).map(([x, y], i) => `${i ? "L" : "M"}${round(x)} ${round(y)}`).join(" ");
}

/** Which point a finger at `x` is on: the nearest one, kept inside the chart. */
export function pointAt(x: number, step: number, count: number): number {
  if (count <= 0) return 0;
  if (step <= 0) return count - 1;
  return Math.min(count - 1, Math.max(0, Math.round(x / step)));
}

/** How long a line through these points is (to draw it in from left to right). */
export function lengthOf(pts: readonly Pt[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return total;
}

/**
 * Where each line's name + % label sits at the right end of the chart (Kalshi look): centred on its line's last point,
 * pushed apart so two labels never overlap, and kept inside the chart. `ys` = each line's last y; returns each label's top.
 */
export function labelTops(ys: readonly number[], labelH: number, chartH: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const tops = new Array<number>(ys.length);
  let prev = -Infinity;
  for (const { y, i } of order) { const top = Math.max(y - labelH / 2, prev + labelH, 0); tops[i] = top; prev = top; }
  // Pushed off the bottom: slide the stack back up, keeping the gaps.
  let floor = chartH - labelH;
  for (const { i } of [...order].reverse()) { if (tops[i] > floor) tops[i] = floor; floor = tops[i] - labelH; }
  return tops.map((t) => Math.max(0, t));
}

const round = (v: number) => Math.round(v * 100) / 100;
