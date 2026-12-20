/**
 * Round comments on the round graph (docs/superpowers/specs/2026-12-20-round-comments-graph-design.md, owner approved
 * 2026-12-20). The pure rules, shared by the server, the app and the simulator: which hole a comment is stamped with,
 * its tag, the score-to-par line and its colors, where the drag line can stop, and which comments show at a stop.
 * Stored by supabase/live_round_comment_moments.sql.
 */

/** pre = before the round started (nothing writes it yet), round = during a hole, post = after the last hole. */
export type CommentPhase = "pre" | "round" | "post";
export type CommentMoment = { phase: CommentPhase; hole: number | null };
/** One hole, in play order. */
export type GraphHole = { hole: number; par: number; strokes: number | null };
/** A comment's saved moment. No phase = written before this shipped. */
export type Tagged = { phase?: CommentPhase | null; hole?: number | null };
/** index = the hole's position in play order. */
export type GraphPoint = { index: number; hole: number; toPar: number };
export type Tone = "under" | "even" | "over";
/** x in play-order positions (the start, before the first hole, is -1); y = score to par. */
export type Segment = { x1: number; y1: number; x2: number; y2: number; tone: Tone };
export type Stop = { kind: "pre" } | { kind: "hole"; hole: number; index: number } | { kind: "post" };

const lastScored = (holes: GraphHole[]) => holes.reduce((last, h, i) => (h.strokes !== null ? i : last), -1);

/**
 * The moment a comment sent right now belongs to (owner 2026-12-20): starting the round = its first hole; hole 3 entered
 * = hole 4. It is the hole after the LAST scored one in play order, so a picked-up hole never freezes the tag. After the
 * last hole, on a final round, or on a saved round (null) = post-round.
 */
export function commentMoment(round: { holes: GraphHole[]; status: "live" | "final" } | null): CommentMoment {
  if (!round || round.status === "final" || !round.holes.length) return { phase: "post", hole: null };
  const next = lastScored(round.holes) + 1;
  return next >= round.holes.length ? { phase: "post", hole: null } : { phase: "round", hole: round.holes[next].hole };
}

/** The small tag next to a name: PRE, H4, POST; nothing for an old comment. */
export function momentTag(c: Tagged): string | null {
  if (c.phase === "pre") return "PRE";
  if (c.phase === "post") return "POST";
  return c.phase === "round" && c.hole ? `H${c.hole}` : null;
}

/** The running score to par after each scored hole. A hole with no score has no point; the line joins the rest. */
export function graphPoints(holes: GraphHole[]): GraphPoint[] {
  let toPar = 0;
  const points: GraphPoint[] = [];
  holes.forEach((h, index) => {
    if (h.strokes === null || !(h.par > 0)) return;
    toPar += h.strokes - h.par;
    points.push({ index, hole: h.hole, toPar });
  });
  return points;
}

const toneOf = (a: number, b: number): Tone => (a === 0 && b === 0 ? "even" : a < 0 || b < 0 ? "under" : "over");

/** The line as colored pieces: under par, on even, over par. A piece that crosses even is cut at the crossing. */
export function lineSegments(points: GraphPoint[]): Segment[] {
  const segments: Segment[] = [];
  let x1 = -1, y1 = 0;
  for (const p of points) {
    const x2 = p.index, y2 = p.toPar;
    if (y1 * y2 < 0) {
      const cross = x1 + (-y1 / (y2 - y1)) * (x2 - x1);
      segments.push({ x1, y1, x2: cross, y2: 0, tone: toneOf(y1, 0) }, { x1: cross, y1: 0, x2, y2, tone: toneOf(0, y2) });
    } else segments.push({ x1, y1, x2, y2, tone: toneOf(y1, y2) });
    x1 = x2; y1 = y2;
  }
  return segments;
}

const indexOfHole = (holes: GraphHole[], hole: number | null | undefined) => Math.max(0, holes.findIndex((h) => h.hole === hole));

/**
 * Where the drag line can stop, left to right: Pre (only when there are pre-round comments), each hole played plus the
 * one being played (and any later hole that somehow has a comment), Post (once final, or once anyone commented after).
 */
export function scrubStops(holes: GraphHole[], comments: Tagged[], final: boolean): Stop[] {
  const stops: Stop[] = [];
  if (comments.some((c) => c.phase === "pre")) stops.push({ kind: "pre" });
  if (holes.length) {
    const scored = lastScored(holes);
    const playing = final ? Math.max(0, scored) : Math.min(holes.length - 1, scored + 1);
    const commented = comments.reduce((far, c) => (c.phase === "round" ? Math.max(far, indexOfHole(holes, c.hole)) : far), 0);
    const last = Math.max(playing, commented);
    for (let index = 0; index <= last; index++) stops.push({ kind: "hole", hole: holes[index].hole, index });
  }
  if (final || comments.some((c) => c.phase === "post")) stops.push({ kind: "post" });
  return stops;
}

/** Everything from the start through the stop (owner 2026-12-20), in the order given. Old untagged comments never show. */
export function commentsAtStop<T extends Tagged>(comments: T[], stop: Stop, holes: GraphHole[]): T[] {
  return comments.filter((c) => {
    if (c.phase === "pre") return true;
    if (c.phase === "round") return stop.kind === "post" || (stop.kind === "hole" && indexOfHole(holes, c.hole) <= stop.index);
    return c.phase === "post" && stop.kind === "post";
  });
}

/** The photo dots on the line: one per hole that has comments, with the newest commenter there and how many. */
export function holeMarkers<T extends Tagged>(comments: T[], holes: GraphHole[]): { index: number; hole: number; count: number; newest: T }[] {
  const byIndex = new Map<number, { index: number; hole: number; count: number; newest: T }>();
  for (const c of comments) {
    if (c.phase !== "round" || !holes.length) continue;
    const index = indexOfHole(holes, c.hole);
    const marker = byIndex.get(index);
    if (marker) { marker.count += 1; marker.newest = c; } else byIndex.set(index, { index, hole: holes[index].hole, count: 1, newest: c });
  }
  return [...byIndex.values()].sort((a, b) => a.index - b.index);
}

export const stopLabel = (stop: Stop): string => (stop.kind === "pre" ? "Pre-round" : stop.kind === "post" ? "Post-round" : `Hole ${stop.hole}`);
