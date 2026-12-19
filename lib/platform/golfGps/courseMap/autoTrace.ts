/**
 * Auto-Trace (owner 2026-12-18): turn one tap inside a green / bunker / pond on the aerial photo into its outline.
 *
 * Works on the photo's pixels (screen coordinates, y down):
 *   1. Seed color = the average of a small square around the tap (so one odd pixel doesn't throw it).
 *   2. Grow: every pixel joined to the tap (up / down / left / right) whose color is close to the seed color.
 *      Colors are compared in Lab (how far apart they look to a person), `tolerance` = how far apart is still "same".
 *   3. Tidy: close small gaps (a flagstick, a rake, a speck of shadow) and fill holes inside.
 *   4. Follow the outer edge, then smooth it and trim the dots.
 * What each kind looks like (owner 2026-12-18, `look`):
 *   - sand: a tree shadow across a bunker is sand too: darker pixels count when they aren't green
 *     (shadowed sand goes grey-blue, shadowed grass stays green), up to `shadowReach` pixels from lit sand.
 *   - grass (fairways, greens, tees): mown grass is the lightest green around. Lighter patches (dry spots, mowing stripes) count easily,
 *     darker (rough) counts hard, and anything not green never counts. `blur` evens out speckle first.
 * Pure maths, no browser: the HQ map hands it the pixels and turns the result back into map positions.
 */

export type Pixels = { width: number; height: number; data: Uint8ClampedArray | Uint8Array };
export type PixelPoint = [number, number];
export type TraceResult = {
  /** The outline, closed (first point repeated last), in pixel coordinates. */
  ring: PixelPoint[];
  /** How many pixels it covers. */
  area: number;
  /** True when it ran into the edge of the picture (it probably leaked: zoom in and try again). */
  touchesEdge: boolean;
};

/** Starting color match: how different (Lab "delta E") a pixel can look and still count. */
export const AUTO_TRACE_TOLERANCE = 8;
export const AUTO_TRACE_TIGHTER = 0.75;
export const AUTO_TRACE_LOOSER = 1.33;
export const clampTolerance = (t: number) => Math.min(40, Math.max(4, t));

