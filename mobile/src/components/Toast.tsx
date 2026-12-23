import { useEffect, useState, useSyncExternalStore } from "react";
import { Animated, Pressable, StyleSheet } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReduceMotion } from "~/lib/motion.ts";
import { colors, fonts, gutter, motion, radius, withAlpha } from "~/lib/theme.ts";

/**
 * A toast at the top of the screen (owner 2026-12-08, first used for "This round is private"): a slim maroon box that
 * slides down under the status bar and goes away by itself after 3 seconds (tap to dismiss sooner). It shows on top of open
 * sheets too (see `hosts` below).
 * Any screen: showToast("…").
 */
type Toast = { id: number; message: string; ms: number; leaving: boolean };
let current: Toast | null = null;
let nextId = 1;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

/**
 * Hosts on screen, newest last (owner 2026-12-22: a toast must show on top of an open sheet). The app root has one and every
 * sheet (SlideUp, AppModal, the side menu) has its own, because a sheet opens in its own layer above the root. Only the
 * newest (top) host draws the toast; when that sheet closes, the one under it takes over. The 3-second timer lives here,
 * not in a host, so a toast still goes away after the sheet that showed it closes.
 */
let hosts: number[] = [];
let nextHost = 1;

/** Slide it out (the top host animates while `leaving`), then clear it. */
function startLeave(id: number) {
  if (current?.id !== id || current.leaving) return;
  current = { ...current, leaving: true };
  emit();
  setTimeout(() => hideToast(id), motion.quick + 40);
}

export function showToast(message: string, ms = 3000): void {
  const id = nextId++;
  current = { id, message, ms, leaving: false };
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => startLeave(id), ms);
  emit();
}
const hideToast = (id: number) => { if (current?.id === id) { current = null; emit(); } };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => current;
const topHost = () => hosts[hosts.length - 1] ?? 0;

/** `base` = the app root's host: always the bottom of the stack, even if a sheet mounted first. */
export function ToastHost({ base = false }: { base?: boolean } = {}) {
  const [hostId] = useState(() => nextHost++);
  useEffect(() => {
    hosts = base ? [hostId, ...hosts] : [...hosts, hostId];
    emit();
    return () => { hosts = hosts.filter((h) => h !== hostId); emit(); };
  }, [hostId, base]);
  const toast = useSyncExternalStore(subscribe, snapshot);
  const isTop = useSyncExternalStore(subscribe, topHost) === hostId;
  const insets = useSafeAreaInsets();
  const [y] = useState(() => new Animated.Value(-120));
  // Reduce Motion: the toast just appears and disappears (no slide).
  const reduceMotion = useReduceMotion();
  const shownId = toast && isTop ? toast.id : null;
  useEffect(() => {
    if (shownId === null) return;
    if (reduceMotion) { y.setValue(0); return; }
    y.setValue(-120);
    Animated.spring(y, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
  }, [shownId, y, reduceMotion]);
  const leaving = !!toast?.leaving;
  useEffect(() => {
    if (!leaving || reduceMotion) return;
    Animated.timing(y, { toValue: -120, duration: motion.quick, useNativeDriver: true }).start();
  }, [leaving, y, reduceMotion]);
  if (!toast || !isTop) return null;
  return (
    <Animated.View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 6, transform: [{ translateY: y }] }]}>
      <Pressable accessibilityRole="alert" accessibilityLabel={toast.message} onPress={() => startLeave(toast.id)} style={styles.toast}>
        <Text style={styles.text} numberOfLines={2}>{toast.message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: gutter, right: gutter, alignItems: "center", zIndex: 100, elevation: 30 },
  toast: { maxWidth: 420, minHeight: 44, paddingHorizontal: 18, paddingVertical: 11, borderRadius: radius.toast, justifyContent: "center",
    backgroundColor: colors.raised, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.45),
    shadowColor: colors.black, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  text: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
});
