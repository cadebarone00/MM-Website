import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import type { PnlRow } from "@/lib/platform/predictLeaderboard";
import { ScrollView } from "~/components/ScrollView.tsx";
import { PredictPodium } from "./PredictPodium.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { GlassTile } from "~/components/PredictGlow.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

const UP = defaultColors.gainOnDark, DOWN = defaultColors.lossOnDark;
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
export function PredictLeaderboardSheet({ tripId, onClose, onPick }: { tripId: string; onClose: () => void; onPick?: (id: string, name: string, row: PnlRow) => void }) {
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
    <SlideUp glass light glow onClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <Text style={styles.title} accessibilityRole="header">Leaderboard</Text>
        {rows === null ? <Text style={styles.empty}>Loading…</Text> : rows === "error" ? <Text style={styles.empty}>Couldn't load. Try again.</Text> : (
          <ScrollView contentContainerStyle={styles.list}>
            <PredictPodium rows={rows} onPick={onPick} />
            {/* One table that fits the screen, no sliding (owner 2026-12-08); each row is one button, so a tap lights up the
                whole row and opens that person's slips. */}
            {/* The table sits on a frosted tile in the green glow (owner 2026-12-21). */}
            {rows.length > 3 && <GlassTile style={styles.table}>
            <View style={[styles.row, styles.head]} accessibilityElementsHidden>
              <Text style={[styles.col, styles.pos]}>POS</Text><Text style={[styles.col, styles.nameCol]}>PLAYER</Text>
              {COLS.map(([, label]) => <Text key={label} style={[styles.col, styles.num]}>{label}</Text>)}
            </View>
            {/* The top 3 are on the podium above (owner 2026-12-17), so the table starts at 4th. */}
            {rows.slice(3).map((r) => (
              <Pressable key={r.name} accessibilityRole="button" disabled={!r.id || !onPick} onPress={() => { if (r.id) onPick?.(r.id, r.name, r); }}
                accessibilityLabel={`${r.place}. ${r.name}${r.me ? ", you" : ""}: ${r.bets} bets, PnL ${signed(r.pnl)}, ${r.open} open, ${r.closed} closed, biggest win ${signed(r.bestWin)}, biggest loss ${signed(r.worstLoss)}. Open slips`}
                style={({ pressed }) => [styles.row, styles.line, r.me && styles.rowMe, pressed && styles.rowPressed]}>
                <Text style={[styles.place, styles.pos]}>{r.place}</Text>
                <Text style={[styles.name, styles.nameCol]} numberOfLines={2}>{r.name}</Text>
                {COLS.map(([key]) => {
                  const v = r[key], money = key === "bestWin" || key === "worstLoss" || key === "pnl";
                  return <Text key={key} numberOfLines={1} adjustsFontSizeToFit style={[styles.value, styles.num, money && { color: v > 0 ? UP : v < 0 ? DOWN : colors.cream }, key === "pnl" && styles.pnlValue]}>
                    {money ? (v === 0 && key !== "pnl" ? "—" : signed(v)) : v}
                  </Text>;
                })}
              </Pressable>
            ))}
            </GlassTile>}
          </ScrollView>
        )}
      </SafeAreaView>
    </SlideUp>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1 }, // SlideUp draws the background (Liquid Glass on iOS 26)
  title: { paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 12, fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  list: { paddingBottom: 40 },
  table: { marginHorizontal: 8, marginTop: 8 },
  // Edge to edge, so a row's highlight runs right across (owner 2026-12-08); every column fits, no sliding.
  row: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10 }, // inside the tile: about the same width as before
  head: { height: 28, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.white, 0.3) },
  line: { minHeight: 50, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.white, 0.12) },
  rowMe: { backgroundColor: withAlpha(colors.avatarGold, 0.16) },
  rowPressed: { backgroundColor: withAlpha(colors.white, 0.12) },
  col: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: withAlpha(colors.white, 0.7) },
  pos: { width: 20, textAlign: "center" },
  nameCol: { flex: 1, minWidth: 0 },
  num: { width: 36, textAlign: "center" },
  place: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  name: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 16, color: colors.white },
  value: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white, fontVariant: ["tabular-nums"] },
  pnlValue: { fontFamily: fonts.bold },
  empty: { marginTop: 30, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: withAlpha(colors.white, 0.7) },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
