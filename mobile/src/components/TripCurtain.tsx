import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "~/components/Text.tsx";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { CLOSE_MS, FADE_MS, HOLD_MS, IDLE, MAX_WAIT_MS, OPEN_MS, SWAP_MS, curtainReducer } from "~/lib/tripCurtain.ts";
import { colors, fonts, gutter, maroonMastersColors } from "~/lib/theme.ts";

/**
 * Maroon Masters curtain load-in / load-out (project_specs.md, owner 2026-12-14). One layer over the whole app (mounted in
 * app/_layout.tsx); the trip page drives it through useTripCurtain(). Never on screen while you're inside the trip.
 */
type Curtain = {
  closeIn(): void; ready(name: string, edition?: string | null): void; cancel(): void; coverOut(): void;
  /** Trip ids known to be Maroon Masters from earlier visits, so entry can start on tap, before loading finishes. */
  isModTrip(id: string): boolean; rememberModTrip(id: string, isMod: boolean): void;
};

const noop = () => {};
const CurtainContext = createContext<Curtain>({ closeIn: noop, ready: noop, cancel: noop, coverOut: noop, isModTrip: () => false, rememberModTrip: noop });
export const useTripCurtain = () => useContext(CurtainContext);
/** Where the curtain is right now (the trip page hides itself while the entry curtains are still closing). */
const PhaseContext = createContext<{ phase: string; dir: "in" | "out" | null }>({ phase: "idle", dir: null });
export const useTripCurtainPhase = () => useContext(PhaseContext);

const STORAGE = "balata.modTrips";

export function TripCurtainProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(curtainReducer, IDLE);
  const modTrips = useRef(new Set<string>());
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE).then((raw) => {
      const ids: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(ids)) ids.forEach((id) => typeof id === "string" && modTrips.current.add(id));
    }).catch(() => {});
    return () => { if (swapTimer.current) clearTimeout(swapTimer.current); };
  }, []);

  const rememberModTrip = useCallback((id: string, isMod: boolean) => {
    if (modTrips.current.has(id) === isMod) return;
    if (isMod) modTrips.current.add(id); else modTrips.current.delete(id);
    AsyncStorage.setItem(STORAGE, JSON.stringify([...modTrips.current])).catch(() => {});
  }, []);

  const curtain = useMemo<Curtain>(() => ({
    closeIn: () => dispatch({ type: "closeIn" }),
    ready: (name, edition) => dispatch({ type: "ready", name, edition }),
    cancel: () => dispatch({ type: "cancel" }),
    coverOut: () => {
      dispatch({ type: "coverOut" });
      // Wait for the trip screen to leave behind the cover, then open.
      if (swapTimer.current) clearTimeout(swapTimer.current);
      swapTimer.current = setTimeout(() => dispatch({ type: "release" }), SWAP_MS);
    },
    isModTrip: (id) => modTrips.current.has(id),
    rememberModTrip,
  }), [rememberModTrip]);

  const phase = useMemo(() => ({ phase: state.phase, dir: state.phase === "idle" ? null : state.dir }), [state]);
  return (
    <CurtainContext.Provider value={curtain}><PhaseContext.Provider value={phase}>
      {children}
      <CurtainLayer state={state} dispatch={dispatch} />
    </PhaseContext.Provider></CurtainContext.Provider>
  );
}

type State = ReturnType<typeof curtainReducer>;

