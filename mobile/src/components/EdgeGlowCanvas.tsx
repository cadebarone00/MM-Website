import { useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, AppState, StyleSheet, View } from "react-native";
import { Canvas, Fill, Shader, Skia } from "@shopify/react-native-skia";
import { useDerivedValue, useFrameCallback, useSharedValue } from "react-native-reanimated";
import { EDGE_GLOW_SKSL, edgeGlowUniforms } from "~/lib/edgeGlow.ts";
import { GLOW_LOOP_MS, glowPhase } from "~/lib/glowField.ts";
import { useScreenFocused } from "~/lib/motion.ts";

/**
 * The moving edge glow's painter (owner 2026-12-24): one Skia shader filling its parent box. Never import this file
 * directly; go through GlassGlowBox.tsx, which only loads it when Skia is inside the running app.
 */
export type EdgeGlowProps = { /** The two accents that melt into each other (the first leads). */ color: string; second: string; corner: "left" | "right"; /** The box's corner rounding, in points. */ radius: number;
  /** The box's place in the list: its light goes its own way round and starts in its own place. */ seed: number };

// Compiled once for the whole app. Skia throws when it refuses a shader: then the still corner glow shows instead.
const effect = (() => { try { return Skia.RuntimeEffect.Make(EDGE_GLOW_SKSL); } catch { return null; } })();
/** true when the shader compiled on this phone. */
export const EDGE_GLOW_READY = effect != null;

/** Slow light: 30 pictures a second look the same as 60 and cost half the battery (same as the glow field). */
const FRAME_MS = 33;
/** Where the light rests with Reduce Motion on: at the corner, a little along the top. */
const STILL_PHASE = 0.08;

export default function EdgeGlowCanvas({ color, second, corner, radius, seed }: EdgeGlowProps) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  // The phone's Reduce Motion setting; null until read, so the light never moves first and then freezes.
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (live) setReduceMotion(on); });
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => { live = false; sub.remove(); };
  }, []);
  const [appActive, setAppActive] = useState(AppState.currentState === "active");
  useEffect(() => { const sub = AppState.addEventListener("change", (state) => setAppActive(state === "active")); return () => sub.remove(); }, []);
  const focused = useScreenFocused();

  // The same clock as the glow field, so every light in the app moves in step. Runs on the UI thread.
  const phase = useSharedValue(glowPhase(Date.now(), false));
  const lastDrawn = useSharedValue(0);
  const frame = useFrameCallback((info) => {
    "worklet";
    if (info.timestamp - lastDrawn.value < FRAME_MS) return;
    lastDrawn.value = info.timestamp;
    phase.value = (Date.now() % GLOW_LOOP_MS) / GLOW_LOOP_MS;
  }, false);
  const running = focused && appActive && reduceMotion === false;
  const { setActive } = frame;
  useEffect(() => {
    if (reduceMotion) phase.value = STILL_PHASE;
    setActive(running);
    return () => setActive(false);
  }, [running, reduceMotion, phase, setActive]);

  const fixed = useMemo(() => edgeGlowUniforms(size, radius, color, second, corner, seed), [size, radius, color, second, corner, seed]);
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
