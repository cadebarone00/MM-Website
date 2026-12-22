import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { colors } from "~/lib/theme.ts";

/**
 * On The Range's little golfer (owner 2026-12-10): a thick stick figure on the left swings every 8 seconds, and when the
 * club comes through, the ball's flight traces across the box — a different height and length each time. Shots stay
 * on the range; after 10 swings they fade and it starts over. Drawn with
 * SVG, one frame per screen refresh; holds still at address when Reduce Motion is on.
 */
const CYCLE_MS = 8000;
// The swing's timeline (ms into each 8 s): address, backswing, top, downswing to impact, follow-through.
const BACK_START = 500, TOP = 1500, DOWN_START = 1700, IMPACT = 1950, FINISH = 2300;
const FLIGHT_MS = 1500, FADE_START = 6800, FADE_END = 7600;
/** Swings before the shots on the range are cleared. */
const SWINGS = 10;
const BACK_ANGLE = 150, FINISH_ANGLE = -140;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** The arms' angle from straight down (positive = back, toward the left of the screen). */
function armAngle(ms: number): number {
  if (ms < BACK_START) return 0;
  if (ms < TOP) return BACK_ANGLE * ease(clamp((ms - BACK_START) / (TOP - BACK_START)));
  if (ms < DOWN_START) return BACK_ANGLE;
  if (ms < IMPACT) return BACK_ANGLE * (1 - clamp((ms - DOWN_START) / (IMPACT - DOWN_START)) ** 2);
  if (ms < FINISH) return FINISH_ANGLE * ease(clamp((ms - IMPACT) / (FINISH - IMPACT)));
  return FINISH_ANGLE;
}

/** A new shot each swing: how high (share of the box) and how far (share of the room to the right). */
/** The flag (owner 2026-12-10): shots land around it, about two in three within one standard deviation of the pin. */
const FLAG_AT = 0.7, SPREAD = 0.11;
/** A bell-curve number (mean 0, standard deviation 1). */
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
/** Yardage markers (share of the room) and balls already lying out on the range. */
const MARKERS = [{ at: 0.3, label: "50" }, { at: 0.5, label: "100" }, { at: 0.9, label: "150" }];
const SCATTER = [0.18, 0.27, 0.41, 0.46, 0.58, 0.63, 0.77, 0.83, 0.95];
/** A soft line of treetops along the far end of the range. */
function treeLine(width: number, ground: number): string {
  // Only the far half of the range has trees, so they sit "out there" and stay clear of the golfer.
  const from = Math.round(width * 0.45);
  let d = `M${from},${ground}`;
  for (let x = from; x <= width; x += 9) d += ` Q${x + 4.5},${ground - 9 - ((x * 7) % 5)} ${x + 9},${ground - 4}`;
  return `${d} L${width},${ground} Z`;
}

/** Landing this close to the pin (share of the room) drops in — about 1 swing in 12. */
const HOLE = 0.012;
const newShot = () => {
  const length = Math.min(0.98, Math.max(0.3, FLAG_AT + SPREAD * normal()));
  const height = 0.25 + Math.random() * 0.75, landing = Math.abs(length - FLAG_AT) < HOLE ? FLAG_AT : length;
  // High, short shots (wedges) spin back a little after they land (owner 2026-12-10).
  const back = height > 0.65 && landing < FLAG_AT ? 0.025 + Math.random() * 0.035 : 0;
  return { height, length: landing, back };
};
/** An ace (owner 2026-12-10): once it drops, the golfer jumps up and down with his arms up. */
const CELEBRATE_MS = 1800, JUMP_MS = 450;
/** A bad miss (owner 2026-12-10): landing this far from the pin (share of the room, ~1.5 spreads) and he snaps the club
 *  over his knee and throws both halves. About 1 swing in 7. Timeline after the ball lands: lift + bend, snap, throw. */
/** How long a wedge takes to spin back after landing. */
const SPIN_MS = 750;
type Shot = { height: number; length: number; back: number };
const BAD_MISS = 0.16, SNAP_AT = 650, THROW_AT = 800, TANTRUM_MS = 2200;

