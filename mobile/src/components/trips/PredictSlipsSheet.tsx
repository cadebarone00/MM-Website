import { useEffect, useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SELL_HOLD_MS } from "@/lib/platform/predictBook";
import type { PnlRow } from "@/lib/platform/predictLeaderboard";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import Svg, { Path } from "react-native-svg";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, paper, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/** One pick on a receipt: the pick, its bet and the price it was bought at (0–1). */
export interface SlipLine { name: string; bet: string; price: number }
/**
 * A bet slip: one line for a single bet, one per leg for a parlay. `paid` = coins bet, `payout` = what it pays if it all
 * comes true, `value` = what it sells for now. `canSell` false = it can't be priced right now (a leg's bet isn't showing).
 */
/** `settled`: paid out (`pays` coins at `at`); shown as Won / Lost with no Sell. */
export interface Slip { id: string; index: number; at?: number; lines: SlipLine[]; paid: number; payout: number; value: number; canSell: boolean; settled?: { pays: number; at: number; sold?: true }; /** A match pick whose match is decided but whose round the organizer has not finished yet (owner 2026-12-31): it pays on Finish Round. */ awaiting?: boolean }

const UP = paper.up, DOWN = paper.down, INK = paper.ink, PAPER = paper.fill;
/** The receipt's torn bottom: 24 teeth pointing down, on a 240 x 6 box stretched to the receipt's width. */
const TEAR = `M0 0 ${Array.from({ length: 24 }, (_, i) => `L${i * 10 + 5} 6 L${i * 10 + 10} 0`).join(" ")} Z`;
const ink = (a: number) => `rgba(42,29,23,${a})`;
const white = (a: number) => `rgba(255,255,255,${a})`;
const coins = (n: number) => Math.round(n).toLocaleString();
const signed = (n: number) => `${Math.round(n) >= 0 ? "+" : ""}${coins(n)}`;
const when = (at?: number) => at ? new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

/**
 * Predict → Slips (owner 2026-12-07: receipt cards): every open bet as a receipt — when it was placed, each pick with the
 * odds it was bought at (a parlay lists every leg, like a grocery receipt), the wager, the payout if it all comes true,
 * what it's worth now, and Sell (after the 10-minute hold). My total P&L top right.
 */
