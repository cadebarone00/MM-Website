import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

export interface KeypadLeg { name: string; bet: string; price: number }

const UP = defaultColors.gainOnDark;
const white = (a: number) => `rgba(255,255,255,${a})`;
const coins = (n: number) => Math.round(n).toLocaleString();
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"] as const;
/** Quick amounts: a share of the coins you have. */
const SHARES = [["25%", 0.25], ["50%", 0.5], ["75%", 0.75], ["Max", 1]] as const;
const KNOB = 56, KNOB_W = 104;

/**
 * Placing a bet (owner 2026-12-07; a full screen since 2026-12-24, after Kalshi's order screen, in place of the small
 * slide-up; owner's two reference screenshots): close top left, the bet, the pick and its price on top, the coins being
 * bet huge in the middle with "payout if right" under it, then a thin line with the coins you have, quick amounts
 * (25% / 50% / 75% / Max), a plain number pad (no boxes round the numbers), and a wide Slide to place bet.
 * A single pick also has + Parlay, top right (adds it to the parlay slip at the bottom of Predict). A parlay lists each
 * leg with its odds.
 */
export function PredictKeypadSheet({ title, period, pick, side, onSide, legs, balance, busy, error, format, payoutFor, onPlace, onParlay, parlayOff, onClose }: {
  /** The kind of bet ("Team Winner"), centered on top. */ title: string;
  /** Under it: "Round 3", "Day 2", or the trip's name for a whole-trip bet. */ period?: string;
  /** The pick, centered under that (left out: the first leg's name). */ pick?: string;
  /** A single pick's Yes | No switch, above the coins available: which side is being bought, and switching it. */
  side?: "yes" | "no"; onSide?: (side: "yes" | "no") => void;
  legs: KeypadLeg[]; balance: number; busy: boolean; error: string | null; format: (p: number) => string;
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
  const press = (key: string) => setText((t) => key === "⌫" ? t.slice(0, -1) : (t === "0" ? key : t + key).slice(0, 7));
  const ok = !busy && spend > 0 && !over;
  return <Modal visible animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={styles.page}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} onPress={onClose} style={styles.close}>
          <SymbolView name="xmark" size={15} weight="semibold" tintColor={colors.cream} />
        </Pressable>
        {onParlay && <Pressable accessibilityRole="button" accessibilityLabel={parlayOff ?? "Add to parlay"} disabled={!!parlayOff || busy} onPress={onParlay}
          style={[styles.parlay, (!!parlayOff || busy) && { opacity: 0.4 }]}>
          <Text style={styles.parlayText} numberOfLines={1}>{parlayOff ?? "+ Parlay"}</Text>
        </Pressable>}
      </View>

      {parlay ? <View>
        <Text style={styles.title} numberOfLines={1}>{legs.length}-Leg Parlay</Text>
        <View style={styles.legs}>
          {legs.map((l, i) => <View key={i} style={styles.legRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.legName} numberOfLines={1}>{l.name}</Text>
              <Text style={styles.legBet} numberOfLines={1}>{l.bet}</Text>
            </View>
            <Text style={styles.legPrice}>{format(l.price)}</Text>
          </View>)}
        </View>
      </View> : <View style={styles.head}>
        {/* Centered (owner 2026-12-24): the kind of bet, then its round / day / the trip's name, then the pick and its price. */}
        <Text style={styles.headType} numberOfLines={1}>{title}</Text>
        {!!period && <Text style={styles.headPeriod} numberOfLines={1}>{period}</Text>}
        <View style={styles.pickRow}>
          <Text style={styles.pickName} numberOfLines={2}>{pick ?? legs[0]?.name}</Text>
          <Text style={styles.pickPrice}>{format(legs[0]?.price ?? 0)}</Text>
        </View>
      </View>}

      {/* The middle: the coins being bet, big; what it pays if it comes true under it. */}
      <View style={styles.middle} accessible accessibilityLabel={`${coins(typed)} coins. Pays ${coins(payout)} if it wins`}>
        <View style={styles.amount}>
          <Text style={[styles.amountText, !text && { color: white(0.3) }, over && { color: colors.errorOnMaroon }]} numberOfLines={1} adjustsFontSizeToFit>{text ? coins(typed) : "0"}</Text>
          <Text style={styles.amountUnit}>coins</Text>
        </View>
        <Text style={[styles.payout, over && { color: colors.errorOnMaroon }]}>{over ? `You have ${coins(balance)}` : `${coins(payout)} payout if right`}</Text>
      </View>

      {/* Yes | No (owner 2026-12-24, Kalshi's little switch), just above the coins available: flips which side is bought. */}
      {!parlay && side && onSide && <View style={styles.sides} accessibilityRole="tablist" accessibilityLabel="Yes or no">
        {(["yes", "no"] as const).map((x) => <Pressable key={x} accessibilityRole="tab" accessibilityState={{ selected: side === x }} disabled={busy} hitSlop={6} onPress={() => { if (side !== x) onSide(x); }}
          style={[styles.side, side === x && (x === "yes" ? styles.sideYes : styles.sideNo)]}>
          <Text style={[styles.sideText, side === x && styles.sideTextOn]}>{x === "yes" ? "YES" : "NO"}</Text>
        </Pressable>)}
      </View>}
      {/* A thin line with the coins you have in the middle of it (a parlay: its odds too). */}
      <View style={styles.available}>
        <View style={styles.rule} />
        <Text style={styles.availableText}>{coins(balance)} available{parlay ? `   Odds ${format(combined)}` : ""}</Text>
        <View style={styles.rule} />
      </View>
      <View style={styles.shares}>
        {SHARES.map(([label, share]) => {
          const amount = Math.floor(max * share), on = amount > 0 && typed === amount;
          return <Pressable key={label} accessibilityRole="button" accessibilityLabel={label === "Max" ? "All my coins" : `${label} of my coins`} disabled={max <= 0}
            onPress={() => setText(String(amount))} style={({ pressed }) => [styles.share, on && styles.shareOn, pressed && { opacity: 0.6 }]}>
            <Text style={styles.shareText}>{label}</Text>
          </Pressable>;
        })}
      </View>

      <View style={styles.keypad}>
        {KEYS.map((k, i) => k === "" ? <View key={i} style={styles.keyGap} /> : <Pressable key={k} accessibilityRole="button" accessibilityLabel={k === "⌫" ? "Delete" : k}
          onPress={() => press(k)} style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}>
          <Text style={styles.keyText}>{k}</Text>
        </Pressable>)}
      </View>

      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <SlideToPlace label={busy ? "Saving…" : parlay ? "Slide to place parlay" : "Slide to place bet"} enabled={ok} busy={busy} resetKey={`${error ?? ""}#${text}`} onDone={() => onPlace(spend)} />
    </SafeAreaView>
  </Modal>;
}