function CurtainLayer({ state, dispatch }: { state: State; dispatch: (e: Parameters<typeof curtainReducer>[1]) => void }) {
  const { width } = useWindowDimensions();
  const half = width / 2;
  const shut = useRef(new Animated.Value(0)).current; // 0 = curtains open (off screen), 1 = shut
  const backdrop = useRef(new Animated.Value(0)).current; // the colored page + words behind the curtains
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => sub.remove();
  }, []);

  // Before paint, so the exit cover is already shut on its very first frame.
  useLayoutEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let anim: Animated.CompositeAnimation | null = null;
    const play = (a: Animated.CompositeAnimation, done: () => void) => { anim = a; a.start(({ finished }) => { if (finished) done(); }); };
    const timing = (v: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });

    switch (state.phase) {
      case "idle":
        shut.setValue(0); backdrop.setValue(0);
        break;
      case "closing":
        backdrop.setValue(0);
        play(timing(shut, 1, CLOSE_MS), () => {
          if (state.dir === "in") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          dispatch({ type: "closedDone" });
        });
        break;
      case "closed":
        shut.setValue(1); backdrop.setValue(1);
        // Entry still loading: never keep the curtains shut longer than MAX_WAIT_MS.
        if (state.dir === "in" && !state.go) timers.push(setTimeout(() => dispatch({ type: "cancel" }), MAX_WAIT_MS));
        break;
      case "opening":
        shut.setValue(1);
        // Words → the colored page shows as the curtains part; no words → straight onto the screen behind.
        backdrop.setValue(state.words ? 1 : 0);
        play(timing(shut, 0, OPEN_MS), () => dispatch({ type: "openedDone" }));
        break;
      case "holding":
        timers.push(setTimeout(() => dispatch({ type: "holdDone" }), HOLD_MS));
        break;
      case "fading":
        play(timing(backdrop, 0, FADE_MS), () => dispatch({ type: "fadeDone" }));
        break;
    }
    return () => { timers.forEach(clearTimeout); (anim as Animated.CompositeAnimation | null)?.stop(); };
  }, [state, shut, backdrop, dispatch]);

  if (state.phase === "idle") return null;

  // Entry: green curtains (the app you're leaving) over the maroon mod. Exit: maroon curtains over the green app.
  const entry = state.dir === "in";
  const curtainPalette = entry ? colors : maroonMastersColors;
  const page = entry ? maroonMastersColors.page : colors.darkBackground;
  const folds: [string, string, ...string[]] = [curtainPalette.page, curtainPalette.raised, curtainPalette.page, curtainPalette.raised, curtainPalette.page, curtainPalette.raised];
  const foldsMirrored: [string, string, ...string[]] = [...folds].reverse() as [string, string, ...string[]];
  // Reduce Motion: the halves don't slide; they fade in and out in place.
  const halfStyle = (side: -1 | 1) => reduced
    ? { opacity: shut }
    : { transform: [{ translateX: shut.interpolate({ inputRange: [0, 1], outputRange: [side * half, 0] }) }] };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="auto" accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: page, opacity: backdrop }]}>
        {state.words && (
          <View style={styles.words} accessibilityRole="header" accessibilityLiveRegion="polite">
            {state.words.top ? <Text style={styles.top}>{state.words.top}</Text> : null}
            {state.words.title ? <Text style={styles.title}>{state.words.title}</Text> : null}
            {state.words.sub ? <Text style={styles.sub}>{state.words.sub}</Text> : null}
          </View>
        )}
      </Animated.View>
      <Animated.View style={[styles.half, { left: 0, width: half }, halfStyle(-1)]}>
        <LinearGradient colors={folds} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[styles.half, { right: 0, width: half }, halfStyle(1)]}>
        <LinearGradient colors={foldsMirrored} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  words: { alignItems: "center", paddingHorizontal: gutter, gap: 6 },
  top: { fontFamily: fonts.semibold, fontSize: 22, color: maroonMastersColors.onMaroon, textAlign: "center" },
  title: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 40, color: maroonMastersColors.goldBright, textAlign: "center" },
  // Owner 2026-12-29: the edition sits a little closer to the name. Line height 32 leaves room above the numbers so their tops aren't cut off.
  sub: { marginTop: -8, fontFamily: fonts.semibold, fontSize: 24, lineHeight: 32, color: maroonMastersColors.goldBright, textAlign: "center" },
  half: { position: "absolute", top: 0, bottom: 0, overflow: "hidden" },
});