export function RangeSwing({ height = 70 }: { height?: number }) {
  const [width, setWidth] = useState(0);
  const [ms, setMs] = useState(0);
  const [still, setStill] = useState(true);
  const shot = useRef(newShot());
  // Earlier shots stay drawn (owner 2026-12-10); after 10 swings (~80 s) they fade and the range starts over.
  const earlier = useRef<Shot[]>([]);
  const cycle = useRef(-1);

  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (live) setStill(on); }).catch(() => setStill(false));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
    return () => { live = false; sub.remove(); };
  }, []);
  useEffect(() => {
    if (still) { setMs(0); return; }
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const n = Math.floor(elapsed / CYCLE_MS);
      if (n !== cycle.current) {
        if (cycle.current >= 0) earlier.current = n % SWINGS === 0 ? [] : [...earlier.current, shot.current];
        cycle.current = n; shot.current = newShot();
      }
      setMs(elapsed % CYCLE_MS);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still]);

  // The golfer (tiny, owner 2026-12-10): feet on the ground line, face-on, the target to the right. S scales him.
  const S = 0.25, ground = height - 2, x = 22;
  const hip = { x, y: ground - 20 * S }, shoulder = { x, y: ground - 38 * S }, head = { x, y: ground - 47 * S };
  const landed = IMPACT + FLIGHT_MS;
  const celebrating = shot.current.length === FLAG_AT && ms >= landed && ms < landed + CELEBRATE_MS;
  const angry = Math.abs(shot.current.length - FLAG_AT) > BAD_MISS && ms >= landed && ms < landed + TANTRUM_MS;
  const tantrum = angry ? ms - landed : 0;
  const jump = celebrating ? -Math.abs(Math.sin(((ms - landed) / JUMP_MS) * Math.PI)) * 5 : 0;
  const angle = celebrating ? Math.PI : (armAngle(ms) * Math.PI) / 180;
  // Wrists hinge on the way back; after impact they release hard, so the club whips past the arms into the finish.
  const release = ms >= IMPACT ? -1.5 * ease(clamp((ms - IMPACT) / (FINISH - IMPACT + 150))) : 0;
  const hinge = celebrating ? 0 : ms < IMPACT ? (Math.max(0, armAngle(ms)) / BACK_ANGLE) * 0.9 : release;
  const dir = (a: number) => ({ x: -Math.sin(a), y: Math.cos(a) });
  const hands = { x: shoulder.x + 17 * S * dir(angle).x, y: shoulder.y + 17 * S * dir(angle).y };
  const clubHead = { x: hands.x + 21 * S * dir(angle + hinge).x, y: hands.y + 21 * S * dir(angle + hinge).y };
  const ball = { x: x + 2, y: ground - 0.5 };

  // The shot: a curve from the ball to where it lands, drawn as it flies, gone before the next swing.
  const room = Math.max(0, width - ball.x - 10);
  // A golf shot, not a parabola (owner 2026-12-10): it climbs on a fairly straight line, peaks about 60% of the way out,
  // then drops more steeply. `u` is the share of the distance flown; the apex height is the shot's share of the room.
  const APEX_AT = 0.62;
  const heightAt = (u: number) => u <= APEX_AT
    ? 1 - (1 - u / APEX_AT) ** 1.6
    : 1 - ((u - APEX_AT) / (1 - APEX_AT)) ** 2.3;
  const curve = (sh: { height: number; length: number }, upTo: number) => {
    const distance = room * sh.length, peak = (ground - 2) * sh.height;
    return Array.from({ length: 41 }, (_, i) => { const u = (i / 40) * upTo; return { x: ball.x + distance * u, y: ball.y - peak * heightAt(u) }; });
  };
  const pathOf = (points: { x: number; y: number }[]) => points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const flight = clamp((ms - IMPACT) / FLIGHT_MS);
  const flown = ms >= IMPACT ? 1 - (1 - flight) ** 2 : 0;
  const points = curve(shot.current, flown);
  const trace = pathOf(points);
  // The whole range fades only at the end of the 10th swing, just before it starts over.
  const lastSwing = cycle.current % SWINGS === SWINGS - 1;
  const fade = lastSwing ? 1 - clamp((ms - FADE_START) / (FADE_END - FADE_START)) : 1;
  const inFlight = ms >= IMPACT && flight < 1;
  const tip = points[points.length - 1];

  const ink = colors.cream, gold = colors.goldBright;
  return (
    <View style={{ height }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {width > 0 && <Svg width={width} height={height}>
        {/* The driving range (owner 2026-12-10): trees far off, the grass, yardage markers, balls out on the range, and
            the golfer's mat and bucket. Kept small and quiet so the swing and the shots stand out. */}
        <Path d={treeLine(width, ground)} fill="#0f2f23" opacity={0.9} />
        <Rect x={0} y={ground - 1} width={width} height={height - ground + 1} fill="#2e6b47" />
        <Line x1={0} y1={ground - 1} x2={width} y2={ground - 1} stroke="#4f9a5e" strokeWidth={0.8} opacity={0.8} />
        {room > 0 && MARKERS.map(({ at, label }) => { const mx = ball.x + room * at; return <G key={label}>
          <Line x1={mx} y1={ground - 1} x2={mx} y2={ground - 7} stroke={ink} strokeWidth={0.7} opacity={0.55} />
          <SvgText x={mx} y={ground - 9} fontSize={6} fill={ink} opacity={0.55} textAnchor="middle">{label}</SvgText>
        </G>; })}
        {room > 0 && SCATTER.map((f, i) => <Circle key={i} cx={ball.x + room * f} cy={ground - 1.2} r={0.9} fill={colors.white} opacity={0.5} />)}
        {room > 0 && earlier.current.map((sh, i) => <Circle key={`b${i}`} cx={ball.x + room * (sh.length - sh.back)} cy={ground - 1.2} r={1} fill={colors.white} opacity={sh.length === FLAG_AT ? 0 : 0.75 * fade} />)}
        <Rect x={x - 7} y={ground - 1.6} width={14} height={1.6} rx={0.5} fill="#7a8f6f" />
        <Path d={`M${x - 13},${ground - 1} L${x - 12},${ground - 5} L${x - 8},${ground - 5} L${x - 7},${ground - 1} Z`} fill={colors.gold} opacity={0.9} />
        <Circle cx={x - 11} cy={ground - 5.4} r={0.9} fill={colors.white} /><Circle cx={x - 9.2} cy={ground - 5.6} r={0.9} fill={colors.white} />
        {/* The flag at the middle of where the shots land */}
        {room > 0 && (() => { const fx = ball.x + room * FLAG_AT; return <>
          <Line x1={fx} y1={ground} x2={fx} y2={ground - 11} stroke={ink} strokeWidth={0.9} strokeLinecap="round" />
          <Path d={`M${fx},${ground - 11} L${fx + 5},${ground - 9} L${fx},${ground - 7} Z`} fill="#d64545" />
        </>; })()}
        {/* Earlier shots stay on the range (dimmer), then this swing's shot */}
        {earlier.current.map((sh, i) => <Path key={i} d={pathOf(curve(sh, 1))} stroke={gold} strokeWidth={1} strokeLinecap="round" fill="none" opacity={0.45 * fade} />)}
        {flown > 0 && <Path d={trace} stroke={gold} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.95 * fade} />}
        {inFlight && <Circle cx={tip.x} cy={tip.y} r={1.3} fill={colors.white} />}
        {/* After landing: the ball sits where it stopped, a wedge first spinning back toward the golfer. */}
        {room > 0 && ms >= landed && shot.current.length !== FLAG_AT && (() => {
          const spun = shot.current.back * ease(clamp((ms - landed) / SPIN_MS));
          return <Circle cx={ball.x + room * (shot.current.length - spun)} cy={ground - 1.2} r={1.3} fill={colors.white} opacity={fade} />;
        })()}
        {ms < IMPACT && <Circle cx={ball.x} cy={ball.y} r={1.3} fill={colors.white} />}
        {/* The golfer (jumps after an ace) */}
        <G transform={`translate(0, ${jump.toFixed(2)})`}>
        <Circle cx={head.x} cy={head.y} r={1.9} fill={ink} />
        <Line x1={shoulder.x} y1={shoulder.y - 0.8} x2={hip.x} y2={hip.y} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
        <Line x1={hip.x} y1={hip.y} x2={x - 2} y2={ground} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
        {angry && tantrum < THROW_AT
          // Knee up for the snap.
          ? <><Line x1={hip.x} y1={hip.y} x2={x + 3} y2={hip.y + 1.5} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
              <Line x1={x + 3} y1={hip.y + 1.5} x2={x + 2.5} y2={ground - 2} stroke={ink} strokeWidth={1.6} strokeLinecap="round" /></>
          : <Line x1={hip.x} y1={hip.y} x2={x + 2} y2={ground} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />}
        {angry ? (() => {
          // The club across his raised knee, bending until it snaps, then both halves thrown away, spinning.
          const knee = { x: x + 3, y: hip.y + 0.5 }, half = 10.5 * S;
          const bend = clamp((tantrum - 300) / (SNAP_AT - 300)) * 0.9;
          const lineAt = (c: { x: number; y: number }, a: number) => ({ x1: c.x - Math.cos(a) * half / 2, y1: c.y - Math.sin(a) * half / 2, x2: c.x + Math.cos(a) * half / 2, y2: c.y + Math.sin(a) * half / 2 });
          if (tantrum < THROW_AT) {
            // Hands on each end pulling down over the knee.
            const lEnd = { x: knee.x - Math.cos(bend) * half, y: knee.y - Math.sin(bend) * half }, rEnd = { x: knee.x + Math.cos(bend) * half, y: knee.y - Math.sin(bend) * half };
            return <>
              <Line x1={shoulder.x} y1={shoulder.y} x2={lEnd.x} y2={lEnd.y} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
              <Line x1={shoulder.x} y1={shoulder.y} x2={rEnd.x} y2={rEnd.y} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
              <Line x1={knee.x} y1={knee.y} x2={lEnd.x} y2={lEnd.y} stroke={gold} strokeWidth={1} strokeLinecap="round" />
              <Line x1={knee.x} y1={knee.y} x2={rEnd.x} y2={rEnd.y} stroke={gold} strokeWidth={1} strokeLinecap="round" />
            </>;
          }
          // Thrown: each half flies up and away (one back, one forward), spinning, and falls to the grass.
          const t = (tantrum - THROW_AT) / 1000;
          const fly = (vx: number, vy: number, spin: number) => {
            const y = knee.y - 4 + (-vy * t + 30 * t * t), down = y >= ground - 1;
            // Once a half hits the grass it lies flat and stops (no more spin or slide).
            const landT = (vy + Math.sqrt(vy * vy + 120 * (ground - 1 - knee.y + 4))) / 60;
            const c = { x: knee.x + vx * (down ? landT : t), y: down ? ground - 1 : y };
            return lineAt(c, down ? 0 : spin * t);
          };
          const a = fly(-14, 22, 9), b = fly(26, 26, -11);
          const throwArm = { x: shoulder.x + 4, y: shoulder.y - 3 };
          return <>
            <Line x1={shoulder.x} y1={shoulder.y} x2={throwArm.x} y2={throwArm.y} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
            <Line x1={shoulder.x} y1={shoulder.y} x2={shoulder.x - 3} y2={shoulder.y + 3} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
            <Line {...a} stroke={gold} strokeWidth={1} strokeLinecap="round" />
            <Line {...b} stroke={gold} strokeWidth={1} strokeLinecap="round" />
          </>;
        })() : celebrating ? (() => {
          // Both arms up in a V; the right hand holds the club straight up (owner 2026-12-10).
          const arm = 17 * S, at = (a: number, from: { x: number; y: number }, len: number) => ({ x: from.x + len * dir(a).x, y: from.y + len * dir(a).y });
          const left = at(Math.PI - 0.5, shoulder, arm), right = at(Math.PI + 0.5, shoulder, arm), club = at(Math.PI + 0.15, right, 21 * S);
          return <>
            <Line x1={shoulder.x} y1={shoulder.y} x2={left.x} y2={left.y} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
            <Line x1={shoulder.x} y1={shoulder.y} x2={right.x} y2={right.y} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
            <Line x1={right.x} y1={right.y} x2={club.x} y2={club.y} stroke={gold} strokeWidth={1} strokeLinecap="round" />
          </>;
        })() : <>
          <Line x1={shoulder.x} y1={shoulder.y} x2={hands.x} y2={hands.y} stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={hands.x} y1={hands.y} x2={clubHead.x} y2={clubHead.y} stroke={gold} strokeWidth={1} strokeLinecap="round" />
        </>}
        </G>
      </Svg>}
    </View>
  );
}
