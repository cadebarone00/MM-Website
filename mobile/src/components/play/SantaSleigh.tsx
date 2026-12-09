import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { msToNextSanta, santaFliesTonight, santaProgress, SANTA_FLIGHT_MS } from "~/lib/boardSkin.ts";
import { mixColor } from "~/lib/sky.ts";

/**
 * Christmas skin (project_specs.md "Play leaderboard skins", owner 2026-12-08): Santa waving from his sleigh, pulled by
 * Rudolph and 8 reindeer in pairs, flies across the sky right → left for 12 seconds at every quarter hour on the phone's
 * clock (:00, :15, :30, :45), only once it's dark (owner 2026-12-08). Opening the tab mid-flight joins the flight where it is. Our own drawing, facing left.
 * `moving` false (tab hidden / Reduce Motion) = no flights. `kick` (simulator) sends him right now.
 */

/** The drawing's own canvas (viewBox units) and its size on screen. */
const ART_W = 290;
const ART_H = 56;
const SHOWN_W = 210;
const K = SHOWN_W / ART_W;
const SHOWN_H = ART_H * K;

type Palette = { fur: string; furBack: string; chest: string; antler: string; harness: string; bell: string; leg: string;
  sleigh: string; trim: string; suit: string; white: string; skin: string; sack: string; rein: string; eye: string };

const DAY: Palette = { fur: "#8a5a35", furBack: "#6e4628", chest: "#efe6d6", antler: "#c9a679", harness: "#b3202a", bell: "#e3c27f", leg: "#5c3a20",
  sleigh: "#8b1f1f", trim: "#d9b44a", suit: "#c8202a", white: "#f7f3ec", skin: "#f1c9a5", sack: "#2f6b3a", rein: "#b3202a", eye: "#1a1a1a" };
/**
 * At night he's a dark, mysterious shape with just a hint of his real colors, so you can only just make him out; only
 * Rudolph's nose is lit (owner 2026-12-08: full silhouette was a bit too hidden, moonlit colors too much).
 * NIGHT_HINT = how much of his real color shows through (0 = pure silhouette).
 */
const SHADE = "#0a0d14";
const NIGHT_HINT = 0.22;
const NIGHT: Palette = Object.fromEntries(Object.entries(DAY).map(([k, v]) => [k, mixColor(SHADE, v, NIGHT_HINT)])) as Palette;

/** Where each reindeer stands (body center, viewBox units). Back of each pair = a little higher, smaller, darker. */
const RUDOLPH_X = 30;
type Deer = { x: number; y: number; s: number; back?: boolean; rudolph?: boolean };
const TEAM: Deer[] = [
  ...[0, 1, 2, 3].map((i) => ({ x: 77 + i * 42, y: 27, s: 0.9, back: true })),
  ...[0, 1, 2, 3].map((i) => ({ x: 70 + i * 42, y: 34, s: 1 })),
  { x: RUDOLPH_X, y: 34, s: 1, rudolph: true },
];
const SLEIGH = { x: 252, y: 40 };
/** Rudolph's nose on screen (points), for the glow. */
const NOSE = { x: (RUDOLPH_X - 20) * K, y: (34 - 10) * K };

