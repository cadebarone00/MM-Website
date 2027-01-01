import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PanResponder, StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent, type PanResponderGestureState } from "react-native";
import { Text } from "~/components/Text.tsx";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import * as Location from "expo-location";
import type { CourseMapFeature } from "@/lib/platform/golfGps/courseMap/features";
import { lineStart, type ShotMark } from "@/lib/platform/golfGps/shots/dots";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { greenFramePoints, holeFramePoints, mapFrame, type MapFrame } from "@/lib/platform/golfGps/shots/mapFrame";
import { colors, fonts, minTap } from "~/lib/theme.ts";
import { DRAW_ORDER, featurePath, magnifierCenter } from "~/components/gps/holeMapPaths.ts";
import { askOnce } from "~/components/gps/askOnce.ts";

// Map-only colors the theme has no token for (trees darker than the rough, water, penalty stakes).
const TREES = "#0b2419";
const BUSHES = "#1a4a35";
const WATER = "#3f7fa6";
const PENALTY_RED = "#d84a3a";
const PENALTY_YELLOW = "#e8c44a";

const ROUGH = colors.fairway800;
const FILL: Record<string, string> = {
  course_boundary: colors.darkBackground, trees: TREES, bushes: BUSHES, fairway: colors.fairway500,
  water: WATER, penalty_area: "transparent", bunker: colors.cream, green: colors.tripPlayInk, tee: colors.tripPlayInk,
};

const PADDING = { hole: 24, green: 32 } as const;
const MAGNIFIER = 64;
const MAGNIFIER_ZOOM = 2;
const PIN_TAP_RADIUS = 22;
const TAP_SLOP = 8;
const DOT_RADIUS = 10;
/** A drag that starts this close to a dot moves that dot instead of placing the next shot. */
const DOT_GRAB_RADIUS = 22;

type Xy = { x: number; y: number };
type Size = { width: number; height: number };

export interface HoleMapProps {
  features: CourseMapFeature[]; tee: GolfCoordinate; pin: GolfCoordinate; zoom: "hole" | "green";
  /** Dropped shots, numbered: `label` is the number drawn in the dot. */
  dots: (Omit<ShotMark, "key"> & { key: string })[];
  /** The dot being placed, with its live label from the parent ("88 yd"). */
  drag: null | { point: GolfCoordinate; label: string };
  /** A tee or pin marker being set: dragged instead of a shot dot. */
  marker?: { kind: "tee" | "pin"; point: GolfCoordinate } | null;
  showMe: boolean;
  onDrag(point: GolfCoordinate): void; onDrop(point: GolfCoordinate): void; onTapPin(): void;
  /**
   * Called first on every gesture. `nearDotKey`: the dot within 22pt of the finger (none while a marker is set); that
   * dot is then drawn under the finger in its own place in the line, instead of a new dot after the last.
   */
  onDragStart?(point: GolfCoordinate, nearDotKey: string | null): void;
}

/** Fits the hole (or the green) into the box, tee-to-pin pointing up. */
function buildFrame(features: CourseMapFeature[], tee: GolfCoordinate, pin: GolfCoordinate, zoom: "hole" | "green", size: Size): MapFrame {
  if (zoom === "hole") return mapFrame(holeFramePoints(features, tee, pin), tee, pin, size, PADDING.hole);
  // Same direction as the hole, but turned around the pin so the far-away tee isn't fitted in.
  const ahead = { lat: pin.lat + (pin.lat - tee.lat) * 0.001, lng: pin.lng + (pin.lng - tee.lng) * 0.001 };
  return mapFrame(greenFramePoints(features, pin), pin, ahead, size, PADDING.green);
}

/** The player's own spot, asked for once per app session and never again after a no; every map waits for that one answer. */
export const locationAllowed = askOnce(() => Location.requestForegroundPermissionsAsync().then((r) => r.status === "granted"));
/** Dev only (GPS Scoring simulator → Location denied): false = answer "no" without asking the phone. null = ask the phone. */
let simLocationAnswer: false | null = null;
export function setSimLocationAnswer(answer: false | null): void { simLocationAnswer = answer; }

