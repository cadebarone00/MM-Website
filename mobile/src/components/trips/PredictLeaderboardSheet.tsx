import { useEffect, useState } from "react";
import { Pressable, ScrollView as NativeScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { PnlRow } from "@/lib/platform/predictLeaderboard";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

const UP = "#7fd39a", DOWN = "#ff9a9a";
const signed = (n: number) => `${n >= 0 ? "+" : ""}${Math.round(n).toLocaleString()}`;
/** The number columns (owner 2026-12-08): Bets (made), Open, Closed, biggest Win, biggest Loss, PnL. */
const COLS: [keyof Pick<PnlRow, "bets" | "open" | "closed" | "bestWin" | "worstLoss" | "pnl">, string][] = [
  ["bets", "BETS"], ["pnl", "PNL"], ["open", "OPEN"], ["closed", "CLSD"], ["bestWin", "WIN"], ["worstLoss", "LOSS"]];

/**
 * The Predict leaderboard (owner 2026-12-08: "who has the best PnL of the people in the trip"): everyone on the trip, best
 * PnL first (ties share a place), my row highlighted right across. Columns: Bets, Open, Closed, biggest Win, biggest Loss,
 * PnL. From the server (GET predict-leaderboard).
 */
/** `onPick`: a tapped name (owner 2026-12-08: open that person's slips). */
export function PredictLeaderboardSheet({ tripId, onClose, onPick }: { tripId: string; onClose: () => void; onPick?: (id: string, name: string) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [rows, setRows] = useState<PnlRow[] | null | "error">(null);
  useEffect(() => {
    let live = true;
    void apiRaw<{ rows?: PnlRow[] }>(`/api/golf-trips/${tripId}/predict-leaderboard`).then((r) => {
      if (live) setRows(r.status === 200 && Array.isArray(r.body?.rows) ? r.body!.rows : "error");
    });
    return () => { live = false; };
  }, [tripId]);
  return (
    <SlideUp onClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <Text style={styles.title} accessibilityRole="header">Leaderboard</Text>
        {rows === null ? <Text style={styles.empty}>Loading…</Text> : rows === "error" ? <Text style={styles.empty}>Couldn't load. Try again.</Text> : (
          <ScrollView contentContainerStyle={styles.list}>
            {/* Name and place stay put; the numbers slide sideways when they don't fit (owner 2026-12-08: "cleaner"). */}
            <View style={styles.table}>
              <View style={styles.fixed}>
                <View style={[styles.cell, styles.head]}><Text style={[styles.col, styles.pos]}>POS</Text><Text style={[styles.col, styles.nameCol]}>PLAYER</Text></View>
                {rows.map((r) => <Pressable key={r.name} accessibilityRole="button" accessibilityLabel={`${r.name}: open slips`} disabled={!r.id || !onPick}
                  onPress={() => { if (r.id) onPick?.(r.id, r.name); }} style={({ pressed }) => [styles.cell, styles.row, r.me && styles.rowMe, pressed && styles.rowPressed]}>
                  <Text style={[styles.place, styles.pos]}>{r.place}</Text>
                  <Text style={[styles.name, styles.nameCol]} numberOfLines={2}>{r.name}</Text>
                </Pressable>)}
              </View>
              <NativeScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ minWidth: "100%" }}>
                <View style={{ flex: 1 }}>
                  <View style={[styles.cell, styles.head, styles.numbers]}>{COLS.map(([, label]) => <Text key={label} style={[styles.col, styles.num]}>{label}</Text>)}</View>
                  {rows.map((r) => <View key={r.name} style={[styles.cell, styles.row, styles.numbers, r.me && styles.rowMe]}
                    accessibilityLabel={`${r.place}. ${r.name}${r.me ? ", you" : ""}: ${r.bets} bets, ${r.open} open, ${r.closed} closed, biggest win ${signed(r.bestWin)}, biggest loss ${signed(r.worstLoss)}, PnL ${signed(r.pnl)}`}>
                    {COLS.map(([key]) => {
                      const v = r[key], money = key === "bestWin" || key === "worstLoss" || key === "pnl";
                      return <Text key={key} style={[styles.value, styles.num, money && { color: v > 0 ? UP : v < 0 ? DOWN : colors.cream }, key === "pnl" && styles.pnlValue]}>
                        {money ? (v === 0 && key !== "pnl" ? "—" : signed(v)) : v}
                      </Text>;
                    })}
                  </View>)}
                </View>
              </NativeScrollView>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </SlideUp>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  title: { paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 12, fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  list: { paddingBottom: 40 },
  // Edge to edge, so my row's highlight runs right across (owner 2026-12-08).
  table: { flexDirection: "row" },
  // Room for full names (two lines when long; owner 2026-12-08), narrower number columns.
  fixed: { width: 168 },
  cell: { height: 52, flexDirection: "row", alignItems: "center" },
  head: { height: 30, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.3)" },
  row: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,0.12)" },
  rowMe: { backgroundColor: "rgba(220,196,149,0.16)" },
  rowPressed: { backgroundColor: "rgba(255,255,255,0.08)" },
  numbers: { justifyContent: "flex-start", paddingRight: gutter },
  col: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.6, color: "rgba(255,255,255,0.6)" },
  pos: { width: 24 + gutter, paddingLeft: gutter, textAlign: "center" },
  nameCol: { flex: 1, paddingLeft: 6 },
  num: { width: 42, textAlign: "center" },
  place: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  name: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 17, color: colors.white },
  value: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white, fontVariant: ["tabular-nums"] },
  pnlValue: { fontFamily: fonts.bold },
  empty: { marginTop: 30, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: "rgba(255,255,255,0.6)" },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