/** sRGB 0-255 to linear light, worked out once. */
const LINEAR = Array.from({ length: 256 }, (_, c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
function toLab(r: number, g: number, b: number): [number, number, number] {
  const R = LINEAR[Math.round(r)], G = LINEAR[Math.round(g)], B = LINEAR[Math.round(b)];
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** 0 for grey or sand, about 0.3 for grass: how much greener a pixel is than its red and blue. */
function greenness(r: number, g: number, b: number) { return (2 * g - r - b) / (r + g + b + 1); }

/** Reads a pixel's color, averaged over a (2 * radius + 1) square when radius > 0 (evens out stripes and speckle).
 *  Uses running totals (one pass over the picture), so any radius costs the same. */
function colorReader(img: Pixels, radius: number): (p: number) => [number, number, number] {
  const { width: W, height: H, data } = img;
  if (radius <= 0) return (p) => [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]];
  // sums[(y + 1) * (W + 1) + (x + 1)] = total of every pixel above and left of (x, y), per channel.
  const S = W + 1, sums = [new Float64Array(S * (H + 1)), new Float64Array(S * (H + 1)), new Float64Array(S * (H + 1))];
  for (let c = 0; c < 3; c++) {
    const t = sums[c];
    for (let y = 0; y < H; y++) {
      let row = 0;
      for (let x = 0; x < W; x++) { row += data[(y * W + x) * 4 + c]; t[(y + 1) * S + x + 1] = t[y * S + x + 1] + row; }
    }
  }
  return (p) => {
    const x = p % W, y = (p - x) / W;
    const x0 = Math.max(0, x - radius), x1 = Math.min(W, x + radius + 1), y0 = Math.max(0, y - radius), y1 = Math.min(H, y + radius + 1);
    const n = (x1 - x0) * (y1 - y0);
    const at = (t: Float64Array) => (t[y1 * S + x1] - t[y0 * S + x1] - t[y1 * S + x0] + t[y0 * S + x0]) / n;
    return [at(sums[0]), at(sums[1]), at(sums[2])];
  };
}

/** Traces the area around `seed`; null when the tap is off the picture or nothing sensible was found. */
export function traceRegion(img: Pixels, seed: PixelPoint, opts: {
  tolerance?: number;
  /** Bites narrower than about twice this (pixels) are filled in: tree shadows along a fairway edge, a rake in a bunker. */
  gap?: number;
  /** How hard to smooth the edge: each edge point is averaged with this many neighbors each side (0 = none). */
  smoothing?: number;
  /** Dots closer than this (pixels) to the line through their neighbors are dropped. */
  detail?: number;
  /** What the area should look like (see the top of this file). */
  look?: "sand" | "grass";
  /** Average each pixel with this many (pixels) around it before comparing: evens out stripes and speckle. */
  blur?: number;
  /** sand: how far (pixels) a shadow may reach from lit sand. */
  shadowReach?: number;
  /** Cut necks narrower than about twice this (pixels) and keep only the side with the tap: a light patch that
   *  bridges a fairway into the rough or another light area gets snipped off. */
  neck?: number;
} = {}): TraceResult | null {
  const { width: W, height: H } = img;
  const sx = Math.round(seed[0]), sy = Math.round(seed[1]);
  if (sx < 0 || sy < 0 || sx >= W || sy >= H) return null;
  const tolerance = clampTolerance(opts.tolerance ?? AUTO_TRACE_TOLERANCE);
  const gap = opts.gap ?? 2;

  const look = opts.look;
  const color = colorReader(img, Math.max(0, Math.round(opts.blur ?? 0)));

  // 1. Seed color: the middle value (per channel) of a square around the tap, so a stripe or speck under the finger
  //    doesn't set it.
  const half = Math.max(2, Math.round(opts.blur ?? 0));
  const rs: number[] = [], gs: number[] = [], bs: number[] = [];
  for (let y = sy - half; y <= sy + half; y++) for (let x = sx - half; x <= sx + half; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const [r, g, b] = color(y * W + x); rs.push(r); gs.push(g); bs.push(b);
  }
  const mid = (v: number[]) => v.sort((p, q) => p - q)[v.length >> 1];
  const r0 = mid(rs), g0 = mid(gs), b0 = mid(bs);
  const [L0, A0, B0] = toLab(r0, g0, b0);
  const seedGreen = greenness(r0, g0, b0);
  const limit = tolerance * tolerance;
  // Each pixel is judged once: 1 = same, 3 = shadow (sand only), 2 = not.
  const judged = new Uint8Array(W * H);
  const judge = (p: number) => {
    if (judged[p]) return judged[p];
    const [r, g, b] = color(p);
    const [L, A, B] = toLab(r, g, b);
    let dL = L - L0;
    if (look === "grass") dL *= dL > 0 ? 0.45 : 1.15;
    let verdict = dL * dL + (A - A0) ** 2 + (B - B0) ** 2 <= limit ? 1 : 2;
    const green = greenness(r, g, b);
    if (look === "grass" && green < 0.04) verdict = 2;
    if (look === "sand") {
      if (verdict === 1 && green > seedGreen + 0.08) verdict = 2;
      else if (verdict === 2 && L < L0 - tolerance && L > 4 && green <= Math.max(seedGreen, 0) + 0.05 && Math.hypot(A, B) < 25) verdict = 3;
    }
    judged[p] = verdict;
    return verdict;
  };

  // 2. Grow from the tap. Shadow pixels (sand) carry how far they are from lit sand and stop at `shadowReach`.
  const mask: Uint8Array = new Uint8Array(W * H);
  const reach = Math.max(0, Math.round(opts.shadowReach ?? 0));
  const depth = new Uint16Array(look === "sand" ? W * H : 0);
  const queue = new Int32Array(W * H);
  {
    let head = 0, tail = 0;
    const start = sy * W + sx;
    queue[tail++] = start; mask[start] = 1;
    while (head < tail) {
      const p = queue[head++], x = p % W;
      const next = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < W * (H - 1) ? p + W : -1];
      for (const q of next) {
        if (q < 0 || mask[q]) continue;
        const v = judge(q);
        if (v === 2) continue;
        if (v === 3) { const d = depth[p] + 1; if (d > reach) continue; depth[q] = d; }
        mask[q] = 1; queue[tail++] = q;
      }
    }
  }
  // Did it reach the picture's edge? (Checked now: tidying below shaves the outermost pixels.)
  let touchesEdge = false;
  for (let x = 0; x < W && !touchesEdge; x++) touchesEdge = mask[x] === 1 || mask[(H - 1) * W + x] === 1;
  for (let y = 0; y < H && !touchesEdge; y++) touchesEdge = mask[y * W] === 1 || mask[y * W + W - 1] === 1;

  // Everything after this only needs the box around what was found (plus a margin): much faster than the whole picture.
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let p = 0; p < W * H; p++) if (mask[p]) { const x = p % W, y = (p - x) / W; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const ox = Math.max(0, minX - gap - 2), oy = Math.max(0, minY - gap - 2);
  const cw = Math.min(W, maxX + gap + 3) - ox, ch = Math.min(H, maxY + gap + 3) - oy;
  const cropped = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) cropped.set(mask.subarray((y + oy) * W + ox, (y + oy) * W + ox + cw), y * cw);
  const found = tidyAndFollow(cropped, cw, ch, sx - ox, sy - oy, gap, Math.max(0, Math.round(opts.neck ?? 0)));
  if (!found) return null;
  const path = found.path.map(([x, y]) => [x + ox, y + oy] as PixelPoint);
  const smooth = simplify(chaikin(simplify(averaged(path, opts.smoothing ?? 0), opts.detail ?? 1.2), true), 0.6);
  if (smooth.length < 3) return null;
  return { ring: [...smooth, smooth[0]], area: found.area, touchesEdge };
}

