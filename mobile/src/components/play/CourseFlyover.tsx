import { memo, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { colors } from "~/lib/theme.ts";
import { FLYOVER_COURSE as C } from "~/components/play/flyoverCourse.ts";

/**
 * Tee Sheet's header picture (owner 2026-12-17): a real course from above (OpenStreetMap shapes), cropped to its middle holes, with tiny white
 * stick figures, four to a group, playing their way round, shots sprayed everywhere (gold trace like On The Range), and golf carts
 * roaming the holes. Drawn in a 400 × 400 space, cropped to VIEW. Holds still when Reduce Motion is on.
 */
const VB = 400;
/** The part of the course shown (owner 2026-12-17: cropped to the middle holes along the bay). */
const VIEW = { x: 130, y: 122, w: 167, h: 152 };
const inView = (p: P, pad = 0) => p.x > VIEW.x + pad && p.x < VIEW.x + VIEW.w - pad && p.y > VIEW.y + pad && p.y < VIEW.y + VIEW.h - pad;
type P = { x: number; y: number };
const pts = (flat: number[]): P[] => Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[2 * i], y: flat[2 * i + 1] }));
const d = (flat: number[], close = true) => pts(flat).map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ") + (close ? " Z" : "");
const HOLES = C.holes.map((h) => pts(h.line));
const lengthOf = (l: P[]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - l[i].x, p.y - l[i].y), 0);
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

function along(line: P[], f: number): P & { angle: number } {
  let left = lengthOf(line) * clamp(f);
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], seg = dist(a, b);
    if (left <= seg || i === line.length - 2) {
      const t = seg ? clamp(left / seg) : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    left -= seg;
  }
  return { ...line[0], angle: 0 };
}
/** How far along the hole (0–1) the nearest point to p is. */
function progressOf(line: P[], p: P): number {
  let best = 0, bestD = Infinity, run = 0;
  const total = lengthOf(line) || 1;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], seg = dist(a, b) || 1;
    const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (seg * seg));
    const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, dd = dist(p, q);
    if (dd < bestD) { bestD = dd; best = (run + seg * t) / total; }
    run += seg;
  }
  return best;
}

/** About a 250-yard drive in drawing units. */
const CARRY = 30;
const WALK = 1.1, CART_SPEED = 0.9;
/** On the green inside this distance of the hole: putting. */
const GREEN_R = 3;
type Shot = { from: P; to: P; at: number; ms: number; height: number };
/**
 * One golfer (owner 2026-12-17): four to a group, each with their own ball, pace and pauses, so nobody moves in step.
 * Farthest from the hole plays first; a golfer walks up to their ball only once everyone behind them has played, so the
 * four stay together on the tee, down the fairway and round the green, then the group moves on to the next tee.
 */
type Golfer = { ball: P; pos: P; phase: "wait" | "swing" | "flight" | "walk"; at: number; shot: Shot | null; trail: Shot | null; speed: number; holed: boolean; strokes: number; start: number };
type Group = { hole: number; golfers: Golfer[]; nextAt: number; moving: boolean };

