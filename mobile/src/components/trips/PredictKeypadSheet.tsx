import { useState } from "react";
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { SheetGrabber } from "~/components/SheetGrabber.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { useDragToClose } from "~/components/dragToClose.ts";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

export interface KeypadLeg { name: string; bet: string; price: number }

const UP = defaultColors.gainOnDark;
const white = (a: number) => `rgba(255,255,255,${a})`;
const coins = (n: number) => Math.round(n).toLocaleString();
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Max", "0", "⌫"] as const;

/**
 * Placing a bet (owner 2026-12-07): the pick(s) and odds on top, the coin amount typed on a keypad, the payout if it comes
 * true, then Place Bet. A single pick also has Parlay (adds it to the parlay slip at the bottom of Predict). A parlay shows
 * each leg with its odds and Place Parlay.
 */
export function PredictKeypadSheet({ title, legs, balance, busy, error, format, payoutFor, onPlace, onParlay, parlayOff, onClose }: {
  title: string; legs: KeypadLeg[]; balance: number; busy: boolean; error: string | null; format: (p: number) => string;
  payoutFor: (spend: number) => number; onPlace: (spend: number) => void;
  /** Single picks: add to the parlay instead. `parlayOff` = why it can't be added (shown on the button), or null. */
  onParlay?: () => void; parlayOff?: string | null; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [text, setText] = useState("");
  const max = Math.floor(balance);
  const typed = Number(text) || 0, over = typed > max, spend = Math.min(max, typed);
  const payout = spend > 0 ? payoutFor(spend) : 0;
  const parlay = legs.length > 1;
  const combined = legs.reduce((a, l) => a * l.price, 1);
  const press = (key: (typeof KEYS)[number]) => setText((t) => key === "⌫" ? t.slice(0, -1) : key === "Max" ? String(max) : (t === "0" ? key : t + key).slice(0, 7));
  const { height } = useWindowDimensions();
  const [sheetHeight, setSheetHeight] = useState(height);
  const drag = useDragToClose(onClose, sheetHeight);
  const ok = !busy && spend > 0 && !over;
  const glass = useGlass();
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View {...drag.bodyPanHandlers} style={{ transform: [{ translateY: drag.y }] }}><SafeAreaView edges={["bottom"]} style={[styles.sheet, glass && styles.glassSheet]} onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}>
        {/* Apple Liquid Glass body on iOS 26 (maroon tint); solid maroon elsewhere. */}
        <GlassBacking radius={34} tint={`${colors.page}cc`} />
        <View style={styles.grabArea} />
        <View style={styles.top}>
          <Text style={styles.title} numberOfLines={1}>{parlay ? `${legs.length}-Leg Parlay` : title}</Text>
          <SheetClose onPress={onClose} />
        </View>
        {parlay ? <View style={styles.legs}>
          {legs.map((l, i) => <View key={i} style={styles.legRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.legName} numberOfLines={1}>{l.name}</Text>
              <Text style={styles.legBet} numberOfLines={1}>{l.bet}</Text>
            </View>
            <Text style={styles.legPrice}>{format(l.price)}</Text>
          </View>)}
          <View style={[styles.legRow, styles.legTotal]}><Text style={styles.legName}>Odds</Text><Text style={[styles.legPrice, { color: UP }]}>{format(combined)}</Text></View>
        </View> : <View style={styles.pick}>
          <Text style={styles.pickName} numberOfLines={2}>{legs[0]?.name}</Text>
          <View style={styles.pickPrice}><Text style={styles.pickPriceText}>{format(legs[0]?.price ?? 0)}</Text></View>
        </View>}

        <View style={[styles.amount, over && styles.amountOver]} accessibilityLabel={`${coins(typed)} coins`}>
          <Text style={[styles.amountText, !text && { color: white(0.3) }]}>{text ? coins(typed) : "0"}</Text>
          <Text style={styles.amountUnit}>coins</Text>
        </View>
        <View style={styles.summary}>
          <Text style={[styles.small, over && { color: colors.errorOnMaroon }]}>{over ? `You have ${coins(balance)}` : `${coins(balance)} available`}</Text>
          <Text style={styles.small}>Payout <Text style={{ color: UP, fontFamily: fonts.bold }}>{coins(payout)}</Text></Text>
        </View>

        <View style={styles.keypad}>
          {KEYS.map((k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={k === "⌫" ? "Delete" : k === "Max" ? "All my coins" : k}
            onPress={() => press(k)} style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}>
            <Text style={[styles.keyText, k === "Max" && styles.keySmall]}>{k}</Text>
          </Pressable>)}
        </View>

        {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
        <View style={styles.actions}>
          {onParlay && <Pressable accessibilityRole="button" accessibilityLabel={parlayOff ?? "Add to parlay"} disabled={!!parlayOff || busy} onPress={onParlay}
            style={[styles.parlay, (!!parlayOff || busy) && { opacity: 0.4 }]}>
            <Text style={styles.parlayText} numberOfLines={1}>{parlayOff ?? "+ Parlay"}</Text>
          </Pressable>}
          <Pressable accessibilityRole="button" disabled={!ok} onPress={() => onPlace(spend)} style={[styles.place, !ok && { opacity: 0.4 }]}>
            <Text style={styles.placeText}>{busy ? "Saving…" : parlay ? "Place Parlay" : "Place Bet"}</Text>
          </Pressable>
        </View>
      </SafeAreaView><SheetGrabber drag={drag} /></Animated.View>
    </View>
  </Modal>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: withAlpha(colors.black, 0.5) },
  sheet: { paddingHorizontal: gutter, paddingBottom: gutter, gap: 10, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.page, borderTopWidth: 1, borderColor: white(0.12) },
  glassSheet: { backgroundColor: "transparent", borderTopLeftRadius: radius.glassSheet, borderTopRightRadius: radius.glassSheet, overflow: "hidden", borderTopWidth: StyleSheet.hairlineWidth, borderColor: white(0.22) },
  grabArea: { minHeight: 28, alignItems: "center", justifyContent: "center" },
  grab: { width: 36, height: 4, borderRadius: 2, backgroundColor: white(0.3) },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, color: white(0.7) },
  pick: { flexDirection: "row", alignItems: "center", gap: 12 },
  pickName: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  pickPrice: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.close, backgroundColor: "rgba(127,211,154,0.14)", borderWidth: 1, borderColor: "rgba(127,211,154,0.5)" },
  pickPriceText: { fontFamily: fonts.bold, fontSize: 18, color: "#bff0cd", fontVariant: ["tabular-nums"] },
  legs: { borderRadius: radius.control, borderWidth: 1, borderColor: white(0.12), paddingHorizontal: 12 },
  legRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: white(0.1) },
  legTotal: { borderBottomWidth: 0 },
  legName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  legBet: { fontFamily: fonts.regular, fontSize: 12, color: white(0.7) },
  legPrice: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream, fontVariant: ["tabular-nums"] },
  amount: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 8, minHeight: 64, borderRadius: radius.toast, borderWidth: 1.5, borderColor: white(0.2), backgroundColor: withAlpha(colors.black, 0.25), paddingVertical: 8 },
  amountOver: { borderColor: colors.errorOnMaroon },
  amountText: { fontFamily: fonts.bold, fontSize: 36, color: colors.cream, fontVariant: ["tabular-nums"] },
  amountUnit: { fontFamily: fonts.semibold, fontSize: 13, color: white(0.7) },
  summary: { flexDirection: "row", justifyContent: "space-between" },
  small: { fontFamily: fonts.regular, fontSize: 14, color: white(0.7) },
  keypad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  key: { width: "32%", height: 52, borderRadius: radius.control, backgroundColor: white(0.08), alignItems: "center", justifyContent: "center" },
  keyPressed: { backgroundColor: white(0.2) },
  keyText: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  keySmall: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.6 },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
  actions: { flexDirection: "row", gap: 10, marginTop: 2 },
  parlay: { flex: 1, minHeight: 50, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  parlayText: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  place: { flex: 1.4, minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  placeText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
