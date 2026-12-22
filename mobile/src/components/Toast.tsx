import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReduceMotion } from "~/lib/motion.ts";
import { colors, fonts, gutter, motion, radius, withAlpha } from "~/lib/theme.ts";

/**
 * A toast at the top of the screen (owner 2026-12-08, first used for "This round is private"): a slim maroon box that
 * slides down under the status bar and goes away by itself after 3 seconds (tap to dismiss sooner). The host sits at the
 * top of the whole app (app/_layout.tsx), so a toast still shows after the sheet that asked for it closes.
 * Any screen: showToast("…").
 */
type Toast = { id: number; message: string; ms: number };
let current: Toast | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export function showToast(message: string, ms = 3000): void { current = { id: nextId++, message, ms }; emit(); }
const hideToast = (id: number) => { if (current?.id === id) { current = null; emit(); } };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => current;

export function ToastHost() {
  const toast = useSyncExternalStore(subscribe, snapshot);
  const insets = useSafeAreaInsets();
  const [y] = useState(() => new Animated.Value(-120));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Reduce Motion: the toast just appears and disappears (no slide).
  const reduceMotion = useReduceMotion();
  const reduceRef = useRef(reduceMotion);
  reduceRef.current = reduceMotion;
  // Slides up and out first, then clears (so there's always something on screen while it moves).
  const [leave] = useState(() => (id: number) => {
    if (reduceRef.current) { hideToast(id); return; }
    Animated.timing(y, { toValue: -120, duration: motion.quick, useNativeDriver: true }).start(() => hideToast(id));
  });
  useEffect(() => {
    if (!toast) return;
    if (reduceRef.current) y.setValue(0);
    else {
      y.setValue(-120);
      Animated.spring(y, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
    }
    timer.current = setTimeout(() => leave(toast.id), toast.ms);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [toast, y, leave]);
  if (!toast) return null;
  return (
    <Animated.View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 6, transform: [{ translateY: y }] }]}>
      <Pressable accessibilityRole="alert" accessibilityLabel={toast.message} onPress={() => leave(toast.id)} style={styles.toast}>
        <Text style={styles.text} numberOfLines={2}>{toast.message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: gutter, right: gutter, alignItems: "center", zIndex: 100, elevation: 30 },
  toast: { maxWidth: 420, minHeight: 44, paddingHorizontal: 18, paddingVertical: 11, borderRadius: radius.toast, justifyContent: "center",
    backgroundColor: colors.maroon700, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.45),
    shadowColor: colors.black, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  text: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
});
