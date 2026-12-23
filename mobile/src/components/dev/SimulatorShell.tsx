import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { router } from "expo-router";
import { PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";

/**
 * Dev only: the frame every simulator uses (Building blocks → Simulators). The screen fills the phone and looks and acts
 * like the real one; a small "SIM" button top right slides the controls down over it, and they tuck away again.
 * The controls also hold "Exit simulator", since the real screen has no simulator back button.
 * `overlay` draws over the whole phone, top edge included (e.g. a pretend Dynamic Island / lock screen), under the controls.
 * Drag the floating SIM button to reposition it; tapping it opens or closes the controls.
 */
/** The simulator control now floats above the screen; old inline slots render nothing. */
export function SimPillSlot() { return null; }
export function SimulatorShell({ title, controls, children, overlay, background = colors.page, ownsSafeArea = false }: {
  title: string; controls: ReactNode; children: ReactNode; overlay?: ReactNode; background?: string;
  /** The screen already keeps clear of the status bar itself (the trip page): don't add that gap a second time. */
  ownsSafeArea?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const bounds = { maxX: Math.max(0, width - 44), minY: insets.top, maxY: Math.max(insets.top, height - insets.bottom - 32) };
  const limits = useRef(bounds);
  limits.current = bounds;
  const [position, setPosition] = useState(() => ({ x: Math.max(0, width - gutter - 44), y: insets.top + 8 }));
  const positionRef = useRef(position);
  positionRef.current = position;
  const origin = useRef(position);
  const clamp = (x: number, y: number) => ({ x: Math.min(limits.current.maxX, Math.max(0, x)), y: Math.min(limits.current.maxY, Math.max(limits.current.minY, y)) });
  useEffect(() => { setPosition(current => clamp(current.x, current.y)); }, [width, height, insets.top, insets.bottom]);
  const drag = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4,
    onPanResponderGrant: () => { origin.current = positionRef.current; },
    onPanResponderMove: (_, gesture) => setPosition(clamp(origin.current.x + gesture.dx, origin.current.y + gesture.dy)),
    onPanResponderRelease: (_, gesture) => setPosition(clamp(origin.current.x + gesture.dx, origin.current.y + gesture.dy)),
  }), []);
  return (
    <View style={[styles.page, { backgroundColor: background }]}>
      {ownsSafeArea ? <View style={styles.page}>{children}</View> : <SafeAreaView style={styles.page} edges={["top"]}>{children}</SafeAreaView>}
      {overlay}
      {open && <Pressable accessibilityLabel="Hide simulator controls" onPress={() => setOpen(false)} style={styles.backdrop} />}
      {open && <View style={[styles.panel, { top: insets.top + 52 }]}>
        <View style={styles.panelHead}>
          <Text style={styles.panelTitle}>{title}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8}><Text style={styles.exit}>Exit simulator</Text></Pressable>
        </View>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>{controls}</ScrollView>
      </View>}
      <View {...drag.panHandlers} style={[styles.togglePosition, { left: position.x, top: position.y }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={open ? "Hide simulator controls" : "Show simulator controls"} accessibilityHint="Drag to move the simulator button" accessibilityState={{ expanded: open }}
          onPress={() => setOpen(value => !value)} style={[styles.toggle, open && styles.toggleOn]}>
          <Text style={[styles.toggleText, open && styles.toggleTextOn]}>{open ? "X" : "SIM"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** One row of tap-to-pick choices inside a simulator's controls. */
export function SimRow<T extends string | number | boolean>({ label, items, value, onChange }: { label: string; items: [T, string][]; value: T; onChange: (value: T) => void }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {items.map(([id, text]) => <Pressable key={String(id)} accessibilityRole="radio" accessibilityState={{ checked: value === id }} onPress={() => onChange(id)}
          style={[styles.chip, value === id && styles.chipOn]}><Text style={[styles.chipText, value === id && styles.chipTextOn]}>{text}</Text></Pressable>)}
      </ScrollView>
    </View>
  );
}

/** An outlined action button inside a simulator's controls (e.g. "New random trip"). */
export function SimButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.action}><Text style={styles.actionText}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: withAlpha(colors.black, 0.35) },
  panel: { position: "absolute", left: gutter, right: gutter, maxHeight: "70%", padding: 12, gap: 8, borderRadius: 14, borderWidth: 1,
    borderColor: withAlpha(colors.avatarGold, 0.45), backgroundColor: colors.inviteFill, shadowColor: colors.black, shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  panelHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 28 },
  panelTitle: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.avatarGold, textTransform: "uppercase" },
  exit: { fontFamily: fonts.bold, fontSize: 12, color: colors.cream, textDecorationLine: "underline" },
  togglePosition: { position: "absolute", width: 44, height: 32, zIndex: 30 },
  toggle: { width: 44, height: 32, paddingHorizontal: 8, borderRadius: 999, alignItems: "center", justifyContent: "center",
    backgroundColor: withAlpha(colors.black, 0.45), borderWidth: 1, borderColor: colors.avatarGold },
  toggleOn: { backgroundColor: colors.avatarGold },
  toggleText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.avatarGold },
  toggleTextOn: { color: colors.page },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowLabel: { width: 84, fontFamily: fonts.semibold, fontSize: 12, color: withAlpha(colors.cream, 0.7) },
  chip: { minHeight: 32, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.4), justifyContent: "center" },
  chipOn: { backgroundColor: colors.avatarGold, borderColor: colors.avatarGold },
  chipText: { fontFamily: fonts.bold, fontSize: 12, color: colors.cream },
  chipTextOn: { color: colors.page },
  action: { alignSelf: "flex-start", minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.avatarGold, justifyContent: "center", marginTop: 2 },
  actionText: { fontFamily: fonts.bold, fontSize: 12, color: colors.avatarGold },
});
