import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { KeypadLeg } from "./PredictKeypadSheet.tsx";

const white = (a: number) => `rgba(255,255,255,${a})`;
/** The bar's share of the screen height (owner 2026-12-07: "15% of the page from the bottom"). */
export const PARLAY_BAR_SHARE = 0.15;
export const useParlayBarHeight = () => Math.round(useWindowDimensions().height * PARLAY_BAR_SHARE);

/**
 * The parlay slip (owner 2026-12-07): docked over the bottom 15% of the screen while legs are being picked, so the rest of
 * Predict stays scrollable to add more (every pick tapped joins it). Each leg is a list row: pick, bet, odds (× removes it); Place opens
 * the keypad. Above the whole screen (FullWindowOverlay on iOS) so it stays put while the page scrolls.
 */
export function PredictParlayBar({ legs, note, format, canPlace, onRemove, onClear, onPlace }: {
  legs: KeypadLeg[]; /** Why the last pick tapped couldn't join, shown for a moment. */ note?: string | null; format: (p: number) => string; canPlace: boolean; onRemove: (index: number) => void; onClear: () => void; onPlace: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const height = useParlayBarHeight();
  const insets = useSafeAreaInsets();
  const combined = legs.reduce((a, l) => a * l.price, 1);
  const bar = <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    <View style={[styles.bar, { height: height + insets.bottom, paddingBottom: insets.bottom + 6 }]} accessibilityLabel={`Parlay, ${legs.length} legs`}>
      <View style={styles.head}>
        <Text style={styles.title}>{legs.length}-Leg Parlay</Text>
        <Text style={styles.odds}>{format(combined)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Clear parlay" hitSlop={8} onPress={onClear}><Text style={styles.clear}>Clear</Text></Pressable>
        <Pressable accessibilityRole="button" disabled={!canPlace} onPress={onPlace} style={[styles.place, !canPlace && { opacity: 0.4 }]}>
          <Text style={styles.placeText}>{canPlace ? "Place" : "Add 1+"}</Text>
        </Pressable>
      </View>
      {note && <Text style={styles.note} accessibilityRole="alert">{note}</Text>}
      {/* The legs as a plain list (owner 2026-12-07: not cards): pick, its bet in grey, odds, × to remove. */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.list}>
        {legs.map((l, i) => <View key={i} style={[styles.row, i > 0 && styles.rowLine]}>
          <Text style={styles.rowText} numberOfLines={1}>{l.name}<Text style={styles.rowBet}>  {l.bet}</Text></Text>
          <Text style={styles.rowPrice}>{format(l.price)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${l.name}`} hitSlop={10} onPress={() => onRemove(i)}><Text style={styles.remove}>×</Text></Pressable>
        </View>)}
      </ScrollView>
    </View>
  </View>;
  return Platform.OS === "ios" ? <FullWindowOverlay>{bar}</FullWindowOverlay> : bar;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 10, gap: 8, borderTopLeftRadius: radius.predict, borderTopRightRadius: radius.predict,
    backgroundColor: colors.page, borderTopWidth: 1.5, borderColor: colors.goldBright, shadowColor: colors.black, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: -4 } },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.8, color: colors.cream },
  odds: { fontFamily: fonts.bold, fontSize: 16, color: "#bff0cd", fontVariant: ["tabular-nums"] },
  clear: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: white(0.7) },
  place: { minHeight: 34, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.goldBright, justifyContent: "center" },
  placeText: { fontFamily: fonts.bold, fontSize: 14, color: colors.page },
  note: { paddingHorizontal: gutter, fontFamily: fonts.regular, fontSize: 13, color: "#ffb4b4" },
  list: { paddingHorizontal: gutter },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 30 },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  rowText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  rowBet: { fontFamily: fonts.regular, fontSize: 12, color: white(0.7) },
  rowPrice: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
  remove: { fontFamily: fonts.bold, fontSize: 18, color: white(0.55) },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
