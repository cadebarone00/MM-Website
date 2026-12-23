import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "~/components/Text.tsx";
import Svg, { Ellipse, Line, Polygon, Rect } from "react-native-svg";
import type { PnlRow } from "@/lib/platform/predictLeaderboard";
import { Avatar } from "~/components/Avatar.tsx";
import { colors, fonts } from "~/lib/theme.ts";

// Ink-drawing look (owner 2026-12-17, from a sketch of piled cash bundles): pale bills, dark green ink lines, paper bands.
const PAPER = "#e9f0e2", SIDE = "#c9d9c1", INK = "#1f3d28", BAND = "#f6ecd2";
const BW = 40, BH = 24; // one bundle's drawing size
const STEP_X = 27, STEP_Y = 12; // how far bundles sit apart in a row / how much each row rises
/** Bundles per row, bottom row first: 1st is the tallest heap, then 2nd, then 3rd. */
const PILES = { 1: [3, 3, 3, 2, 2, 1, 1], 2: [3, 2, 2, 1], 3: [3, 2, 1] } as const;
const UP = colors.gainOnDark, DOWN = colors.lossOnDark;
const signed = (n: number) => `${n >= 0 ? "+" : ""}${Math.round(n).toLocaleString()}`;
const DROP_MS = 70;
const OPEN_MS = 380; // the sheet's slide-up

/**
 * Predict podium (owner 2026-12-17): the top three on heaps of banded Balata cash bundles, about a quarter of the sheet.
 * On open the bundles drop onto each heap one by one, bottom row first (3rd, then 2nd, then 1st), each with a bounce;
 * the photos pop up once their heap is built. A tap on a spot opens the same thing a row tap does (their slips).
 */
export function PredictPodium({ rows, onPick }: { rows: PnlRow[]; onPick?: (id: string, name: string, row: PnlRow) => void }) {
  const { height } = useWindowDimensions();
  const top = rows.slice(0, 3);
  if (!top.length) return null;
  const count = (spot: 1 | 2 | 3) => PILES[spot].reduce((a, n) => a + n, 0);
  // Waits for the sheet to finish sliding up, so the drop is seen every time it opens.
  const start = { 3: OPEN_MS, 2: OPEN_MS + count(3) * DROP_MS + 150, 1: OPEN_MS + (count(3) + count(2)) * DROP_MS + 300 } as const;
  // 2nd on the left, 1st in the middle, 3rd on the right.
  const order = [top[1], top[0], top[2]].map((r, i) => (r ? { r, spot: ([2, 1, 3] as const)[i] } : null));
  return (
    <View style={[styles.podium, { minHeight: Math.round(height * 0.25) }]}>
      {order.map((o, i) => o ? (
        <Pressable key={o.r.name} accessibilityRole="button" disabled={!o.r.id || !onPick} onPress={() => { if (o.r.id) onPick?.(o.r.id, o.r.name, o.r); }}
          accessibilityLabel={`${o.spot === 1 ? "First" : o.spot === 2 ? "Second" : "Third"}: ${o.r.name}, PnL ${signed(o.r.pnl)}. Open slips`}
          style={({ pressed }) => [styles.spot, pressed && { opacity: 0.75 }]}>
          <Text style={styles.place}>{rows.filter((x) => x.place === o.r.place).length > 1 ? "T" : ""}{o.r.place}</Text>
          <Pop delay={start[o.spot] + count(o.spot) * DROP_MS + 150}>
            <Avatar name={o.r.name} photoUrl={o.r.photoUrl} size={o.spot === 1 ? 48 : 38} />
          </Pop>
          <Text style={[styles.name, o.spot === 1 && styles.nameFirst]} numberOfLines={1}>{o.r.name.split(" ")[0]}</Text>
          <Text style={[styles.pnl, { color: o.r.pnl > 0 ? UP : o.r.pnl < 0 ? DOWN : colors.cream }]} numberOfLines={1}>{signed(o.r.pnl)}</Text>
          <Heap rows={PILES[o.spot]} delay={start[o.spot]} seed={o.spot} looseDelay={start[o.spot]} />
        </Pressable>
      ) : <View key={`empty-${i}`} style={styles.spot} />)}
    </View>
  );
}

/** The photo springs up from nothing once its heap is built. */
function Pop({ delay, children }: { delay: number; children: ReactNode }) {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.sequence([Animated.delay(delay), Animated.spring(s, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true })]);
    a.start();
    return () => a.stop();
  }, [s, delay]);
  return <Animated.View style={{ opacity: s, transform: [{ scale: s }] }}>{children}</Animated.View>;
}

