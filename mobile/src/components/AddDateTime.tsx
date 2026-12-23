import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";
import { Text } from "~/components/Text.tsx";
import { fonts, minTap } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * An empty date / time (owner 2026-12-16, native iOS step 1): Apple's "Add Date" / "Add Time" look, a calendar or clock
 * symbol and tinted text. Tapping it sets a first value, then the field shows the native iOS picker.
 */
export function AddDateTime({ kind, label, onPress }: { kind: "date" | "time" | "dateTime"; label: string; onPress: () => void }) {
  const colors = useTripColors();
  const text = kind === "time" ? "Add Time" : "Add Date";
  return <Pressable accessibilityRole="button" accessibilityLabel={`${text}: ${label}`} onPress={onPress} hitSlop={8}
    style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, minHeight: minTap, opacity: pressed ? 0.6 : 1 })}>
    <SymbolView name={kind === "time" ? "clock" : "calendar"} size={17} tintColor={colors.goldBright} />
    <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright }}>{text}</Text>
  </Pressable>;
}

/** The small "Clear" beside a set date / time (Apple Reminders style): back to empty. */
export function ClearDateTime({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useTripColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} onPress={onPress} hitSlop={8}>
    <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, opacity: 0.7 }}>Clear</Text>
  </Pressable>;
}
