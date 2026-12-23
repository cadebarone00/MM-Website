import { useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, AppState, StyleSheet, View } from "react-native";
import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import { useDerivedValue, useFrameCallback, useSharedValue } from "react-native-reanimated";
import { GLOW_LOOP_MS, GLOW_REACH_FULL, GLOW_SKSL, glowPhase, hexToVec3, type GlowReach } from "~/lib/glowField.ts";
import { useScreenFocused } from "~/lib/motion.ts";

/**
 * The glow field's painter (owner 2026-12-23): one Skia shader filling its parent. Never import this file directly; go
 * through GlowField.tsx, which only loads it when Skia is inside the running app.
 */
export type GlowFieldProps = {
  /** "page": a page top fading out downward. "bottom" / "top": a band lit from that edge, see-through elsewhere. */
  mode: "page" | "bottom" | "top";
  /** Page mode only: where the light starts to fade and where it is gone. */
  reach?: GlowReach;
  gold: string; ivory: string; green: string;
  /** The page colour behind a page-mode field (its dark gaps are drawn in it). */
  page: string;
};

// Compiled once for the whole app. On a phone, Skia throws (it does not hand back null) when it refuses a shader, so
// catch it: GlowField.tsx then reports the field as unavailable and the old ovals show instead.
const effect = (() => { try { return Skia.RuntimeEffect.Make(GLOW_SKSL); } catch { return null; } })();
/** true when the shader compiled on this phone. */
export const GLOW_SHADER_READY = effect != null;

/** The light moves slowly enough that 30 pictures a second look the same as 60 and cost half the battery. */
const FRAME_MS = 33;

const MODE = { page: 0, bottom: 1, top: 2 } as const;
const PAGE_STRENGTH = 0.62;
const BAND_STRENGTH = 0.7;

/** The phone's Reduce Motion setting; null until it has been read, so the light never moves first and then freezes. */
function useReduceMotionKnown(): boolean | null {
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (live) setReduce(on); });
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => { live = false; sub.remove(); };
  }, []);
  return reduce;
}

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setActive(state === "active"));
    return () => sub.remove();
  }, []);
  return active;
}

export default function GlowFieldCanvas({ mode, reach = GLOW_REACH_FULL, gold, ivory, green, page }: GlowFieldProps) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const reduceMotion = useReduceMotionKnown();
  const focused = useScreenFocused();
  const appActive = useAppActive();

  // Where in the loop the light is, read from the clock time on every frame, so every field in the app is in step and
  // coming back to a page shows the light where it would be now. Runs on the UI thread: no React render per frame.
  const phase = useSharedValue(glowPhase(Date.now(), false));
  const lastDrawn = useSharedValue(0);
  const frame = useFrameCallback((info) => {
    "worklet";
    if (info.timestamp - lastDrawn.value < FRAME_MS) return;
    lastDrawn.value = info.timestamp;
    phase.value = (Date.now() % GLOW_LOOP_MS) / GLOW_LOOP_MS;
  }, false);
  // Drawing stops when the page is not showing, the app is in the background, or Reduce Motion is on (still but glowing).
  const running = focused && appActive && reduceMotion === false;
  const { setActive } = frame;
  useEffect(() => {
    if (reduceMotion) phase.value = glowPhase(Date.now(), true);
    setActive(running);
    return () => setActive(false);
  }, [running, reduceMotion, phase, setActive]);

  const fixed = useMemo(() => {
    const bg = hexToVec3(page);
    const band = mode !== "page";
    return {
      uSize: [size.w, size.h],
      uFade: [reach.start, reach.end],
      uMode: MODE[mode],
      uStrength: band ? BAND_STRENGTH : PAGE_STRENGTH,
      uGold: hexToVec3(gold), uIvory: hexToVec3(ivory), uGreen: hexToVec3(green),
      // A band's dark points are see-through so it works over any box; a page's are the page colour.
      uDarkA: band ? [0, 0, 0, 0] : [bg[0] * 0.7, bg[1] * 0.7, bg[2] * 0.7, 1],
      uDarkB: band ? [0, 0, 0, 0] : [bg[0], bg[1], bg[2], 1],
    };
  }, [size.w, size.h, reach.start, reach.end, mode, gold, ivory, green, page]);
  const uniforms = useDerivedValue(() => ({ ...fixed, uPhase: phase.value }), [fixed]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width), h = Math.round(e.nativeEvent.layout.height);
        setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
      }}>
      {effect && reduceMotion !== null && size.w > 0 && size.h > 0 && (
        <Canvas style={StyleSheet.absoluteFill}>
          <Fill>
            <Shader source={effect} uniforms={uniforms} />
          </Fill>
        </Canvas>
      )}
    </View>
  );
}
