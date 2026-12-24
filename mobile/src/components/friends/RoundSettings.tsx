import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView } from "expo-symbols";
import type { RoundSettings, RoundSettingsChange } from "@/lib/platform/liveRoundSettings";
import { SlideUp } from "~/components/SlideUp.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * My own round's gear (owner 2026-12-08, project_specs.md "Round settings gear on my own LIVE round"): the same gear and
 * the same two switches on the live round page and the saved round page. Turning Comments & reactions off asks first:
 * Turn off (hidden from everyone, kept saved) or Turn off & delete (gone for good, after a second check).
 */
export type RoundSettingsControls = { value: RoundSettings | null; saving: boolean; problem: string | null; change: (change: RoundSettingsChange) => void;
  /** A submitted round with a hole-by-hole card: Edit Stats (owner 2026-12-10) — scores stay locked, stats open on THE scorecard. */
  editStats?: () => void };

/** The gear + the settings sheet, ready for LiveRoundSheetView's `settingsButton` / `innerSheet`. Nothing when it isn't my round. */
export function useRoundSettingsSheet(controls: RoundSettingsControls | null) {
  const [open, setOpen] = useState(false);
  if (!controls?.value) return { settingsButton: undefined, innerSheet: null };
  const settingsButton = <Pressable accessibilityRole="button" accessibilityLabel="Round settings" onPress={() => setOpen(true)} style={styles.gear}>
    <SymbolView name="gearshape" size={22} tintColor={colors.goldBright} />
  </Pressable>;
  // Opens inside the round sheet (iOS shows nothing for a second pop-up opened beside it).
  const withClose = controls.editStats ? { ...controls, editStats: () => { setOpen(false); controls.editStats!(); } } : controls;
  const innerSheet = open ? <SlideUp calm onClose={() => setOpen(false)}><RoundSettingsBox controls={withClose} /></SlideUp> : null;
  return { settingsButton, innerSheet };
}

export function RoundSettingsBox({ controls }: { controls: RoundSettingsControls }) {
  const { value, saving, problem, change, editStats } = controls;
  if (!value) return null;
  const engagement = (on: boolean) => {
    if (on) { change({ engagement: true }); return; }
    askTurnOff().then((pick) => {
      if (pick === "keep") change({ engagement: false });
      if (pick === "delete") change({ engagement: false, deleteAll: true });
    });
  };
  return (
    <GoldBox outline="none" style={styles.box}>
      <Text style={styles.title}>Your round</Text>
      <PillToggle disabled={saving} tone="dark" label="Private round" note="Only you can see it. It still counts for your stats and handicap." value={value.private} onChange={(on) => change({ private: on })} />
      <PillToggle disabled={saving} tone="dark" label="Comments & reactions" note="Off hides them from everyone, you too. They stay saved until you turn them back on." value={value.engagementOn} onChange={engagement} />
      {/* Live rounds only (round alerts, 2026-12-24): the "rough start" heads-up to followers. */}
      {value.strugglingOn !== undefined && <PillToggle disabled={saving} tone="dark" label="Struggling alerts" note="Followers get a heads-up when your round is going badly. Off keeps it quiet." value={value.strugglingOn} onChange={(on) => change({ struggling: on })} />}
      {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
      {editStats && (
        <Pressable accessibilityRole="button" accessibilityHint="Your scores stay locked. Fix or add putts, fairways, greens and penalties." onPress={editStats}
          style={({ pressed }) => [styles.editStats, pressed && styles.pressed]}>
          <SymbolView name="lock.open" size={18} tintColor={colors.cream} />
          <View style={styles.editText}>
            <Text style={styles.editLabel}>Edit Stats</Text>
            <Text style={styles.editNote}>Scores stay locked. Fix or add putts, fairways, greens and penalties.</Text>
          </View>
          <SymbolView name="chevron.right" size={14} tintColor={colors.searchMuted} />
        </Pressable>
      )}
    </GoldBox>
  );
}

/** Turn off → "keep" (hide, keep saved) / "delete" (hide + delete all, checked twice) / null (cancel). */
function askTurnOff(): Promise<"keep" | "delete" | null> {
  return new Promise((resolve) => Alert.alert("Turn off comments & reactions?", "They'll be hidden from everyone, you too. You can keep them saved or delete them.", [
    { text: "Turn off", onPress: () => resolve("keep") },
    { text: "Turn off & delete", style: "destructive", onPress: () => Alert.alert("Delete all comments & reactions?", "This can't be undone.", [
      { text: "Cancel", style: "cancel", onPress: () => resolve(null) },
      { text: "Delete", style: "destructive", onPress: () => resolve("delete") },
    ], { cancelable: true, onDismiss: () => resolve(null) }) },
    { text: "Cancel", style: "cancel", onPress: () => resolve(null) },
  ], { cancelable: true, onDismiss: () => resolve(null) }));
}

const styles = StyleSheet.create({
  gear: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  box: { paddingHorizontal: gutter, paddingVertical: 14, gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  problem: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  editStats: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.searchMuted },
  pressed: { opacity: 0.6 },
  editText: { flex: 1, gap: 2 },
  editLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  editNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.searchMuted },
});