/**
 * Slide to place the bet (Kalshi's "Slide to sell"): drag the round arrow to the right end and let go. Short of the end
 * it springs back. It goes back to the start when the bet didn't go through or the amount changes. VoiceOver: a double
 * tap places it.
 */
function SlideToPlace({ label, enabled, busy, resetKey, onDone }: { label: string; enabled: boolean; busy: boolean; /** Changes when the arrow should go back to the start. */ resetKey: string; onDone: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const latest = useRef({ enabled, onDone, travel: 0 });
  latest.current = { enabled, onDone, travel: Math.max(0, width - KNOB_W - 8) };
  const back = useMemo(() => () => Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start(), [x]);
  useEffect(() => { if (!busy) back(); }, [busy, resetKey, back]);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => latest.current.enabled,
    onMoveShouldSetPanResponder: () => latest.current.enabled,
    onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(latest.current.travel, g.dx))),
    onPanResponderRelease: (_, g) => {
      const { travel, onDone: done } = latest.current;
      if (travel > 0 && g.dx >= travel * 0.85) {
        Animated.timing(x, { toValue: travel, duration: 80, useNativeDriver: true }).start();
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        done();
      } else back();
    },
    onPanResponderTerminate: back,
  }), [x, back]);
  return <View style={[styles.slide, !enabled && !busy && { opacity: 0.4 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !enabled }} onAccessibilityTap={() => { if (enabled) onDone(); }}>
    <Text style={styles.slideText} numberOfLines={1}>{label}</Text>
    <Animated.View {...pan.panHandlers} style={[styles.knob, { transform: [{ translateX: x }] }]}>
      <SymbolView name="arrow.right" size={20} weight="semibold" tintColor={colors.page} />
    </Animated.View>
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page, paddingHorizontal: gutter, paddingBottom: gutter, gap: 12 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  close: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: white(0.22), alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.semibold, fontSize: 14, color: white(0.7) },
  head: { alignItems: "center" },
  headType: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream, textAlign: "center" },
  headPeriod: { marginTop: 1, fontFamily: fonts.semibold, fontSize: 14, color: white(0.7), textAlign: "center" },
  pickRow: { marginTop: 8, flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 10 },
  sides: { alignSelf: "center", flexDirection: "row", padding: 3, borderRadius: radius.pill, backgroundColor: white(0.1) },
  side: { minWidth: 64, minHeight: 32, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  sideYes: { backgroundColor: "#2f8f55" },
  sideNo: { backgroundColor: "#b8463f" },
  sideText: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, color: white(0.7) },
  sideTextOn: { color: colors.white },
  pickName: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 24, lineHeight: 29, color: colors.cream, textAlign: "center" },
  pickPrice: { fontFamily: fonts.bold, fontSize: 18, color: UP, fontVariant: ["tabular-nums"] },
  legs: { marginTop: 6, borderRadius: radius.control, borderWidth: 1, borderColor: white(0.12), paddingHorizontal: 12 },
  legRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: white(0.1) },
  legName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  legBet: { fontFamily: fonts.regular, fontSize: 12, color: white(0.7) },
  legPrice: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream, fontVariant: ["tabular-nums"] },
  middle: { flex: 1, minHeight: 96, alignItems: "center", justifyContent: "center", gap: 2 },
  amount: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 8, maxWidth: "100%" },
  amountText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 76, lineHeight: 84, color: colors.cream, fontVariant: ["tabular-nums"] },
  amountUnit: { fontFamily: fonts.semibold, fontSize: 16, color: white(0.7) },
  payout: { fontFamily: fonts.bold, fontSize: 15, color: UP, fontVariant: ["tabular-nums"] },
  available: { flexDirection: "row", alignItems: "center", gap: 12 },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: white(0.18) },
  availableText: { fontFamily: fonts.semibold, fontSize: 13, color: white(0.7), fontVariant: ["tabular-nums"] },
  shares: { flexDirection: "row", gap: 8 },
  share: { flex: 1, minHeight: 40, borderRadius: radius.pill, borderWidth: 1, borderColor: white(0.22), alignItems: "center", justifyContent: "center" },
  shareOn: { borderColor: colors.goldBright, borderWidth: 1.5 },
  shareText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  keypad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 6 },
  key: { width: "32%", height: 48, borderRadius: radius.control, alignItems: "center", justifyContent: "center" },
  keyGap: { width: "32%", height: 48 },
  keyPressed: { backgroundColor: white(0.12) },
  keyText: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
  parlay: { minHeight: 36, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center", paddingHorizontal: 14, maxWidth: "70%" },
  parlayText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  slide: { height: KNOB + 8, borderRadius: radius.pill, backgroundColor: white(0.1), justifyContent: "center", padding: 4 },
  slideText: { position: "absolute", left: KNOB_W + 12, right: 16, textAlign: "center", fontFamily: fonts.semibold, fontSize: 16, color: white(0.7) },
  knob: { width: KNOB_W, height: KNOB, borderRadius: KNOB / 2, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
