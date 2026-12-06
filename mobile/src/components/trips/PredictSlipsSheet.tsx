import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SELL_HOLD_MS } from "@/lib/platform/predictBook";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/** `paid` = coins bet (the slip's volume), `bought` / `now` = the price of one contract then and now (0–1), `value` = what it sells for now. */
export interface Slip { id: string; index: number; at?: number; name: string; bet: string; paid: number; bought: number; now: number; value: number }

const UP = "#7fd39a", DOWN = "#ff9a9a";
const white = (a: number) => `rgba(255,255,255,${a})`;
const coins = (n: number) => Math.round(n).toLocaleString();
const signed = (n: number) => `${Math.round(n) >= 0 ? "+" : ""}${coins(n)}`;
const cents = (p: number) => `${Math.round(p * 100)}¢`;

/**
 * Predict → Wallet → Slips (owner 2026-12-04): every bet I hold on this trip, with my total P&L top right. Each slip: the
 * pick and its bet, its volume (coins bet), the contract price I bought at → the price now, and the P&L (owner 2026-12-04).
 */
export function PredictSlipsSheet({ slips, onSell, busy, onClose }: { slips: Slip[]; onSell: (index: number) => void; busy: boolean; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const pnl = slips.reduce((a, s) => a + s.value - s.paid, 0);
  // The 10-minute hold (owner 2026-12-04): a slip's Sell counts down until it can be sold.
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return (
    <SlideUp onClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.top}>
          <Text style={styles.title}>Slips</Text>
          <View style={styles.pnl} accessibilityLabel={`Profit and loss ${signed(pnl)} coins`}>
            <Text style={styles.pnlLabel}>P&L</Text>
            <Text style={[styles.pnlValue, { color: pnl >= 0 ? UP : DOWN }]}>{signed(pnl)}</Text>
          </View>
          <SheetClose onPress={onClose} />
        </View>
        {slips.length === 0 ? <Text style={styles.empty}>No bets yet.</Text> : (
          <ScrollView contentContainerStyle={styles.list}>
            <View style={styles.headRow}>
              <Text style={[styles.head, { flex: 1, textAlign: "left" }]}>Bet</Text>
              <Text style={[styles.head, styles.col]}>Volume</Text>
              <Text style={[styles.head, styles.col]}>Bought</Text>
              <Text style={[styles.head, styles.col]}>Now</Text>
              <Text style={[styles.head, styles.col]}>P&L</Text>
              <View style={{ width: 48 }} />
            </View>
            {slips.map((s) => {
              const diff = s.value - s.paid;
              return (
                <View key={s.id} style={styles.row} accessibilityLabel={`${s.name}, ${s.bet}: ${coins(s.paid)} coins, bought at ${cents(s.bought)}, now ${cents(s.now)}, ${signed(diff)}`}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.name} numberOfLines={1}>{s.name}</Text>
                    <Text style={styles.bet} numberOfLines={1}>{s.bet}</Text>
                  </View>
                  <Text style={[styles.cell, styles.col]}>{coins(s.paid)}</Text>
                  <Text style={[styles.cell, styles.col]}>{cents(s.bought)}</Text>
                  <Text style={[styles.cell, styles.col, { color: s.now >= s.bought ? UP : DOWN }]}>{cents(s.now)}</Text>
                  <Text style={[styles.cell, styles.col, { color: diff >= 0 ? UP : DOWN }]}>{signed(diff)}</Text>
                  {/* Sell (owner 2026-12-04: moved here from the bet page): cash this slip out at today's price. */}
                  {(() => {
                    const wait = s.at !== undefined ? s.at + SELL_HOLD_MS - now : 0, locked = wait > 0;
                    const clock = `${Math.floor(wait / 60_000)}:${String(Math.floor((wait % 60_000) / 1000)).padStart(2, "0")}`;
                    return <Pressable accessibilityRole="button" accessibilityLabel={locked ? `Can sell in ${clock}` : `Sell ${s.name} for ${coins(s.value)} coins`} disabled={busy || locked}
                      onPress={() => onSell(s.index)} style={[styles.sell, (busy || locked) && { opacity: 0.45 }]}>
                      <Text style={styles.sellText}>{locked ? clock : "Sell"}</Text>
                    </Pressable>;
                  })()}
                </View>
              );
            })}
          </ScrollView>
        )}
      </SafeAreaView>
    </SlideUp>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 10 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  pnl: { alignItems: "flex-end" },
  pnlLabel: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: white(0.5) },
  pnlValue: { fontFamily: fonts.bold, fontSize: 20, fontVariant: ["tabular-nums"] },
  empty: { marginTop: 40, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: white(0.55) },
  list: { paddingHorizontal: gutter, paddingBottom: 40 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: white(0.15) },
  head: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: white(0.45), textAlign: "right" },
  col: { width: 46, textAlign: "right" },
  sell: { width: 48, height: 32, borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,154,154,0.45)", backgroundColor: "rgba(255,154,154,0.1)", alignItems: "center", justifyContent: "center" },
  sellText: { fontFamily: fonts.capsBold, fontSize: 12, color: "#ffd0d0" },
  row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: white(0.08) },
  name: { fontFamily: fonts.capsBold, fontSize: 13, color: colors.cream },
  bet: { fontFamily: fonts.regular, fontSize: 12, color: white(0.55) },
  cell: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
