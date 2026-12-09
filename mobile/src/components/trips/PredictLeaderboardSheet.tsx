import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { PnlRow } from "@/lib/platform/predictLeaderboard";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

const UP = "#7fd39a", DOWN = "#ff9a9a";
const signed = (n: number) => `${n >= 0 ? "+" : ""}${Math.round(n).toLocaleString()}`;

/**
 * The Predict leaderboard (owner 2026-12-08: "who has the best PnL of the people in the trip"): everyone on the trip, best
 * PnL first (ties share a place), my row highlighted. From the server (GET predict-leaderboard).
 */
export function PredictLeaderboardSheet({ tripId, onClose }: { tripId: string; onClose: () => void }) {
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
        <View style={styles.head} accessibilityElementsHidden>
          <Text style={[styles.col, styles.pos]}>POS</Text><Text style={[styles.col, { flex: 1 }]}>PLAYER</Text><Text style={[styles.col, styles.num]}>BETS</Text><Text style={[styles.col, styles.pnl]}>PNL</Text>
        </View>
        {rows === null ? <Text style={styles.empty}>Loading…</Text> : rows === "error" ? <Text style={styles.empty}>Couldn't load. Try again.</Text> : (
          <ScrollView contentContainerStyle={styles.list}>
            {rows.map((r) => (
              <View key={r.name} style={[styles.row, r.me && styles.rowMe]} accessibilityLabel={`${r.place}. ${r.name}, ${signed(r.pnl)} coins${r.me ? ", you" : ""}`}>
                <Text style={[styles.place, styles.pos]}>{r.place}</Text>
                <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
                <Text style={[styles.value, styles.num]}>{r.open}</Text>
                <Text style={[styles.value, styles.pnl, { color: r.pnl > 0 ? UP : r.pnl < 0 ? DOWN : colors.cream }]}>{signed(r.pnl)}</Text>
              </View>
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </SlideUp>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  title: { paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 12, fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  head: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: gutter, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.3)" },
  col: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.6, color: "rgba(255,255,255,0.6)" },
  pos: { width: 30, textAlign: "center" },
  num: { width: 40, textAlign: "center" },
  pnl: { width: 72, textAlign: "right" },
  list: { paddingHorizontal: gutter, paddingBottom: 40 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,0.12)" },
  rowMe: { backgroundColor: "rgba(220,196,149,0.12)" },
  place: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  value: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  empty: { marginTop: 30, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: "rgba(255,255,255,0.6)" },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
