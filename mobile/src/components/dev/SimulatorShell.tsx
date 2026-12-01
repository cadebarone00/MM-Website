import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Dev only: the frame every simulator uses (Building blocks → Simulators). The screen fills the phone and looks and acts
 * like the real one; a small "SIM" button top right slides the controls down over it, and they tuck away again.
 * The controls also hold "Exit simulator", since the real screen has no simulator back button.
 * `overlay` draws over the whole phone, top edge included (e.g. a pretend Dynamic Island / lock screen), under the controls.
 * A screen can put the SIM pill in its own header instead (<SimPillSlot />, e.g. the trip header row, owner 2026-11-30), so
 * nothing floats over the page; while no slot is showing (still loading, an error) the floating pill comes back.
 */
type SimPill = { open: boolean; toggle: () => void; register: () => () => void };
const SimPillContext = createContext<SimPill | null>(null);

/** The SIM pill, in a screen's own header. Shows nothing outside a simulator (the real app). */
export function SimPillSlot() {
  const sim = useContext(SimPillContext);
  useEffect(() => sim?.register(), [sim]);
  if (!sim) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={sim.open ? "Hide simulator controls" : "Show simulator controls"} accessibilityState={{ expanded: sim.open }}
    onPress={sim.toggle} style={[styles.inlineToggle, sim.open && styles.toggleOn]}>
    <Text style={[styles.toggleText, sim.open && styles.toggleTextOn]}>{sim.open ? "✕" : "SIM"}</Text>
  </Pressable>;
}
export function SimulatorShell({ title, controls, children, overlay, background = colors.maroon900, ownsSafeArea = false }: {
  title: string; controls: ReactNode; children: ReactNode; overlay?: ReactNode; background?: string;
  /** The screen already keeps clear of the status bar itself (the trip page): don't add that gap a second time. */
  ownsSafeArea?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [slots, setSlots] = useState(0);
  const insets = useSafeAreaInsets();
  const [pill] = useState<Omit<SimPill, "open">>(() => ({
    toggle: () => setOpen((o) => !o),
    register: () => { setSlots((n) => n + 1); return () => setSlots((n) => n - 1); },
  }));
  return (
    <View style={[styles.page, { backgroundColor: background }]}>
      <SimPillContext.Provider value={{ ...pill, open }}>
        {ownsSafeArea ? <View style={styles.page}>{children}</View> : <SafeAreaView style={styles.page} edges={["top"]}>{children}</SafeAreaView>}
      </SimPillContext.Provider>
      {overlay}
      {open && <Pressable accessibilityLabel="Hide simulator controls" onPress={() => setOpen(false)} style={styles.backdrop} />}
      {open && <View style={[styles.panel, { top: insets.top + 52 }]}>
        <View style={styles.panelHead}>
          <Text style={styles.panelTitle}>{title}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8}><Text style={styles.exit}>Exit simulator</Text></Pressable>
        </View>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>{controls}</ScrollView>
      </View>}
      {(slots === 0 || open) && <Pressable accessibilityRole="button" accessibilityLabel={open ? "Hide simulator controls" : "Show simulator controls"} accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)} style={[styles.toggle, { top: insets.top + 8 }, open && styles.toggleOn]}>
        <Text style={[styles.toggleText, open && styles.toggleTextOn]}>{open ? "✕" : "SIM"}</Text>
      </Pressable>}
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
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.35)" },
  panel: { position: "absolute", left: gutter, right: gutter, maxHeight: "70%", padding: 12, gap: 8, borderRadius: 14, borderWidth: 1,
    borderColor: "rgba(220,196,149,0.45)", backgroundColor: "#1f0a10", shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  panelHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 28 },
  panelTitle: { fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 1, color: colors.avatarGold, textTransform: "uppercase" },
  exit: { fontFamily: fonts.capsBold, fontSize: 12, color: colors.cream, textDecorationLine: "underline" },
  toggle: { position: "absolute", right: gutter, minWidth: 40, height: 28, paddingHorizontal: 8, borderRadius: 999, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: colors.avatarGold },
  inlineToggle: { minWidth: 40, height: 28, paddingHorizontal: 8, marginRight: 4, borderRadius: 999, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: colors.avatarGold },
  toggleOn: { backgroundColor: colors.avatarGold },
  toggleText: { fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 1, color: colors.avatarGold },
  toggleTextOn: { color: colors.maroon900 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowLabel: { width: 84, fontFamily: fonts.capsSemibold, fontSize: 12, color: "rgba(251,248,241,0.7)" },
  chip: { minHeight: 32, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: "rgba(220,196,149,0.4)", justifyContent: "center" },
  chipOn: { backgroundColor: colors.avatarGold, borderColor: colors.avatarGold },
  chipText: { fontFamily: fonts.capsBold, fontSize: 12, color: colors.cream },
  chipTextOn: { color: colors.maroon900 },
  action: { alignSelf: "flex-start", minHeight: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.avatarGold, justifyContent: "center", marginTop: 2 },
  actionText: { fontFamily: fonts.capsBold, fontSize: 12, color: colors.avatarGold },
});
