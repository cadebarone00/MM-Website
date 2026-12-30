import { useEffect, useState } from "react";
import * as Haptics from "expo-haptics";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { shotgunOpensOn, stepShotgunHole } from "~/lib/startHoleChoice.ts";
import { colors, fonts, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Shotgun start (owner 2026-12-30): the little pop-up behind the Shotgun choice in round setup. Minus, the hole, plus;
 * Done saves it and the Shotgun choice shows as picked with that hole. Closing any other way changes nothing.
 * `hole` = the round's saved start hole: a Shotgun hole opens on itself, hole 1 / 10 / none opens on 2.
 */
export function ShotgunHolePicker({ visible, hole, onDone, onClose }: { visible: boolean; hole: number | undefined; onDone: (hole: number) => void; onClose: () => void }) {
  const palette = useTripColors();
  const [value, setValue] = useState(shotgunOpensOn(hole));
  useEffect(() => { if (visible) setValue(shotgunOpensOn(hole)); }, [visible, hole]);
  const step = (by: 1 | -1) => { Haptics.selectionAsync().catch(() => {}); setValue((now) => stepShotgunHole(now, by)); };
  const round = (label: string, text: string, by: 1 | -1) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={() => step(by)} style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
      <Text style={styles.stepText}>{text}</Text>
    </Pressable>
  );
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={[styles.box, { backgroundColor: palette.page }]} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">Shotgun Start</Text>
          <Text style={styles.sub}>Starting Hole</Text>
          <View style={styles.row}>
            {round("Previous hole", "−", -1)}
            <Text style={styles.hole} accessibilityLabel={`Hole ${value}`} accessibilityLiveRegion="polite">{value}</Text>
            {round("Next hole", "+", 1)}
          </View>
          <Pressable accessibilityRole="button" onPress={() => { Haptics.selectionAsync().catch(() => {}); onDone(value); }} style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.sheetBackdrop, padding: 32 },
  box: { width: 260, borderRadius: radius.card, borderWidth: 1, borderColor: colors.gold, paddingVertical: 18, paddingHorizontal: 20, alignItems: "center", gap: 6 },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.7) },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", alignSelf: "stretch", marginVertical: 10 },
  step: { width: 52, height: 52, minWidth: minTap, borderRadius: 26, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.gold },
  stepText: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 30, color: colors.gold },
  // A fixed width so 9 → 10 never moves the buttons.
  hole: { width: 80, textAlign: "center", fontFamily: fonts.bold, fontSize: 44, color: colors.cream },
  done: { alignSelf: "stretch", height: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  doneText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  pressed: { opacity: 0.75 },
});
