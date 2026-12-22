import { StyleSheet, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { colors, radius } from "~/lib/theme.ts";

/** A QR invite code (spec "QR Invites" 2026-12-08): dark on cream with a quiet border so phones scan it from arm's length. */
export function QrCode({ value, size = 220 }: { value: string; size?: number }) {
  return (
    <View style={[styles.frame, { padding: Math.round(size * 0.08) }]} accessible accessibilityLabel="QR code to scan">
      <QRCode value={value} size={size} color={colors.ink} backgroundColor={CREAM} ecl="M" />
    </View>
  );
}

const CREAM = "#f4efe6";
const styles = StyleSheet.create({
  frame: { backgroundColor: CREAM, borderRadius: radius.card, alignSelf: "center" },
});