function inRing(p: P, flat: number[]): boolean {
  let inside = false;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    const xi = flat[i], yi = flat[i + 1], xj = flat[j], yj = flat[j + 1];
    if ((yi > p.y) !== (yj > p.y) && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** Dry ground on screen (owner 2026-12-17: nobody ever walks into the water). */
const onLand = (p: P) => inView(p, 1.5) && !inRing(p, C.sea);
const dryWalk = (a: P, b: P) => Array.from({ length: 16 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 15, y: a.y + ((b.y - a.y) * i) / 15 })).every(onLand);
const greenOf = (hole: number) => HOLES[hole][HOLES[hole].length - 1];
const standAt = (ball: P, i: number) => ({ x: ball.x - 0.45 + (i % 2) * 0.1, y: ball.y + 0.15 });
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

/** Where a shot ends up: toward the green (or a carry down the hole), sprayed, but always somewhere you can walk to. */
function landing(hole: number, ball: P): P {
  const line = HOLES[hole], green = greenOf(hole), left = dist(ball, green);
  if (left < GREEN_R) return dist(ball, green) < 1.6 || Math.random() < 0.35 ? green : { x: green.x + rand(-0.6, 0.6), y: green.y + rand(-0.6, 0.6) };
  const aim = left < CARRY * 1.15 ? green : along(line, progressOf(line, ball) + (CARRY * rand(0.85, 1.1)) / (lengthOf(line) || 1));
  const near = left < 9;
  for (let tries = 0; tries < 14; tries++) {
    const calm = tries / 14;
    const wild = !near && Math.random() < 0.18 * (1 - calm);
    const err = (wild ? (Math.random() < 0.5 ? -1 : 1) * rand(0.6, 1.3) : normal() * (near ? 0.18 : 0.34)) * (1 - calm);
    const want = dist(ball, aim) * rand(near ? 0.85 : 0.78, near ? 1.1 : 1.18);
    const angle = Math.atan2(aim.y - ball.y, aim.x - ball.x) + err;
    const to = { x: ball.x + Math.cos(angle) * want, y: ball.y + Math.sin(angle) * want };
    if (onLand(to) && dryWalk(ball, to)) return to;
  }
  return dryWalk(ball, aim) ? aim : green;
}

function teeUp(hole: number, now: number, golfers?: Golfer[]): Group {
  const tee = HOLES[hole][0];
  const spot = (i: number) => ({ x: tee.x + (i - 1.5) * 0.7, y: tee.y + 0.6 });
  return {
    hole, nextAt: now + rand(500, 2500), moving: !!golfers,
    golfers: [0, 1, 2, 3].map((i) => ({
      ball: tee, pos: golfers?.[i].pos ?? spot(i), phase: golfers ? "walk" as const : "wait" as const, at: now + rand(0, 3500),
      shot: null, trail: null, speed: WALK * rand(0.75, 1.25), holed: false, strokes: 0, start: i,
    })),
  };
}

function walkTo(g: Golfer, goal: P, dt: number): boolean {
  const gap = dist(g.pos, goal), move = g.speed * dt;
  if (gap <= move) { g.pos = goal; return true; }
  g.pos = { x: g.pos.x + ((goal.x - g.pos.x) / gap) * move, y: g.pos.y + ((goal.y - g.pos.y) / gap) * move };
  return false;
}

function step(gr: Group, now: number, dt: number) {
  const green = greenOf(gr.hole), tee = HOLES[gr.hole][0];
  const away = (p: P) => dist(p, green);
  if (gr.moving) {
    // Walking to the next tee, each at their own pace and starting when they like.
    let all = true;
    gr.golfers.forEach((g, i) => {
      if (now < g.at) { all = false; return; }
      if (!walkTo(g, { x: tee.x + (i - 1.5) * 0.7, y: tee.y + 0.6 }, dt)) all = false;
    });
    if (all) { gr.moving = false; gr.golfers.forEach((g) => { g.phase = "wait"; g.trail = null; }); gr.nextAt = now + rand(800, 2500); }
    return;
  }
  for (const g of gr.golfers) {
    if (g.phase === "swing" && now >= g.at + 650) {
      g.shot = { from: g.ball, to: landing(gr.hole, g.ball), at: now, ms: 0, height: 0 };
      const len = dist(g.shot.from, g.shot.to), putt = away(g.ball) < GREEN_R;
      g.shot.ms = putt ? 700 + len * 250 : 700 + len * 35; g.shot.height = putt ? 0 : rand(0.22, 0.5);
      g.phase = "flight"; g.strokes += 1;
    } else if (g.phase === "flight" && g.shot && now >= g.shot.at + g.shot.ms) {
      g.trail = g.shot.height ? g.shot : g.trail; g.ball = g.shot.to; g.shot = null; g.phase = "wait";
      if (dist(g.ball, green) < 0.05 || g.strokes >= 8) g.holed = true;
      gr.nextAt = now + rand(900, 2600); g.at = now + rand(300, 2200);
    } else if (g.phase === "wait" && !g.holed && dist(g.pos, standAt(g.ball, g.start)) > 0.05) {
      // Walk up only once nobody still to play is behind me.
      const behind = gr.golfers.some((o) => o !== g && !o.holed && away(o.ball) > away(g.pos) - 0.3);
      if (!behind && now >= g.at) g.phase = "walk";
    } else if (g.phase === "walk") {
      if (walkTo(g, standAt(g.ball, g.start), dt)) { g.phase = "wait"; g.at = now + rand(400, 1800); }
    }
  }
  // Next to play: farthest from the hole, standing at their ball, nobody else's ball in the air.
  if (gr.golfers.some((g) => g.phase === "swing" || g.phase === "flight") || now < gr.nextAt) return;
  const ready = gr.golfers.filter((g) => !g.holed);
  if (!ready.length) {
    // Everyone's holed out: on to the next tee.
    const next = PLAYED[(PLAYED.indexOf(gr.hole) + 1) % PLAYED.length];
    Object.assign(gr, teeUp(next, now, gr.golfers));
    return;
  }
  const first = ready.reduce((a, b) => (away(b.ball) > away(a.ball) ? b : a));
  if (first.phase === "wait" && dist(first.pos, standAt(first.ball, first.start)) < 0.05) { first.phase = "swing"; first.at = now; }
}

/** Holes whose green is on screen: the groups and carts stay on these. */
const PLAYED = HOLES.map((h, i) => (inView(h[h.length - 1], 4) && inView(h[0], 3) ? i : -1)).filter((i) => i >= 0);
/** A cart roams the course (owner 2026-12-17: no cart paths): beside each hole from tee to green, then on to the next
 *  hole's tee, round and round like a real round. Each cart keeps its own side and distance off the fairway. */
type Cart = { hole: number; route: P[]; f: number; length: number; tint: string; side: number };
function cartLeg(hole: number, side: number, from?: P): Pick<Cart, "hole" | "route" | "f" | "length"> {
  const h = HOLES[hole];
  const beside = h.map((p, i) => {
    const q = h[Math.min(h.length - 1, i + 1)], o = h[Math.max(0, i - 1)], a = Math.atan2(q.y - o.y, q.x - o.x) + Math.PI / 2;
    return { x: p.x + Math.cos(a) * side, y: p.y + Math.sin(a) * side };
  });
  const route = from ? [from, ...beside] : beside;
  return { hole, route, f: 0, length: Math.max(1, lengthOf(route)) };
}

const Course = memo(function Course() {
  return <G>
    <Rect x={0} y={0} width={VB} height={VB} fill="#24402d" />
    {/* The sea, its islands, and a strip of sand along the water's edge. */}
    <Path d={d(C.sea)} fill="#2f5d7c" />
    {C.islands.map((c, i) => <Path key={`i${i}`} d={d(c)} fill="#24402d" stroke="#c9b98a" strokeWidth={0.8} />)}
    {C.coast.map((c, i) => <Path key={`c${i}`} d={d(c, false)} stroke="#c9b98a" strokeWidth={2.4} fill="none" strokeLinejoin="round" />)}
    {C.boundary.map((b, i) => <Path key={`b${i}`} d={d(b)} fill="#2c5a3a" />)}
    {C.rough.map((r, i) => <Path key={`r${i}`} d={d(r)} fill="#346b42" />)}
    {C.fairway.map((f, i) => <Path key={`f${i}`} d={d(f)} fill="#5c9f5a" stroke="#4b8a4b" strokeWidth={0.4} />)}
    {C.tee.map((t, i) => <Path key={`t${i}`} d={d(t)} fill="#79bd6e" />)}
    {C.green.map((g, i) => <Path key={`g${i}`} d={d(g)} fill="#8fd17f" stroke="#5c9f5a" strokeWidth={0.4} />)}
    {C.bunker.map((b, i) => <Path key={`k${i}`} d={d(b)} fill="#e6d3a1" />)}
    {C.water.map((w, i) => <Path key={`w${i}`} d={d(w)} fill="#3f7fa6" />)}
    {HOLES.map((h, i) => { const g = h[h.length - 1]; return <G key={`h${i}`}>
      <Line x1={g.x} y1={g.y} x2={g.x} y2={g.y - 4} stroke="#fbf8f1" strokeWidth={0.3} />
      <Path d={`M${g.x},${g.y - 4} L${g.x + 1.8},${g.y - 3.4} L${g.x},${g.y - 2.8} Z`} fill="#d64545" />
    </G>; })}
    <SvgText x={VIEW.x + VIEW.w - 14} y={VIEW.y + VIEW.h - 2} fontSize={3} fill="#fbf8f1" opacity={0.6} textAnchor="end">© OpenStreetMap</SvgText>
  </G>;
});

const INK = "#ffffff";
/** A tiny golfer (owner 2026-12-17: way smaller): about 1.4 units tall. */
function Figure({ p, swing, walking, t }: { p: P; swing: number | null; walking: boolean; t: number }) {
  const leg = walking ? Math.sin(t / 130) * 0.22 : 0;
  const hip = { x: p.x, y: p.y - 0.55 }, sh = { x: p.x, y: p.y - 1.1 };
  const a = swing ?? 0.3, hands = { x: sh.x - Math.sin(a * 2.6) * 0.5, y: sh.y + Math.cos(a * 2.6) * 0.5 };
  return <G>
    <Line x1={hip.x} y1={hip.y} x2={p.x - 0.2 + leg} y2={p.y} stroke={INK} strokeWidth={0.16} strokeLinecap="round" />
    <Line x1={hip.x} y1={hip.y} x2={p.x + 0.2 - leg} y2={p.y} stroke={INK} strokeWidth={0.16} strokeLinecap="round" />
    <Line x1={sh.x} y1={sh.y} x2={hip.x} y2={hip.y} stroke={INK} strokeWidth={0.16} strokeLinecap="round" />
    <Circle cx={p.x} cy={p.y - 1.38} r={0.2} fill={INK} />
    <Line x1={sh.x} y1={sh.y} x2={hands.x} y2={hands.y} stroke={INK} strokeWidth={0.13} strokeLinecap="round" />
    {swing !== null && <Line x1={hands.x} y1={hands.y} x2={hands.x - Math.sin(a * 3) * 0.65} y2={hands.y + Math.cos(a * 3) * 0.65} stroke={colors.goldBright} strokeWidth={0.1} />}
  </G>;
}

function arc(s: Shot, upTo: number) {
  const len = dist(s.from, s.to), lift = len * s.height;
  return Array.from({ length: 18 }, (_, i) => {
    const u = (i / 17) * upTo;
    return { x: s.from.x + (s.to.x - s.from.x) * u, y: s.from.y + (s.to.y - s.from.y) * u - Math.sin(Math.PI * u) * lift };
  });
}
const line = (ps: P[]) => ps.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** Groups on every other hole, spread out so the whole course is busy. */
const START_HOLES = PLAYED;
const CART_COUNT = 9;

export function CourseFlyover({ style }: { style?: object }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [, setFrame] = useState(0);
  const [still, setStill] = useState(true);
  const now = useRef(0);
  const groups = useRef<Group[]>(START_HOLES.map((h) => teeUp(h, 0)));
  const carts = useRef<Cart[]>(Array.from({ length: CART_COUNT }, (_, i) => {
    const side = (i % 2 ? 1 : -1) * (6 + Math.random() * 4);
    return { ...cartLeg(PLAYED[i % PLAYED.length], side), f: Math.random() * 0.9, tint: i % 3 === 1 ? colors.goldBright : "#f4f0e4", side };
  }));
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (live) setStill(on); }).catch(() => setStill(false));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
    return () => { live = false; sub.remove(); };
  }, []);
  useEffect(() => {
    if (still) return;
    let frame = 0, last = Date.now(), drawn = 0;
    const tick = () => {
      const at = Date.now(), dt = Math.min(0.1, (at - last) / 1000);
      last = at; now.current += dt * 1000;
      for (const g of groups.current) step(g, now.current, dt);
      for (const c of carts.current) {
        // Slowly toward its next spot; then it picks another hole and drives on.
        c.f += (CART_SPEED * dt) / c.length;
        if (c.f >= 1) Object.assign(c, cartLeg((c.hole + 1) % HOLES.length, c.side, c.route[c.route.length - 1]));
      }
      // About 30 frames a second is smooth enough for tiny figures and keeps the phone cool.
      if (at - drawn > 32) { drawn = at; setFrame((n) => n + 1); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still]);

  const t = now.current;
  return <View style={[StyleSheet.absoluteFill, styles.back, style]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {size.w > 0 && <Svg width={size.w} height={size.h} viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} preserveAspectRatio="xMidYMid slice">
      <Course />
      {carts.current.map((c, i) => {
        const p = along(c.route, c.f), deg = (p.angle * 180) / Math.PI;
        return <G key={`cart${i}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg.toFixed(0)})`}>
          <Rect x={-0.6} y={-0.33} width={1.2} height={0.66} rx={0.15} fill={c.tint} />
          <Rect x={-0.28} y={-0.25} width={0.55} height={0.5} rx={0.1} fill="#222" opacity={0.35} />
        </G>;
      })}
      {groups.current.map((gr, gi) => <G key={`g${gi}`}>
        {gr.golfers.map((g, i) => {
          const sh = g.shot, u = sh ? clamp((t - sh.at) / sh.ms) : 0, flown = sh && sh.height ? 1 - (1 - u) ** 2 : u;
          const live = sh ? arc(sh, flown) : [], tip = live[live.length - 1];
          const swing = g.phase === "swing" ? clamp((t - g.at) / 650) * 1.4 - 0.4 : g.phase === "flight" && sh && sh.height && u < 0.12 ? -u * 6 : null;
          return <G key={i}>
            {g.trail && !gr.moving && <Path d={line(arc(g.trail, 1))} stroke={colors.goldBright} strokeWidth={0.18} fill="none" opacity={0.3} />}
            {sh && sh.height > 0 && <Path d={line(live)} stroke={colors.goldBright} strokeWidth={0.24} fill="none" opacity={0.95} />}
            {sh && tip && <Circle cx={tip.x} cy={tip.y} r={0.2} fill={colors.white} />}
            {!sh && !g.holed && !gr.moving && <Circle cx={g.ball.x} cy={g.ball.y} r={0.18} fill={colors.white} />}
            <Figure p={g.pos} t={t + i * 170} walking={g.phase === "walk" || (gr.moving && t >= g.at)} swing={swing} />
          </G>;
        })}
      </G>)}
    </Svg>}
  </View>;
}

const styles = StyleSheet.create({ back: { backgroundColor: "#24402d" } });
