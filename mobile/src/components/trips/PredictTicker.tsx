import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { FullWindowOverlay } from "react-native-screens";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Polyline } from "react-native-svg";
import { colors as defaultColors, maroonMastersColors, fonts, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/** One mover on the ticker: the bet, who it's for, the move (top right) and its recent prices. */
export interface TickerItem { id: string; bet: string; who: string; what: string; move: { text: string; dir: number }; spark: number[]; onPress: () => void }

const UP = "#2f8a4c", DOWN = "#b3261e";
const CARD_W = 168, GAP = 10, SPEED = 28; // points a second
/** The card row's height, and the title above it ("Biggest Movers", owner 2026-12-08: "a little taller … title the ticker"). */
const CARDS_H = 92, TITLE_H = 22;
export const TICKER_HEIGHT = CARDS_H + TITLE_H;

/**
 * A small line chart drawn like the bet page's line chart (owner 2026-12-08): the price at even time steps, 2 points wide,
 * the same headroom (2¢ above and below, never squeezed into less than 4¢, so small moves look small), green when the price
 * went up over the window, red when down.
 */
function Spark({ prices }: { prices: number[] }) {
  const w = CARD_W - 20, h = 24;
  if (prices.length < 2) return <View style={{ width: w, height: h }} />;
  const lo = Math.max(0, Math.min(...prices) - 0.02), hi = Math.min(1, Math.max(...prices) + 0.02), span = Math.max(0.04, hi - lo);
  const points = prices.map((p, i) => `${(i / (prices.length - 1)) * w},${(1 - (p - lo) / span) * h}`).join(" ");
  return <Svg width={w} height={h}><Polyline points={points} fill="none" stroke={prices[prices.length - 1] >= prices[0] ? UP : DOWN} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></Svg>;
}

/**
 * Biggest Movers as a stock ticker (owner 2026-12-08): the trip's 10 biggest movers on a strip pinned to the bottom of the
 * screen, sliding slowly right to left and looping. A touch pauses it; a tap opens that bet.
 */
export function PredictTicker({ items }: { items: TickerItem[] }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const insets = useSafeAreaInsets();
  const x = useRef(new Animated.Value(0)).current;
  const [paused, setPaused] = useState(false);
  const width = items.length * (CARD_W + GAP);
  useEffect(() => {
    if (paused || !items.length) return;
    // From where it is now to one full set along, then start over (the second copy makes the loop seamless).
    let current = 0;
    const id = x.addListener(({ value }) => { current = value; });
    const run = () => {
      const left = width + current;
      Animated.timing(x, { toValue: -width, duration: Math.max(1, (left / SPEED) * 1000), easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
        if (finished) { x.setValue(0); current = 0; run(); }
      });
    };
    run();
    return () => { x.stopAnimation(); x.removeListener(id); };
  }, [paused, width, items.length, x]);
  if (!items.length) return null;
  const card = (item: TickerItem, copy: number) => (
    <Pressable key={`${copy}-${item.id}`} accessibilityRole="button" accessibilityLabel={`${item.bet}, ${item.who} ${item.what}, ${item.move.dir > 0 ? "up" : "down"} ${item.move.text.slice(2)}`}
      onPress={item.onPress} style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.bet} numberOfLines={1}>{item.bet}</Text>
        <Text style={[styles.move, { color: item.move.dir > 0 ? colors.gainOnDark : item.move.dir < 0 ? colors.lossOnDark : "rgba(255,255,255,0.6)" }]}>{item.move.text}</Text>
      </View>
      <Text style={styles.who} numberOfLines={1}>{item.who}{item.what ? <Text style={styles.what}>  {item.what}</Text> : null}</Text>
      <Spark prices={item.spark} />
    </Pressable>
  );
  const strip = (
    <View style={[styles.strip, { height: TICKER_HEIGHT + insets.bottom, paddingBottom: insets.bottom }]} accessibilityLabel="Biggest Movers"
      onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)} onTouchCancel={() => setPaused(false)}>
      <Text style={styles.title} accessibilityRole="header">Biggest Movers</Text>
      <Animated.View style={[styles.row, { transform: [{ translateX: x }] }]}>
        {items.map((item) => card(item, 0))}
        {items.map((item) => card(item, 1))}
      </Animated.View>
    </View>
  );
  return Platform.OS === "ios" ? <FullWindowOverlay>{strip}</FullWindowOverlay> : strip;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  // A clear gold line on top splits it off from the bets (owner 2026-12-08); the title sits a little higher.
  strip: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 4, backgroundColor: colors.page, borderTopWidth: 1, borderTopColor: withAlpha(colors.avatarGold, 0.75), overflow: "hidden" },
  row: { flexDirection: "row", gap: GAP, paddingLeft: GAP },
  // "Biggest Movers" as written (owner 2026-12-08: capital first letters only, not all caps).
  title: { height: TITLE_H, paddingHorizontal: 16, fontFamily: fonts.bold, fontSize: 14, color: withAlpha(colors.avatarGold, 0.95), textAlignVertical: "center" },
  card: { width: CARD_W, height: CARDS_H - 16, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.35), backgroundColor: withAlpha(colors.black, 0.25), justifyContent: "space-between" },
  top: { flexDirection: "row", alignItems: "center", gap: 6 },
  bet: { flex: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.5, color: withAlpha(colors.white, 0.7) },
  move: { fontFamily: fonts.bold, fontSize: 13, fontVariant: ["tabular-nums"] },
  who: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  what: { fontFamily: fonts.semibold, fontSize: 12, color: withAlpha(colors.white, 0.7) },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