export function SantaFlyover({ width, horizonY, night, moving, kick = 0 }: {
  width: number; horizonY: number;
  /** 0 = day … 1 = night (sky.ts). */
  night: number;
  moving: boolean;
  kick?: number;
}) {
  const [flight, setFlight] = useState<{ from: number; id: number } | null>(null);
  const run = useRef(new Animated.Value(0)).current;
  const step = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  // The clock flights only happen at night; read the latest sky without restarting the clock watch.
  const dark = useRef(santaFliesTonight(night));
  dark.current = santaFliesTonight(night);

  // Watch the clock: fly now if a flight is under way, then wake at the next quarter hour.
  useEffect(() => {
    if (!moving) { setFlight(null); return; }
    let timer: ReturnType<typeof setTimeout>;
    const plan = () => {
      const now = new Date();
      const p = santaProgress(now);
      if (p !== null && dark.current) setFlight({ from: p, id: now.getTime() });
      timer = setTimeout(plan, msToNextSanta(now) + 50);
    };
    plan();
    return () => clearTimeout(timer);
  }, [moving]);

  // Simulator: Send Santa now.
  useEffect(() => { if (kick > 0 && moving) setFlight({ from: 0, id: Date.now() }); }, [kick, moving]);

  useEffect(() => {
    if (!flight) return;
    run.setValue(flight.from);
    const fly = Animated.timing(run, { toValue: 1, duration: (1 - flight.from) * SANTA_FLIGHT_MS, easing: Easing.linear, useNativeDriver: true });
    const gallop = Animated.loop(Animated.timing(step, { toValue: 1, duration: 380, easing: Easing.linear, useNativeDriver: true }));
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 450, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0, duration: 450, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    gallop.start(); pulse.start();
    fly.start(({ finished }) => { if (finished) setFlight((f) => (f?.id === flight.id ? null : f)); });
    return () => { fly.stop(); gallop.stop(); pulse.stop(); };
  }, [flight, run, step, glow]);

  if (!flight || !width) return null;
  const colors = santaFliesTonight(night) ? NIGHT : DAY;
  // Right edge → left edge on a gentle climbing arc, with a slow bob.
  const x = run.interpolate({ inputRange: [0, 1], outputRange: [width + 10, -SHOWN_W - 10] });
  const y = run.interpolate({ inputRange: [0, 0.5, 1], outputRange: [horizonY * 0.5, horizonY * 0.4, horizonY * 0.33] });
  const bob = run.interpolate({ inputRange: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], outputRange: [0, -2, 0, 2, 0, -2, 0, 2, 0] });
  const poseA = step.interpolate({ inputRange: [0, 0.499, 0.5, 1], outputRange: [1, 1, 0, 0] });
  const poseB = step.interpolate({ inputRange: [0, 0.499, 0.5, 1], outputRange: [0, 0, 1, 1] });

  return (
    <Animated.View pointerEvents="none" accessible={false} style={[styles.team, { transform: [{ translateX: x }, { translateY: y }, { translateY: bob }, { rotate: "3deg" }] }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: poseA }]}><Legs pose="reach" c={colors} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: poseB }]}><Legs pose="tuck" c={colors} /></Animated.View>
      <Svg width={SHOWN_W} height={SHOWN_H} viewBox={`0 0 ${ART_W} ${ART_H}`} style={StyleSheet.absoluteFill}>
        <Reins c={colors} />
        {TEAM.map((d, i) => <Reindeer key={i} d={d} c={colors} />)}
        <Sleigh c={colors} />
      </Svg>
      <Animated.View style={[styles.nose, { left: NOSE.x - 3.5, top: NOSE.y - 3.5, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }]} />
    </Animated.View>
  );
}

/** The red lines from the sleigh to every reindeer's harness. */
function Reins({ c }: { c: Palette }) {
  const front = TEAM.filter((d) => !d.back).sort((a, b) => a.x - b.x).map((d) => `${d.x - 4 * d.s},${d.y}`);
  const back = TEAM.filter((d) => d.back).sort((a, b) => a.x - b.x).map((d) => `${d.x - 4 * d.s},${d.y}`);
  const start = `${SLEIGH.x - 26},${SLEIGH.y - 6}`;
  return (
    <G stroke={c.rein} strokeWidth={0.8} fill="none" opacity={0.9}>
      <Path d={`M${start} L${front.reverse().join(" L")}`} />
      <Path d={`M${start} L${back.reverse().join(" L")}`} />
    </G>
  );
}

/** One reindeer facing left (no legs: those are drawn in the two gallop poses). */
function Reindeer({ d, c }: { d: Deer; c: Palette }) {
  const fur = d.back ? c.furBack : c.fur;
  return (
    <G transform={`translate(${d.x} ${d.y}) scale(${d.s})`}>
      <Path d="M-14,-12 L-12,-19 M-12,-16 L-9,-18 M-15,-12 L-17,-19 M-16,-16 L-19,-17 M-12.5,-18 L-10,-21 M-16.5,-18 L-18,-21" stroke={c.antler} strokeWidth={1} strokeLinecap="round" fill="none" />
      <Path d="M-6,-3 L-11,-11 L-13,-12 L-12,-8 L-9,0 Z" fill={fur} />
      <Ellipse cx={-16} cy={-10} rx={4.2} ry={2.6} fill={fur} />
      <Ellipse cx={0} cy={0} rx={11} ry={5} fill={fur} />
      <Path d="M10,-3 L13,-5 L12,-1 Z" fill={c.chest} />
      <Ellipse cx={-8} cy={1} rx={3} ry={3.4} fill={c.chest} />
      <Path d="M-5,-5 L-3,5" stroke={c.harness} strokeWidth={1.6} />
      <Path d="M-11,-8 L-13,-11" stroke={c.harness} strokeWidth={1.2} />
      <Circle cx={-4.6} cy={-1.5} r={0.8} fill={c.bell} />
      <Circle cx={-3.8} cy={2} r={0.8} fill={c.bell} />
      <Circle cx={-17} cy={-10.8} r={0.6} fill={c.eye} />
      {d.rudolph && <Circle cx={-20} cy={-10} r={1.7} fill="#e3262d" />}
    </G>
  );
}