/** Closes small gaps, fills holes, keeps the part joined to the tap and walks its outer edge (pixel corners, open loop). */
function tidyAndFollow(start: Uint8Array, W: number, H: number, sx: number, sy: number, gap: number, neck: number): { path: PixelPoint[]; area: number } | null {
  let mask = start;
  const stack = new Int32Array(W * H);
  const grow = (from: number, ok: (p: number) => boolean, into: Uint8Array) => {
    let top = 0;
    stack[top++] = from; into[from] = 1;
    while (top) {
      const p = stack[--top], x = p % W;
      const next = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < W * (H - 1) ? p + W : -1];
      for (const q of next) if (q >= 0 && !into[q] && ok(q)) { into[q] = 1; stack[top++] = q; }
    }
  };
  // 3. Close small gaps (grow by `gap` then shrink by `gap`), then fill holes, then keep the part joined to the tap.
  const spread = (src: Uint8Array, on: 0 | 1, gap: number) => {
    // on = 1: dilate (on if any pixel within `gap` is on). on = 0: erode (on only if every pixel within `gap` is on;
    // off the picture counts as off). Counts in a sliding window, so a big gap costs the same as a small one.
    const width = 2 * gap + 1, rows = new Uint8Array(W * H), out = new Uint8Array(W * H);
    const pass = (get: (i: number) => number, set: (i: number, v: number) => void, length: number) => {
      let count = 0;
      for (let i = 0; i < Math.min(gap, length); i++) count += get(i);
      for (let i = 0; i < length; i++) {
        if (i + gap < length) count += get(i + gap);
        if (i - gap - 1 >= 0) count -= get(i - gap - 1);
        set(i, on === 1 ? (count > 0 ? 1 : 0) : (count === width ? 1 : 0));
      }
    };
    for (let y = 0; y < H; y++) pass((x) => src[y * W + x], (x, v) => { rows[y * W + x] = v; }, W);
    for (let x = 0; x < W; x++) pass((y) => rows[y * W + x], (y, v) => { out[y * W + x] = v; }, H);
    return out;
  };
  const seedP = sy * W + sx;
  if (gap > 0) mask = spread(spread(mask, 1, gap), 0, gap);
  const outside = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const p = y * W + x; if (!mask[p] && !outside[p]) grow(p, (q) => !mask[q], outside); }
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const p = y * W + x; if (!mask[p] && !outside[p]) grow(p, (q) => !mask[q], outside); }
  for (let p = 0; p < W * H; p++) if (!outside[p]) mask[p] = 1;
  // Neck cut, after gaps and holes are filled (so tree shadows inside don't count as thin): shrink by `neck`
  // (thin bridges vanish), keep the piece by the tap, grow it back, and keep only what
  // was there to start with. Skipped when the tap itself sits in a thin part (it was meant).
  if (neck > 0) {
    const core = spread(mask, 0, neck);
    let from = -1;
    for (let y = Math.max(0, sy - neck); y <= Math.min(H - 1, sy + neck) && from < 0; y++)
      for (let x = Math.max(0, sx - neck); x <= Math.min(W - 1, sx + neck); x++) if (core[y * W + x]) { from = y * W + x; break; }
    if (from >= 0) {
      const piece = new Uint8Array(W * H);
      grow(from, (q) => core[q] === 1, piece);
      const back = spread(piece, 1, neck);
      if (back[seedP]) mask = mask.map((v, p) => (v && back[p] ? 1 : 0));
    }
  }
  if (!mask[seedP]) return null;
  const region = new Uint8Array(W * H);
  grow(seedP, (q) => mask[q] === 1, region);

  let area = 0, first = -1;
  for (let p = 0; p < W * H; p++) {
    if (!region[p]) continue;
    area++;
    if (first < 0) first = p;
  }
  if (area < 9) return null;

  // 4. Follow the outer edge: every pixel side that faces outside, walked clockwise (on screen) from the first pixel's top.
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && region[y * W + x] === 1;
  const fx = first % W, fy = (first - fx) / W;
  const path: PixelPoint[] = [];
  // Directions: 0 right, 1 down, 2 left, 3 up. Each step moves one pixel corner along an edge with the region on the right.
  let x = fx, y = fy, dir = 0;
  const startX = x, startY = y;
  const step = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  // Pixel on the right-hand side of travelling `d` from corner (x, y), and the one ahead-right.
  const rightOf = (cx: number, cy: number, d: number) => (d === 0 ? inside(cx, cy) : d === 1 ? inside(cx - 1, cy) : d === 2 ? inside(cx - 1, cy - 1) : inside(cx, cy - 1));
  const leftOf = (cx: number, cy: number, d: number) => (d === 0 ? inside(cx, cy - 1) : d === 1 ? inside(cx, cy) : d === 2 ? inside(cx - 1, cy) : inside(cx - 1, cy - 1));
  for (let guard = 0; guard < 4 * (W + 1) * (H + 1); guard++) {
    path.push([x, y]);
    x += step[dir][0]; y += step[dir][1];
    if (x === startX && y === startY) break;
    // At the new corner: turn left if the left pixel ahead is inside, go straight if the right one is, else turn right.
    const left = (dir + 3) % 4, right = (dir + 1) % 4;
    if (leftOf(x, y, dir)) dir = left;
    else if (rightOf(x, y, dir)) { /* straight on */ }
    else dir = right;
  }
  if (path.length < 4) return null;
  return { path, area };
}

