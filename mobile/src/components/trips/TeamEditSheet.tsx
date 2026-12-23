import { memo, useRef, useState } from "react";
import { KeyboardAvoidingView, PanResponder, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { teamColor } from "@/lib/platform/teamColors";
import { hexToHsv, hsvToHex, wheelAt, wheelSpot, type Hsv } from "~/lib/colorWheel.ts";
import { colors, fonts, minTap, radius, withAlpha } from "~/lib/theme.ts";

export type TeamEdit = { name?: string; color?: string };
const SIZE = 220, R = SIZE / 2, BAR = 32, SLICES = 90;

/** Trip Home → the pencil by a team's name (owner 2026-12-20): its name, and its color on a wheel. Tapping outside changes nothing. */
export function TeamEditSheet({ name, color, onSave, onClose }: { name: string; /** The team's color now, #rrggbb. */ color: string; onSave: (edit: TeamEdit) => Promise<boolean>; onClose: () => void }) {
  const [text, setText] = useState(name);
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(color));
  const [busy, setBusy] = useState(false);
  const hex = hsvToHex(hsv);
  const paint = teamColor(hex)!;
  const spot = wheelSpot(hsv, R);
  const wheel = useTouch((x, y) => setHsv((c) => ({ ...wheelAt(x, y, R), v: c.v < 0.2 ? 1 : c.v })));
  const bar = useTouch((x) => setHsv((c) => ({ ...c, v: Math.max(0, Math.min(1, x / SIZE)) })));
  const save = async () => {
    const edit: TeamEdit = { ...(text.trim() !== name ? { name: text.trim() } : {}), ...(hex !== color.toLowerCase() ? { color: hex } : {}) };
    if (!Object.keys(edit).length) return onClose();
    setBusy(true);
    const saved = await onSave(edit);
    setBusy(false);
    if (saved) onClose();
  };
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      <View style={styles.panel}>
        <TextInput value={text} onChangeText={setText} maxLength={120} returnKeyType="done" selectTextOnFocus accessibilityLabel="Team name" style={[styles.name, { backgroundColor: paint.base, color: paint.text }]} />
        <View {...wheel} accessible accessibilityRole="adjustable" accessibilityLabel="Team color" accessibilityValue={{ text: hex }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => setHsv((c) => ({ ...c, h: (c.h + (e.nativeEvent.actionName === "increment" ? 15 : 345)) % 360 }))} style={styles.wheel}>
          <Wheel />
          <View pointerEvents="none" style={[styles.marker, { left: spot.x - 14, top: spot.y - 14, backgroundColor: hex }]} />
        </View>
        <View {...bar} accessible accessibilityRole="adjustable" accessibilityLabel="Brightness" accessibilityValue={{ min: 0, max: 100, now: Math.round(hsv.v * 100) }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => setHsv((c) => ({ ...c, v: Math.max(0, Math.min(1, c.v + (e.nativeEvent.actionName === "increment" ? 0.1 : -0.1))) }))} style={styles.bar}>
          <LinearGradient pointerEvents="none" colors={["#000000", hsvToHex({ ...hsv, v: 1 })]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.barFill} />
          <View pointerEvents="none" style={[styles.marker, { left: hsv.v * SIZE - 14, top: BAR / 2 - 14, backgroundColor: hex }]} />
        </View>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void save()} style={({ pressed }) => [styles.save, (pressed || busy) && { opacity: 0.6 }]}><Text style={styles.saveText}>Save</Text></Pressable>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

/** Touch or drag: where the finger is inside the view. (Its children ignore touches, so the first spot is the view's own.) */
function useTouch(at: (x: number, y: number) => void) {
  const latest = useRef(at);
  latest.current = at;
  const from = useRef({ x: 0, y: 0 }).current;
  return useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { from.x = e.nativeEvent.locationX; from.y = e.nativeEvent.locationY; latest.current(from.x, from.y); },
    onPanResponderMove: (_, g) => latest.current(from.x + g.dx, from.y + g.dy),
  })).current.panHandlers;
}

/** The wheel itself never changes, so it's drawn once: thin slices of every hue, fading to white in the middle. */
const Wheel = memo(function Wheel() {
  const point = (deg: number) => { const p = wheelSpot({ h: deg, s: 1 }, R); return `${p.x} ${p.y}`; };
  const step = 360 / SLICES;
  return <View pointerEvents="none"><Svg width={SIZE} height={SIZE}>
    <Defs><RadialGradient id="white" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#ffffff" stopOpacity={1} /><Stop offset="1" stopColor="#ffffff" stopOpacity={0} /></RadialGradient></Defs>
    {Array.from({ length: SLICES }, (_, i) => <Path key={i} d={`M${R} ${R} L${point((i - 0.5) * step)} A${R} ${R} 0 0 1 ${point((i + 0.7) * step)} Z`} fill={hsvToHex({ h: i * step, s: 1, v: 1 })} />)}
    <Circle cx={R} cy={R} r={R} fill="url(#white)" />
  </Svg></View>;
});

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.black, 0.6) },
  panel: { width: 300, alignItems: "center", gap: 20, padding: 20, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorder, backgroundColor: colors.page },
  name: { alignSelf: "stretch", minHeight: 52, paddingHorizontal: 14, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorder, textAlign: "center", fontFamily: fonts.bold, fontSize: 18 },
  wheel: { width: SIZE, height: SIZE },
  bar: { width: SIZE, height: BAR, justifyContent: "center" },
  barFill: { height: 16, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.boardBorder },
  marker: { position: "absolute", width: 28, height: 28, borderRadius: 14, borderWidth: 3, borderColor: colors.white },
  save: { alignSelf: "stretch", minHeight: minTap, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.avatarGold },
  saveText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
});