/** A messy pyramid of bundles: rows narrow as they rise, each bundle nudged and tilted a little. */
function Heap({ rows, delay, seed, looseDelay }: { rows: readonly number[]; delay: number; seed: number; looseDelay: number }) {
  const widest = Math.max(...rows);
  const SIDE_ROOM = 16; // space either side for the loose bills
  const w = (widest - 1) * STEP_X + BW + 8 + SIDE_ROOM * 2, h = (rows.length - 1) * STEP_Y + BH + 4;
  const bundles = useMemo(() => rows.flatMap((n, row) => Array.from({ length: n }, (_, k) => {
    const j = (row * 5 + k * 3 + seed) % 7; // fixed "random" jitter
    return {
      left: w / 2 + (k - (n - 1) / 2) * STEP_X - BW / 2 + (j - 3) * 1.2,
      top: h - BH - row * STEP_Y - (j % 3),
      rot: (j - 3) * 3,
      flip: (j + row) % 3 === 0,
    };
  })), [rows, seed, w, h]);
  const falls = useRef(bundles.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const a = Animated.sequence([Animated.delay(delay),
      Animated.stagger(DROP_MS, falls.map((v) => Animated.spring(v, { toValue: 1, friction: 5, tension: 130, useNativeDriver: true })))]);
    a.start();
    return () => a.stop();
  }, [falls, delay]);
  return (
    <View style={{ width: w, height: h + 6, marginTop: 4 }}>
      {bundles.map((b, i) => (
        <Animated.View key={i} style={{ position: "absolute", left: b.left, top: b.top,
          opacity: falls[i].interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: falls[i].interpolate({ inputRange: [0, 1], outputRange: [-140, 0] }) }, { rotate: `${b.rot}deg` }, { scaleX: b.flip ? -1 : 1 }] }}>
          <Bundle />
        </Animated.View>
      ))}
      {LOOSE.map((b, i) => <LooseBill key={i} left={b.side < 0 ? b.off : w - LW - b.off} top={h - LH + 4 - b.lift} rot={b.rot} delay={looseDelay + (i + seed) * 260} sway={b.side} />)}
    </View>
  );
}

/** Loose single bills on the floor round each heap: which side, how far in, a little lift, the angle it lands at. */
const LOOSE = [{ side: -1, off: 0, lift: 0, rot: -14 }, { side: 1, off: 2, lift: 2, rot: 10 }, { side: -1, off: 12, lift: -3, rot: 6 }, { side: 1, off: 14, lift: -2, rot: -8 }];
const LW = 26, LH = 11;

/** One bill drifting down like a feather while its heap falls: slow fall, swaying side to side and rocking, then settles flat. */
function LooseBill({ left, top, rot, delay, sway }: { left: number; top: number; rot: number; delay: number; sway: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.sequence([Animated.delay(delay), Animated.timing(t, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true })]);
    a.start();
    return () => a.stop();
  }, [t, delay]);
  const steps = [0, 0.2, 0.4, 0.6, 0.8, 1];
  return (
    <Animated.View pointerEvents="none" style={{ position: "absolute", left, top,
      opacity: t.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 1, 1] }),
      transform: [
        { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-150, 0] }) },
        { translateX: t.interpolate({ inputRange: steps, outputRange: [0, 14, -10, 8, -4, 0].map((x) => x * sway) }) },
        { rotate: t.interpolate({ inputRange: steps, outputRange: [rot + 35, rot - 30, rot + 22, rot - 12, rot + 5, rot].map((r) => `${r}deg`) }) },
        // Tips edge-on and back as it rocks, then lies flat.
        { scaleY: t.interpolate({ inputRange: steps, outputRange: [1, 0.35, 1, 0.5, 0.9, 0.75] }) },
      ] }}>
      <Svg width={LW} height={LH} viewBox="0 0 26 11">
        <Rect x={0.5} y={0.5} width={25} height={10} rx={1} fill={PAPER} stroke={INK} strokeWidth={0.9} />
        <Rect x={2.3} y={2.2} width={21.4} height={6.6} rx={0.6} fill="none" stroke={INK} strokeWidth={0.5} />
        <Ellipse cx={13} cy={5.5} rx={3.4} ry={2} fill="none" stroke={INK} strokeWidth={0.7} />
      </Svg>
    </Animated.View>
  );
}

/** One banded bundle of bills, drawn like an ink sketch: top face with a border and coin emblem, stacked edges, paper band. */
function Bundle() {
  return (
    <Svg width={BW} height={BH} viewBox="0 0 40 24">
      {/* Side and front: the stacked bill edges. */}
      <Polygon points="34,9 38,2 38,15 34,22" fill={SIDE} stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <Rect x={2} y={9} width={32} height={13} fill={PAPER} stroke={INK} strokeWidth={1} />
      {[12, 14.5, 17, 19.5].map((y) => <Line key={y} x1={3} y1={y} x2={33} y2={y} stroke={INK} strokeWidth={0.6} opacity={0.7} />)}
      {/* Top face, its inner border and the coin emblem. */}
      <Polygon points="6,2 38,2 34,9 2,9" fill={PAPER} stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <Polygon points="8.5,3.3 35.5,3.3 32.8,7.7 5.2,7.7" fill="none" stroke={INK} strokeWidth={0.6} />
      <Ellipse cx={26} cy={5.5} rx={3.6} ry={1.7} fill="none" stroke={INK} strokeWidth={0.8} />
      {/* Paper band round the middle. */}
      <Polygon points="15,2 21,2 17,9 11,9" fill={BAND} stroke={INK} strokeWidth={0.8} />
      <Rect x={11} y={9} width={6} height={13} fill={BAND} stroke={INK} strokeWidth={0.8} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  podium: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 4, paddingHorizontal: 8, marginBottom: 14 },
  spot: { flex: 1, alignItems: "center", gap: 4 },
  name: { fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  nameFirst: { fontSize: 15 },
  place: { fontFamily: fonts.bold, fontSize: 15, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  pnl: { marginTop: -4, fontFamily: fonts.bold, fontSize: 13, fontVariant: ["tabular-nums"] },
});