/** `title` / `readOnly` (owner 2026-12-08): someone else's slips from the leaderboard — their name, no Sell. */
/** `onBack` (owner 2026-12-17): a back arrow before the title, e.g. back to the leaderboard. */
export function PredictSlipsSheet({ slips, onSell, busy, onClose, format, title = "Slips", readOnly = false, onBack, stats }: { stats?: PnlRow; slips: Slip[]; onSell: (index: number) => void; busy: boolean; onClose: () => void; format: (p: number) => string; title?: string; readOnly?: boolean; onBack?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const pnl = slips.reduce((a, s) => a + s.value - s.paid, 0); // open: worth now; paid out: what it paid
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState<"open" | "closed">("open");
  const openSlips = slips.filter((x) => !x.settled).sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  const closedSlips = slips.filter((x) => x.settled).sort((a, b) => (b.settled?.at ?? 0) - (a.settled?.at ?? 0));
  const shownSlips = tab === "open" ? openSlips : closedSlips;
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return (
    <SlideUp glass light glow onClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.top}>
          {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Back to the leaderboard" hitSlop={12} onPress={onBack} style={styles.back}>
            <SymbolView name="chevron.left" size={26} weight="semibold" tintColor={colors.cream} />
          </Pressable>}
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <View style={styles.pnl} accessibilityLabel={`Profit and loss ${signed(pnl)} coins`}>
            <Text style={styles.pnlLabel}>PnL</Text>
            <Text style={[styles.pnlValue, { color: pnl > 0 ? colors.gainOnDark : pnl < 0 ? colors.lossOnDark : colors.cream }]}>{signed(pnl)}</Text>
          </View>
        </View>
        {/* Their numbers from the leaderboard (owner 2026-12-17): Bets, Open, Closed, biggest Win, biggest Loss (PnL stays top right). */}
        {stats && <View style={styles.stats} accessibilityLabel={`${stats.bets} bets, ${stats.open} open, ${stats.closed} closed, biggest win ${signed(stats.bestWin)}, biggest loss ${signed(stats.worstLoss)}`}>
          {([["Bets", String(stats.bets), null], ["Open", String(stats.open), null], ["Closed", String(stats.closed), null],
            ["Win", stats.bestWin ? signed(stats.bestWin) : "—", stats.bestWin], ["Loss", stats.worstLoss ? signed(stats.worstLoss) : "—", stats.worstLoss]] as const).map(([label, value, money]) => (
            <View key={label} style={styles.stat}>
              <Text style={styles.pnlLabel}>{label}</Text>
              <Text style={[styles.statValue, money !== null && money !== 0 && { color: money > 0 ? colors.gainOnDark : colors.lossOnDark }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
            </View>))}
        </View>}
        {/* Open | Closed (owner 2026-12-08): the chosen one white, the other grey. */}
        <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Open or closed bets">
          {(["open", "closed"] as const).map((t) => <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} hitSlop={8} style={styles.tab}>
            <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t === "open" ? `Open ${openSlips.length}` : `Closed ${closedSlips.length}`}</Text>
          </Pressable>)}
        </View>
        {shownSlips.length === 0 ? <Text style={styles.empty}>{tab === "open" ? "No open bets." : "No closed bets yet."}</Text> : (
          <ScrollView contentContainerStyle={styles.list}>
            {shownSlips.map((s) => {
              // A closed bet (sold, won, lost or a push) reads in a lighter grey (owner 2026-12-08).
              const fade = s.settled ? styles.faded : null;
              const diff = s.value - s.paid, parlay = s.lines.length > 1;
              const wait = s.at !== undefined ? s.at + SELL_HOLD_MS - now : 0, locked = wait > 0;
              const clock = `${Math.floor(wait / 60_000)}:${String(Math.floor((wait % 60_000) / 1000)).padStart(2, "0")}`;
              const odds = s.lines.reduce((a, l) => a * l.price, 1);
              return (
                <View key={s.id} style={styles.receipt} accessibilityLabel={`${parlay ? `Parlay, ${s.lines.length} legs` : "Bet"}: ${s.lines.map((l) => l.name).join(", ")}. Wager ${coins(s.paid)}, payout ${coins(s.payout)}, worth ${coins(s.value)}`}>
                  {/* The paper, drawn under everything (owner 2026-12-21): the torn bottom is real zigzag paper, see-through
                      between the teeth, so it looks right over the green glow (it used to paint "holes" in the sheet color). */}
                  <View style={styles.paper} pointerEvents="none" />
                  <Svg style={styles.tear} viewBox="0 0 240 6" preserveAspectRatio="none" pointerEvents="none"><Path d={TEAR} fill={PAPER} /></Svg>
                  <View style={styles.receiptHead}>
                    <Text style={[styles.kind, fade]}>{parlay ? `${s.lines.length}-Leg Parlay` : "Bet"}</Text>
                    <Text style={[styles.time, fade]}>{when(s.at)}</Text>
                  </View>
                  <View style={styles.dash} />
                  {s.lines.map((l, i) => <View key={i} style={styles.line}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.lineName, fade]} numberOfLines={1}>{l.name}</Text>
                      <Text style={[styles.lineBet, fade]} numberOfLines={1}>{l.bet}</Text>
                    </View>
                    <Text style={[styles.linePrice, fade]}>{format(l.price)}</Text>
                  </View>)}
                  <View style={styles.dash} />
                  {parlay && <Row label="Odds" value={format(odds)} styles={styles} faded={!!s.settled} />}
                  <Row label="Wager" value={coins(s.paid)} styles={styles} faded={!!s.settled} />
                  <Row label="Payout" value={coins(s.payout)} styles={styles} bold faded={!!s.settled} />
                  {s.settled ? (() => {
                    // A push (a tie) gives the stake back; a win pays more than the stake.
                    // Sold early (owner 2026-12-08): what it sold for, green if more than it cost, red if less.
                    if (s.settled.sold) {
                      const tone = s.settled.pays >= s.paid ? UP : DOWN;
                      return <View style={[styles.stamp, { borderColor: tone }]}><Text style={[styles.stampText, { color: tone }]}>Sold {coins(s.settled.pays)}</Text></View>;
                    }
                    const push = Math.abs(s.settled.pays - s.paid) < 0.5, won = !push && s.settled.pays > 0, tone = push ? ink(0.6) : won ? UP : DOWN;
                    return <View style={[styles.stamp, { borderColor: tone }]}>
                      <Text style={[styles.stampText, { color: tone }]}>{push ? "Push" : won ? `Won ${coins(s.settled.pays)}` : "Lost"}</Text>
                    </View>;
                  })() : <>
                  <Row label="Worth now" value={`${coins(s.value)}  (${signed(diff)})`} styles={styles} color={diff >= 0 ? UP : DOWN} />
                  {s.awaiting ? <Text style={styles.awaiting}>Pays when the organizer finishes the round</Text> : null}
                  {!readOnly && !s.awaiting && <Pressable accessibilityRole="button" accessibilityLabel={locked ? `Can sell in ${clock}` : `Sell for ${coins(s.value)} coins`} disabled={busy || locked || !s.canSell}
                    onPress={() => onSell(s.index)} style={[styles.sell, (busy || locked || !s.canSell) && { opacity: 0.45 }]}>
                    <Text style={styles.sellText}>{locked ? `Sell in ${clock}` : `Sell ${coins(s.value)}`}</Text>
                  </Pressable>}</>}
                </View>
              );
            })}
          </ScrollView>
        )}
      </SafeAreaView>
    </SlideUp>
  );
}