/** All reindeer legs in one gallop pose: legs stretched out (reach) or folded under (tuck). */
function Legs({ pose, c }: { pose: "reach" | "tuck"; c: Palette }) {
  const legs = LEGS[pose];
  return <Svg width={SHOWN_W} height={SHOWN_H} viewBox={`0 0 ${ART_W} ${ART_H}`}><LegPaths legs={legs} c={c} /></Svg>;
}

function LegPaths({ legs, c }: { legs: string; c: Palette }) {
  return <>{TEAM.map((d, i) => (
    <G key={i} transform={`translate(${d.x} ${d.y}) scale(${d.s})`}>
      <Path d={legs} stroke={d.back ? c.leg : c.fur} strokeWidth={1.7} strokeLinecap="round" fill="none" />
    </G>
  ))}</>;
}

const LEGS = { reach: "M-8,3 L-15,6 M-6,3 L-12,8 M7,3 L14,6 M9,2 L16,4", tuck: "M-8,3 L-10,9 M-6,3 L-6,9 M7,3 L5,9 M9,2 L10,8" } as const;

/** The whole team standing still in one pose, at any size (simulator previews / pictures of the art). */
export function SantaArt({ width = SHOWN_W, pose = "reach", night = false }: { width?: number; pose?: "reach" | "tuck"; night?: boolean }) {
  const c = night ? NIGHT : DAY;
  return (
    <Svg width={width} height={(width * ART_H) / ART_W} viewBox={`0 0 ${ART_W} ${ART_H}`}>
      <LegPaths legs={LEGS[pose]} c={c} />
      <Reins c={c} />
      {TEAM.map((d, i) => <Reindeer key={i} d={d} c={c} />)}
      <Sleigh c={c} />
      <Circle cx={RUDOLPH_X - 20} cy={24} r={2.4} fill="#ff3b3b" opacity={0.6} />
    </Svg>
  );
}

/** The sleigh with Santa waving and his sack of presents, facing left. */
function Sleigh({ c }: { c: Palette }) {
  return (
    <G transform={`translate(${SLEIGH.x} ${SLEIGH.y})`}>
      {/* Presents peeking out the back. */}
      <Rect x={14} y={-17} width={8} height={7} fill={c.sack} />
      <Rect x={20} y={-15} width={7} height={6} fill={c.harness} />
      <Path d="M18,-17 L18,-10 M23.5,-15 L23.5,-9" stroke={c.bell} strokeWidth={0.8} />
      {/* Santa: body, beard, face, hat, waving arm. */}
      <Ellipse cx={3} cy={-14} rx={8} ry={8} fill={c.suit} />
      <Circle cx={-3} cy={-20} r={4.2} fill={c.white} />
      <Circle cx={-2.5} cy={-23.5} r={3.2} fill={c.skin} />
      <Path d="M-6.5,-25.5 L1.5,-25.5 L6,-31 Z" fill={c.suit} />
      <Rect x={-7} y={-26.5} width={9} height={2.2} rx={1.1} fill={c.white} />
      <Circle cx={6.5} cy={-31} r={1.5} fill={c.white} />
      <Path d="M-2,-16 L-8,-22 L-11,-28" stroke={c.suit} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Circle cx={-11.5} cy={-29} r={1.8} fill={c.white} />
      {/* The sleigh's tub with its curled front and gold trim. */}
      <Path d="M-26,-6 Q-31,-14 -23,-14 Q-19,-14 -18,-10 L16,-10 Q22,-20 28,-17 Q31,-14 27,-8 Q24,2 18,4 L-18,4 Q-25,2 -26,-6 Z" fill={c.sleigh} stroke={c.trim} strokeWidth={1.2} />
      <Path d="M-12,-4 Q-6,-8 0,-4 Q6,0 12,-4" stroke={c.trim} strokeWidth={0.9} fill="none" />
      {/* Runners. */}
      <Path d="M-14,4 L-15,10 M12,4 L13,10 M-1,4 L-1,10" stroke={c.trim} strokeWidth={1.1} />
      <Path d="M-33,6 Q-37,10 -32,10 L24,10 Q30,10 29,5" stroke={c.trim} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </G>
  );
}

const styles = StyleSheet.create({
  team: { position: "absolute", left: 0, top: 0, width: SHOWN_W, height: SHOWN_H },
  nose: { position: "absolute", width: 7, height: 7, borderRadius: 3.5, backgroundColor: "#ff3b3b",
    shadowColor: "#ff3b3b", shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
});
