import { useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import Svg, { Circle, Line, Text as SvgText } from "react-native-svg";
import type { LiveComment } from "@/lib/platform/liveRoundEngagement";
import { graphPoints, holeMarkers, lineSegments, stopLabel, type GraphHole, type Stop } from "@/lib/platform/roundCommentMoments";
import { Avatar } from "~/components/Avatar.tsx";
import { fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * The round graph on the comments page (docs/superpowers/specs/2026-12-20-round-comments-graph-design.md): the running
 * score to par like a stock line, GOOD IS DOWN (owner 2026-12-20), red under par, gold at even, white over par. Small
 * photos sit on the line where people commented. One vertical line is dragged across it; it snaps to the stops (Pre,
 * each hole played, Post) and the page shows the comments up to there. Fixed size: it never grows with the round.
 */
export const ROUND_GRAPH_HEIGHT = 168;
const RED = "#ed7777", MUTED = "#c5b49b", GRID = "rgba(240,224,196,0.16)";
const LEFT = 30, RIGHT_PAD = 10, TOP = 28, BOTTOM = 132, LABEL_W = 84, DOT = 18;
const signed = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : `−${Math.abs(n)}`);

export function RoundCommentsGraph({ holes, comments, stops, stopIndex, onStop }: {
  holes: GraphHole[]; comments: LiveComment[]; stops: Stop[]; stopIndex: number; onStop: (index: number) => void;
}) {
  const colors = useTripColors();
  const [width, setWidth] = useState(0);
  const points = useMemo(() => graphPoints(holes), [holes]);
  const segments = useMemo(() => lineSegments(points), [points]);
  const markers = useMemo(() => holeMarkers(comments, holes), [comments, holes]);

  // Always room for 18 holes plus the Post stop, so the line grows into fixed space.
  const slots = Math.max(18, holes.length) + 1;
  const right = Math.max(LEFT + 1, width - RIGHT_PAD);
  const x = (index: number) => LEFT + (index + 1) * (right - LEFT) / slots;
  const values = [0, ...points.map((p) => p.toPar)];
  const low = Math.min(-1, ...values), high = Math.max(1, ...values);
  const y = (value: number) => TOP + (high - value) * (BOTTOM - TOP) / (high - low);
  /** The line's height at a hole: its own point, or the last one before it (a hole still being played), or even. */
  const yAt = (index: number) => {
    const before = points.filter((p) => p.index <= index);
    return y(before.length ? before[before.length - 1].toPar : 0);
  };
  const stopX = (stop: Stop) => (stop.kind === "pre" ? LEFT : stop.kind === "post" ? right : x(stop.index));
  const tone = { under: RED, even: colors.avatarGold, over: colors.cream };

  const current = stops[Math.min(stopIndex, stops.length - 1)] as Stop | undefined;
  const lineX = current ? stopX(current) : right;

  // The drag: wherever the finger is, the line jumps to the nearest stop.
  const live = useRef({ stops, stopIndex, onStop, stopX });
  live.current = { stops, stopIndex, onStop, stopX };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (event) => moveTo(event.nativeEvent.locationX),
    onPanResponderMove: (event) => moveTo(event.nativeEvent.locationX),
  })).current;
  function moveTo(touchX: number) {
    const now = live.current;
    if (!now.stops.length) return;
    let nearest = 0;
    now.stops.forEach((stop, i) => { if (Math.abs(now.stopX(stop) - touchX) < Math.abs(now.stopX(now.stops[nearest]) - touchX)) nearest = i; });
    if (nearest !== now.stopIndex) now.onStop(nearest);
  }
  const step = (by: number) => { const next = Math.max(0, Math.min(stops.length - 1, stopIndex + by)); if (next !== stopIndex) onStop(next); };

  const numbered = [...new Set([0, Math.floor((holes.length - 1) / 2), holes.length - 1])].filter((i) => i >= 0 && i < holes.length);
  return (
    <View style={styles.wrap}>
      <View style={styles.plot} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && <>
          <Svg width={width} height={ROUND_GRAPH_HEIGHT}>
            {[high, 0, low].map((v, i) => <Line key={`g${i}`} x1={LEFT} x2={right} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={v === 0 ? 1.4 : 0.7} />)}
            {[high, 0, low].map((v, i) => <SvgText key={`a${i}`} x={LEFT - 7} y={y(v) + 4} textAnchor="end" fill={MUTED} fontSize="11">{signed(v)}</SvgText>)}
            {segments.map((s, i) => <Line key={`s${i}`} x1={x(s.x1)} y1={y(s.y1)} x2={x(s.x2)} y2={y(s.y2)} stroke={tone[s.tone]} strokeWidth={2.4} strokeLinecap="round" />)}
            {numbered.map((i) => <SvgText key={`n${i}`} x={x(i)} y={BOTTOM + 22} textAnchor="middle" fill={MUTED} fontSize="11">{holes[i].hole}</SvgText>)}
            {current && <>
              <Line x1={lineX} x2={lineX} y1={TOP - 6} y2={BOTTOM + 6} stroke={colors.avatarGold} strokeWidth={1.5} />
              <Circle cx={lineX} cy={BOTTOM + 6} r={5} fill={colors.avatarGold} />
            </>}
          </Svg>
          {markers.map((m) => (
            <View key={m.index} pointerEvents="none" style={[styles.marker, { left: x(m.index) - DOT / 2, top: yAt(m.index) - DOT / 2 }]}>
              <Avatar name={m.newest.name} photoUrl={m.newest.photoUrl} size={DOT} />
              {m.count > 1 ? <Text style={[styles.markerCount, { color: colors.cream }]}>{m.count}</Text> : null}
            </View>
          ))}
          {current && <Text pointerEvents="none" numberOfLines={1} style={[styles.label, { color: colors.avatarGold, left: Math.max(0, Math.min(width - LABEL_W, lineX - LABEL_W / 2)) }]}>{stopLabel(current)}</Text>}
          <View {...pan.panHandlers} style={StyleSheet.absoluteFill} accessible accessibilityRole="adjustable"
            accessibilityLabel="Round graph. Drag to replay the comments" accessibilityValue={{ text: current ? stopLabel(current) : "" }}
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
            onAccessibilityAction={(event) => step(event.nativeEvent.actionName === "increment" ? 1 : -1)} />
        </>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: ROUND_GRAPH_HEIGHT, paddingHorizontal: gutter },
  plot: { flex: 1 },
  marker: { position: "absolute", flexDirection: "row", alignItems: "flex-start" },
  markerCount: { marginLeft: 1, marginTop: -4, fontFamily: fonts.semibold, fontSize: 11 },
  label: { position: "absolute", top: 2, width: LABEL_W, textAlign: "center", fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.4 },
});