function useMyLocation(showMe: boolean): GolfCoordinate | null {
  const [me, setMe] = useState<GolfCoordinate | null>(null);
  useEffect(() => {
    if (!showMe) { setMe(null); return; }
    let stopped = false;
    let subscription: Location.LocationSubscription | null = null;
    (async () => {
      if (simLocationAnswer === false || !(await locationAllowed()) || stopped) return;
      const watch = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 5 }, (position) => {
        setMe({ lat: position.coords.latitude, lng: position.coords.longitude });
      }).catch(() => null);
      if (stopped) watch?.remove(); else subscription = watch;
    })();
    return () => { stopped = true; subscription?.remove(); };
  }, [showMe]);
  return me;
}

export function HoleMap(props: HoleMapProps) {
  const { features, tee, pin, zoom, dots, drag, marker, showMe } = props;
  const [size, setSize] = useState<Size | null>(null);
  const [finger, setFinger] = useState<Xy | null>(null);
  const [movingKey, setMovingKey] = useState<string | null>(null);
  const me = useMyLocation(showMe);

  const frame = useMemo(() => (size ? buildFrame(features, tee, pin, zoom, size) : null), [features, tee, pin, zoom, size]);
  const shapes = useMemo(() => {
    if (!frame) return null;
    return DRAW_ORDER.flatMap((kind) => features.filter((f) => f.kind === kind).map((f) => {
      const d = featurePath(f, frame);
      if (!d) return null;
      const isLine = f.geometry.type === "LineString";
      const stroke = kind === "penalty_area" ? (f.penaltyColor === "yellow" ? PENALTY_YELLOW : PENALTY_RED) : kind === "out_of_bounds" ? colors.white : undefined;
      return <Path key={f.id} d={d} fill={isLine || kind === "out_of_bounds" ? "none" : FILL[kind]} fillRule="evenodd"
        stroke={stroke} strokeWidth={stroke ? 2 : 0} strokeDasharray={kind === "out_of_bounds" ? "6 4" : undefined} />;
    }));
  }, [features, frame]);

  // The gesture reads the newest props and frame through a ref (PanResponder is made once).
  const latest = useRef({ props, frame });
  latest.current = { props, frame };
  const gesture = useRef<{ start: Xy; nearPin: boolean; moved: boolean; last: Xy } | null>(null);

  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e: GestureResponderEvent) => {
      const { frame: f, props: p } = latest.current;
      if (!f) return;
      const start = clampTo(f, { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY });
      const pinAt = f.toScreen(p.pin);
      const nearPin = !p.marker && Math.hypot(start.x - pinAt.x, start.y - pinAt.y) <= PIN_TAP_RADIUS;
      gesture.current = { start, nearPin, moved: false, last: start };
      const near = p.marker ? null : nearestDot(p.dots, f, start);
      setMovingKey(near);
      p.onDragStart?.(f.toPoint(start.x, start.y), near);
      if (!nearPin) { setFinger(start); p.onDrag(f.toPoint(start.x, start.y)); }
    },
    onPanResponderMove: (_e: GestureResponderEvent, g: PanResponderGestureState) => {
      const { frame: f, props: p } = latest.current;
      const now = gesture.current;
      if (!f || !now) return;
      if (!now.moved && Math.hypot(g.dx, g.dy) > TAP_SLOP) now.moved = true;
      if (now.nearPin && !now.moved) return;
      now.last = clampTo(f, { x: now.start.x + g.dx, y: now.start.y + g.dy });
      setFinger(now.last);
      p.onDrag(f.toPoint(now.last.x, now.last.y));
    },
    onPanResponderRelease: () => finish(),
    // Taken away by the system (a call, a sheet): keep the dot where the finger was.
    onPanResponderTerminate: () => finish(),
  })).current;

  function finish() {
    const { frame: f, props: p } = latest.current;
    const now = gesture.current;
    gesture.current = null;
    setFinger(null);
    setMovingKey(null);
    if (!f || !now) return;
    if (now.nearPin && !now.moved) p.onTapPin();
    else p.onDrop(f.toPoint(now.last.x, now.last.y));
  }

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setSize((old) => (old && old.width === width && old.height === height ? old : { width, height }));
  }

  if (!frame || !size) return <View style={styles.box} onLayout={onLayout} />;

  const screen = (p: GolfCoordinate) => frame.toScreen(p);
  // While a finger is down, the thing being dragged is drawn exactly under it; otherwise where the parent says.
  const markerAt = marker ? (finger ?? screen(marker.point)) : null;
  const moving = !marker && finger && movingKey && dots.some((dot) => dot.key === movingKey) ? movingKey : null;
  const dragAt = !marker && !moving ? (finger ?? (drag ? screen(drag.point) : null)) : null;
  const teeAt = marker?.kind === "tee" && markerAt ? markerAt : screen(tee);
  const pinAt = marker?.kind === "pin" && markerAt ? markerAt : screen(pin);
  const chain = [...dots.map((dot) => (moving && dot.key === moving && finger ? finger : screen(dot.point))), ...(dragAt ? [dragAt] : [])];

  const content: ReactNode = (
    <>
      {shapes}
      <TeeMark at={teeAt} />
      <PinFlag at={pinAt} />
      {chain.map((b, i) => {
        // From where the shot was played: a penalty shot's line stops at it, the next starts at the drop (or where it was played again).
        const from = lineStart(dots, i), drop = from !== "tee" && from.drop ? dots[from.dot].drop : undefined;
        const a = from === "tee" ? null : drop ? screen(drop) : chain[from.dot];
        return a && <Line key={`line-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={dots[i]?.penalty ? PENALTY_RED : colors.gold} strokeWidth={2} />;
      })}
      {dots.map((dot) => { const at = dot.drop && screen(dot.drop); return at && <Circle key={`drop-${dot.key}`} cx={at.x} cy={at.y} r={6} fill={colors.fairway800} stroke={colors.gold} strokeWidth={2} />; })}
      {dots.map((dot, i) => <ShotDot key={dot.key} at={chain[i]} label={dot.label} penalty={dot.penalty} />)}
      {dragAt && <ShotDot at={dragAt} label={String(dots.length + 1)} />}
      {me && <MeDot at={screen(me)} />}
    </>
  );

  return (
    <View style={styles.box} onLayout={onLayout} {...responder.panHandlers}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible accessibilityRole="image" accessibilityLabel="Hole map">
        <Svg width={size.width} height={size.height}>{content}</Svg>
      </View>
      {!marker && (
        <View pointerEvents="none" accessible accessibilityRole="button" accessibilityLabel="Pin"
          accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={() => props.onTapPin()}
          style={[styles.pinTarget, { left: pinAt.x - minTap / 2, top: pinAt.y - minTap / 2 }]} />
      )}
      {finger && <Magnifier finger={finger} size={size} label={drag?.label ?? null}>{content}</Magnifier>}
    </View>
  );
}

function nearestDot(dots: HoleMapProps["dots"], frame: MapFrame, at: Xy): string | null {
  let best: { key: string; distance: number } | null = null;
  for (const dot of dots) {
    const p = frame.toScreen(dot.point);
    const distance = Math.hypot(p.x - at.x, p.y - at.y);
    if (distance <= DOT_GRAB_RADIUS && (!best || distance < best.distance)) best = { key: dot.key, distance };
  }
  return best?.key ?? null;
}

const clampTo = (frame: MapFrame, p: Xy): Xy => ({ x: Math.min(frame.width, Math.max(0, p.x)), y: Math.min(frame.height, Math.max(0, p.y)) });

/** The map under the finger at 2x in a 64pt circle, 72pt above the finger (below it near the top edge), with the live label beside it. */
function Magnifier({ finger, size, label, children }: { finger: Xy; size: Size; label: string | null; children: ReactNode }) {
  const half = MAGNIFIER / 2;
  const { x: cx, y: cy } = magnifierCenter(finger, size);
  const span = MAGNIFIER / MAGNIFIER_ZOOM;
  const labelOnLeft = cx + half + 96 > size.width;
  return (
    <>
      <View pointerEvents="none" style={[styles.magnifier, { left: cx - half, top: cy - half }]}>
        <Svg width={MAGNIFIER} height={MAGNIFIER} viewBox={`${finger.x - span / 2} ${finger.y - span / 2} ${span} ${span}`}>
          {children}
          <G stroke={colors.white} strokeWidth={0.75}>
            <Line x1={finger.x - 4} y1={finger.y} x2={finger.x + 4} y2={finger.y} />
            <Line x1={finger.x} y1={finger.y - 4} x2={finger.x} y2={finger.y + 4} />
          </G>
        </Svg>
      </View>
      {label && (
        <View pointerEvents="none" style={[styles.label, { top: cy - 15 }, labelOnLeft ? { right: size.width - (cx - half - 6) } : { left: cx + half + 6 }]}>
          <Text style={styles.labelText}>{label}</Text>
        </View>
      )}
    </>
  );
}

/** Red = the shot took a penalty. */
function ShotDot({ at, label, penalty = false }: { at: Xy; label: string; penalty?: boolean }) {
  return (
    <G>
      <Circle cx={at.x} cy={at.y} r={DOT_RADIUS} fill={penalty ? PENALTY_RED : colors.gold} stroke={penalty ? colors.white : colors.fairway800} strokeWidth={1.5} />
      <SvgText x={at.x} y={at.y + 4.5} fontSize={13} fontFamily={fonts.bold} fill={penalty ? colors.white : colors.fairway800} textAnchor="middle">{label}</SvgText>
    </G>
  );
}

function PinFlag({ at }: { at: Xy }) {
  return (
    <G>
      <Circle cx={at.x} cy={at.y} r={2.5} fill={colors.fairway800} />
      <Line x1={at.x} y1={at.y} x2={at.x} y2={at.y - 20} stroke={colors.white} strokeWidth={1.5} />
      <Path d={`M ${at.x} ${at.y - 20} L ${at.x + 11} ${at.y - 16} L ${at.x} ${at.y - 12} Z`} fill={colors.cream} stroke={colors.fairway800} strokeWidth={0.75} />
    </G>
  );
}

/** A ball sitting on a tee: the peg's point is the spot. */
function TeeMark({ at }: { at: Xy }) {
  return (
    <G>
      <Path d={`M ${at.x - 5} ${at.y - 11} L ${at.x + 5} ${at.y - 11} L ${at.x + 1.2} ${at.y - 8} L ${at.x} ${at.y} L ${at.x - 1.2} ${at.y - 8} Z`} fill={colors.gold} stroke={colors.fairway800} strokeWidth={1} />
      <Circle cx={at.x} cy={at.y - 16} r={5.5} fill={colors.white} stroke={colors.fairway800} strokeWidth={1.25} />
    </G>
  );
}

function MeDot({ at }: { at: Xy }) {
  return <Circle cx={at.x} cy={at.y} r={7} fill={colors.white} stroke={colors.fairway800} strokeWidth={2.5} />;
}

const styles = StyleSheet.create({
  box: { flex: 1, alignSelf: "stretch", overflow: "hidden", backgroundColor: ROUGH },
  pinTarget: { position: "absolute", width: minTap, height: minTap },
  magnifier: {
    position: "absolute", width: MAGNIFIER, height: MAGNIFIER, borderRadius: MAGNIFIER / 2, overflow: "hidden",
    borderWidth: 2, borderColor: colors.cream, backgroundColor: ROUGH,
  },
  label: { position: "absolute", height: 30, paddingHorizontal: 10, justifyContent: "center", borderRadius: 15, backgroundColor: "rgba(16,42,32,0.85)" },
  labelText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
});