/** Each point of a closed loop moved to the average of itself and `k` neighbors each side (evens out a wobbly edge). */
export function averaged(points: PixelPoint[], k: number): PixelPoint[] {
  if (k <= 0 || points.length < 2 * k + 3) return points;
  const n = points.length;
  return points.map((_, i) => {
    let x = 0, y = 0;
    for (let d = -k; d <= k; d++) { const q = points[(i + d + n) % n]; x += q[0]; y += q[1]; }
    return [x / (2 * k + 1), y / (2 * k + 1)] as PixelPoint;
  });
}

/** One round of Chaikin corner cutting: each corner is replaced by two points a quarter of the way along its sides. */
export function chaikin(points: PixelPoint[], closed: boolean): PixelPoint[] {
  if (points.length < 3) return points;
  const out: PixelPoint[] = closed ? [] : [points[0]];
  const count = closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
  }
  if (!closed) out.push(points[points.length - 1]);
  return out;
}

/** Douglas-Peucker: drops points that sit within `epsilon` of the line through their neighbors. Open list in, open list out. */
export function simplify(points: PixelPoint[], epsilon: number): PixelPoint[] {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1; keep[points.length - 1] = 1;
  const far = (from: number, to: number) => {
    const [ax, ay] = points[from], [bx, by] = points[to];
    const len = Math.hypot(bx - ax, by - ay);
    let best = -1, dist = 0;
    for (let i = from + 1; i < to; i++) {
      const [px, py] = points[i];
      const d = len === 0 ? Math.hypot(px - ax, py - ay) : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
      if (d > dist) { dist = d; best = i; }
    }
    return [best, dist] as const;
  };
  const work: [number, number][] = [[0, points.length - 1]];
  // A closed outline starts and ends near each other: split it at its farthest point first so both halves simplify well.
  const [mid, midDist] = far(0, points.length - 1);
  const loop = Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) <= Math.max(epsilon, 1.5);
  if (mid > 0 && (loop || midDist > epsilon)) { keep[mid] = 1; work.length = 0; work.push([0, mid], [mid, points.length - 1]); }
  while (work.length) {
    const [a, b] = work.pop()!;
    if (b - a < 2) continue;
    const [i, d] = far(a, b);
    if (i > 0 && d > epsilon) { keep[i] = 1; work.push([a, i], [i, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