function Row({ label, value, styles, bold = false, color, faded = false }: { label: string; value: string; styles: typeof defaultStyles; bold?: boolean; color?: string; faded?: boolean }) {
  return <View style={styles.row}>
    <Text style={[styles.rowLabel, faded && styles.faded]}>{label}</Text>
    <Text style={[styles.rowValue, bold && { fontFamily: fonts.bold }, color ? { color } : null, faded && styles.faded]}>{value}</Text>
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1 }, // SlideUp draws the background (Liquid Glass on iOS 26)
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 10 },
  back: { marginLeft: -6, marginRight: 2 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  pnl: { alignItems: "flex-end" },
  pnlLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: white(0.7) },
  pnlValue: { fontFamily: fonts.bold, fontSize: 20, fontVariant: ["tabular-nums"] },
  tabs: { flexDirection: "row", gap: 22, paddingHorizontal: gutter, paddingBottom: 12 },
  stats: { flexDirection: "row", paddingHorizontal: gutter, paddingBottom: 14, gap: 6 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, fontVariant: ["tabular-nums"] },
  tab: { paddingVertical: 2 },
  tabText: { fontFamily: fonts.bold, fontSize: 16, color: white(0.4) },
  tabTextOn: { color: colors.white },
  faded: { color: ink(0.42) },
  empty: { marginTop: 40, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: white(0.7) },
  list: { paddingHorizontal: gutter, paddingBottom: 40, gap: 22 },
  receipt: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4, overflow: "hidden" },
  receiptHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kind: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: INK },
  time: { fontFamily: fonts.regular, fontSize: 13, color: ink(0.6) },
  dash: { height: 0, borderTopWidth: 1, borderStyle: "dashed", borderColor: ink(0.35), marginVertical: 10 },
  line: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  lineName: { fontFamily: fonts.semibold, fontSize: 15, color: INK },
  lineBet: { fontFamily: fonts.regular, fontSize: 12, color: ink(0.6) },
  linePrice: { fontFamily: fonts.bold, fontSize: 15, color: INK, fontVariant: ["tabular-nums"] },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 14, color: ink(0.7) },
  rowValue: { fontFamily: fonts.semibold, fontSize: 14, color: INK, fontVariant: ["tabular-nums"] },
  sell: { marginTop: 12, minHeight: 40, borderRadius: radius.chip, borderWidth: 1.5, borderColor: INK, alignItems: "center", justifyContent: "center" },
  sellText: { fontFamily: fonts.bold, fontSize: 14, color: INK },
  awaiting: { marginTop: 8, textAlign: "center", fontFamily: fonts.semibold, fontSize: 13, color: INK },
  stamp: { alignSelf: "center", marginTop: 12, paddingHorizontal: 16, paddingVertical: 6, borderWidth: 2, borderRadius: 6, transform: [{ rotate: "-4deg" }] },
  stampText: { fontFamily: fonts.bold, fontSize: 16, letterSpacing: 1.5 },
  paper: { position: "absolute", left: 0, right: 0, top: 0, bottom: 6, backgroundColor: PAPER },
  tear: { position: "absolute", left: 0, right: 0, bottom: 0, height: 6 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
