import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import { useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from "react-native-svg";
import { EDGE_GLOWS, LIGHTS, LOOP_SECONDS, glintStrength, loopPhase, sampleCenters, sampleEdgeGlowXs, sampleInput, type EdgeGlowSpec, type LightSpec } from "~/lib/livingLight.ts";
import { colors } from "~/lib/theme.ts";

/** How far down the light reaches before it has faded into the page green (design points, scaled to the screen). */
const FADE_START = 230;
const FADE_END = 420;

type Light = { clock: Animated.Value; origin: { x: number; y: number } | null; width: number };
const LivingLightContext = createContext<Light | null>(null);

/**
 * Living light (owner 2026-12-21, docs/superpowers/specs/2026-12-21-living-light-design.md): soft gold, ivory and green
 * light drifting behind the top of Golf Trips, Tourneys and Leagues, fading into the page green. Wrap the top bar and the
 * scroll view in it; Create / Join (ActionBox) inside it catch the light on their gold edges. One native-driver clock
 * runs it all, in step across the three tabs; still (but glowing) with Reduce Motion on.
 */
export function LivingLight({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const clock = useLoopClock();
  const layer = useRef<ComponentRef<typeof View>>(null);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);

  // Coming back to the tab: re-measure (the tab may have been laid out off screen) so the edges line up with the light.
  useFocusEffect(useCallback(() => {
    layer.current?.measureInWindow((x, y) => setOrigin((o) => (o && o.x === x && o.y === y ? o : { x, y })));
  }, []));

  const k = width / 320;
  const value = useMemo(() => ({ clock, origin, width }), [clock, origin, width]);
  return (
    <LivingLightContext.Provider value={value}>
      <View style={styles.fill}>
        <View ref={layer} collapsable={false} pointerEvents="none" style={[styles.layer, { height: FADE_END * k }]}
          onLayout={() => layer.current?.measureInWindow((x, y) => setOrigin({ x, y }))}>
          {LIGHTS.map((light) => <DriftingLight key={light.key} light={light} clock={clock} width={width} />)}
          <LinearGradient colors={[`${colors.darkBackground}00`, colors.darkBackground]} locations={[FADE_START / FADE_END, 1]} style={StyleSheet.absoluteFill} />
        </View>
        {children}
      </View>
    </LivingLightContext.Provider>
  );
}

/** One soft light: a blurred ellipse moved along its sampled path by the clock. */
function DriftingLight({ light, clock, width }: { light: LightSpec; clock: Animated.Value; width: number }) {
  const k = width / 320;
  const w = light.w * k, h = light.h * k;
  const { translateX, translateY } = useMemo(() => {
    const input = sampleInput();
    const { xs, ys } = sampleCenters(light, width);
    return {
      translateX: clock.interpolate({ inputRange: input, outputRange: xs.map((x) => x - w / 2) }),
      translateY: clock.interpolate({ inputRange: input, outputRange: ys.map((y) => y - h / 2) }),
    };
  }, [clock, light, width, w, h]);
  const id = `livingLight-${light.key}-${useId().replace(/:/g, "")}`;
  return (
    <Animated.View style={[styles.light, { width: w, height: h, opacity: light.opacity, transform: [{ translateX }, { translateY }] }]}>
      <Svg width={w} height={h}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={light.color} stopOpacity={1} />
            <Stop offset="0.45" stopColor={light.color} stopOpacity={0.55} />
            <Stop offset="1" stopColor={light.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const EDGE = 1.2;
const GLINT_RADIUS = 70;

/**
 * Create / Join's gold edge catching the living light: a dim gold hairline all the time, and six glints (corners, middle
 * of the top and bottom) that brighten as the gold or ivory light passes, each with a faint sheen on the face. Draws
 * nothing outside a LivingLight page.
 */
export function LitEdges({ radius }: { radius: number }) {
  const light = useContext(LivingLightContext);
  const uid = useId().replace(/:/g, "");
  const box = useRef<ComponentRef<typeof View>>(null);
  const [frame, setFrame] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const measure = useCallback(() => box.current?.measureInWindow((x, y, w, h) => {
    if (w > 0) setFrame((f) => (f && f.x === x && f.y === y && f.w === w && f.h === h ? f : { x, y, w, h }));
  }), []);
  const origin = light?.origin;
  // Re-measure when the tab comes back and when the light layer moved: the button can move with no onLayout of its own.
  useFocusEffect(measure);
  useEffect(() => { measure(); }, [origin, measure]);
  const glints = useMemo(() => {
    if (!light || !origin || !frame) return [];
    const { w, h } = frame, inset = Math.min(radius, h / 2) * 0.6;
    const spots = [[inset, inset], [w - inset, inset], [w / 2, 0], [inset, h - inset], [w - inset, h - inset], [w / 2, h]];
    const input = sampleInput();
    return spots.map(([x, y]) => ({
      x, y,
      opacity: light.clock.interpolate({ inputRange: input, outputRange: glintStrength({ x: frame.x - origin.x + x, y: frame.y - origin.y + y }, light.width) }),
    }));
  }, [light, origin, frame, radius]);
  if (!light) return null;

  return (
    <View ref={box} collapsable={false} pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={measure}>
      {frame && (
        <>
          <Svg width={frame.w} height={frame.h} style={StyleSheet.absoluteFill}>
            <Rect x={EDGE / 2} y={EDGE / 2} width={frame.w - EDGE} height={frame.h - EDGE} rx={radius} fill="none" stroke="rgba(201,168,110,0.2)" strokeWidth={EDGE} />
          </Svg>
          {glints.map((g, i) => (
            <Animated.View key={i} style={[StyleSheet.absoluteFill, { opacity: g.opacity }]}>
              <Svg width={frame.w} height={frame.h}>
                <Defs>
                  <RadialGradient id={`litEdge${uid}${i}`} gradientUnits="userSpaceOnUse" cx={g.x} cy={g.y} r={GLINT_RADIUS} fx={g.x} fy={g.y}>
                    <Stop offset="0" stopColor="rgb(241,231,168)" stopOpacity={1} />
                    <Stop offset="1" stopColor="rgb(241,231,168)" stopOpacity={0} />
                  </RadialGradient>
                  <RadialGradient id={`litFace${uid}${i}`} gradientUnits="userSpaceOnUse" cx={g.x} cy={g.y} r={GLINT_RADIUS * 1.6} fx={g.x} fy={g.y}>
                    <Stop offset="0" stopColor="rgb(227,194,127)" stopOpacity={0.1} />
                    <Stop offset="1" stopColor="rgb(227,194,127)" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect x={EDGE / 2} y={EDGE / 2} width={frame.w - EDGE} height={frame.h - EDGE} rx={radius} fill={`url(#litFace${uid}${i})`} stroke={`url(#litEdge${uid}${i})`} strokeWidth={EDGE} />
              </Svg>
            </Animated.View>
          ))}
        </>
      )}
    </View>
  );
}

/** How tall My Performance's edge glow band is (owner 2026-12-21: "32 to 64 pixels"). */
export const EDGE_GLOW_HEIGHT = 56;

/**
 * My Performance's living light (owner 2026-12-21, choice A, "quiet luxury"): two small soft lights, gold and ivory, drift
 * side to side along the curved bottom edge, glowing up from it and gone before the tee times. Put it first inside a box
 * that clips (overflow hidden, rounded bottom) so the light follows the curve. Same clock and loop as the Golf Trips light.
 */
export function EdgeGlow({ gold, ivory, edge = "bottom" }: { gold: string; ivory: string;
  /** "top": the same lights along a top edge, shining down (owner 2026-12-21: Predict slide-ups, over the bet's name). */
  edge?: "top" | "bottom" }) {
  const clock = useLoopClock();
  const [width, setWidth] = useState(0);
  const top = edge === "top";
  return (
    <View pointerEvents="none" style={top ? styles.topBand : styles.edgeBand} onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w !== width) setWidth(w); }}>
      {width > 0 && EDGE_GLOWS.map((glow) => <EdgeLight key={glow.key} glow={glow} color={glow.key === "gold" ? gold : ivory} clock={clock} width={width} top={top} />)}
    </View>
  );
}

/** How far down a top edge glow reaches: past the grab line and over a sheet's title. */
export const TOP_GLOW_HEIGHT = 110;

function EdgeLight({ glow, color, clock, width, top = false }: { glow: EdgeGlowSpec; color: string; clock: Animated.Value; width: number; top?: boolean }) {
  const k = width / 340;
  const w = glow.w * k, h = top ? glow.h * (TOP_GLOW_HEIGHT / EDGE_GLOW_HEIGHT) : glow.h;
  const translateX = useMemo(() => clock.interpolate({ inputRange: sampleInput(), outputRange: sampleEdgeGlowXs(glow, width).map((x) => x - w / 2) }), [clock, glow, width, w]);
  const id = `edgeGlow-${glow.key}-${useId().replace(/:/g, "")}`;
  // Its middle sits on the bottom edge, so only the top half shows: brightest at the edge, fading upward.
  return (
    <Animated.View style={[styles.edgeLight, top ? { top: -h / 2 } : { bottom: -h / 2 }, { width: w, height: h, opacity: glow.opacity, transform: [{ translateX }] }]}>
      <Svg width={w} height={h}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={color} stopOpacity={1} />
            <Stop offset="0.45" stopColor={color} stopOpacity={0.5} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/**
 * The living light's clock (0 → 1 over LOOP_SECONDS on the native side). Starts at the clock time's spot in the loop, so
 * every light in the app runs in step and a page laid out off screen is already in step with the others.
 */
export function useLoopClock(): Animated.Value {
  const clock = useRef(new Animated.Value(loopPhase(Date.now()))).current;
  const reduceMotion = useReduceMotion();
  // The light never stops while the page exists (owner 2026-12-21: "when you switch pages the light is continuous"). Each
  // page starts at the clock time's spot in the loop, so Golf Trips, Tourneys and Leagues all run in step, and switching
  // tabs shows the light exactly where it already was, with no catch-up. It runs on the native side only (no JS per frame).
  // Finish this loop, then loop from 0 for good (the native loop replays from the value it starts at, so it must be 0).
  useEffect(() => {
    clock.stopAnimation();
    if (reduceMotion) { clock.setValue(0); return; }
    const at = loopPhase(Date.now());
    clock.setValue(at);
    let cancelled = false;
    let running: Animated.CompositeAnimation = Animated.timing(clock, { toValue: 1, duration: Math.max(1, (1 - at) * LOOP_SECONDS * 1000), easing: Easing.linear, useNativeDriver: true });
    running.start(({ finished }) => {
      if (!finished || cancelled) return;
      clock.setValue(0);
      running = Animated.loop(Animated.timing(clock, { toValue: 1, duration: LOOP_SECONDS * 1000, easing: Easing.linear, useNativeDriver: true }));
      running.start();
    });
    return () => { cancelled = true; running.stop(); clock.stopAnimation(); };
  }, [clock, reduceMotion]);
  return clock;
}

function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => { active = false; sub.remove(); };
  }, []);
  return reduceMotion;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  layer: { position: "absolute", top: 0, left: 0, right: 0, overflow: "hidden" },
  light: { position: "absolute", top: 0, left: 0 },
  edgeBand: { position: "absolute", left: 0, right: 0, bottom: 0, height: EDGE_GLOW_HEIGHT, overflow: "hidden" },
  topBand: { position: "absolute", left: 0, right: 0, top: 0, height: TOP_GLOW_HEIGHT, overflow: "hidden" },
  edgeLight: { position: "absolute", left: 0 },
});
