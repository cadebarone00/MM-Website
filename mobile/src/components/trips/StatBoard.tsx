import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import type { TripRound } from "@/lib/platform/tripInsights";
import { boardPlaces, type BoardRow } from "~/lib/statBoardRows.ts";
import { colors as defaultColors, fonts, gutter, maroonMastersColors, withAlpha, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { TripStatDetail, type StatDetail } from "./TripStatDetail.tsx";

/**
 * A stat's full leaderboard (owner 2027-01-02): tap Hardest hole and see every hole in order, tap Pars and see everyone
 * from most to fewest. The Records page look (POS, the player or hole, the number, "T2" ties), a red LIVE beside a number
 * that counts a card not submitted yet. Tap a hole, stretch or round to see what everyone made there / that scorecard.
 */
export function StatBoard({ title, detail, column, rows, people = false, rounds, nameOf, onClose }: {
  title: string; /** One line under the title (what the stat means). */ detail?: string;
  /** The left column's heading: PLAYER, HOLE, STRETCH or ROUND. */ column: string;
  rows: BoardRow[]; /** Rows are players: show their photo. */ people?: boolean;
  rounds: TripRound[]; nameOf: (id: string) => string; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  // A row's detail takes the sheet's place; closing it comes back to the board (two sheets never stack).
  const [open, setOpen] = useState<StatDetail | null>(null);
  if (open) return <TripStatDetail detail={open} rounds={rounds} nameOf={nameOf} onClose={() => setOpen(null)} />;
  const places = boardPlaces(rows);
  return <SlideUp onClose={onClose}>
    <ScrollView contentContainerStyle={styles.board}>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      {!!detail && <Text style={styles.detail}>{detail}</Text>}
      <View style={styles.head} accessibilityElementsHidden>
        <Text style={[styles.col, styles.pos]}>POS</Text>
        <Text style={[styles.col, styles.who, !people && styles.whoFlat]}>{column}</Text>
        <Text style={[styles.col, styles.num]}>STAT</Text>
      </View>
      {rows.length === 0 && <Text style={styles.empty}>{"—"}</Text>}
      {rows.map((row, i) => (
        <Pressable key={row.key} disabled={!row.open} accessibilityRole={row.open ? "button" : "text"}
          accessibilityLabel={[`Place ${places[i]}`, row.title, row.sub, row.value, row.live && "live"].filter(Boolean).join(", ")}
          onPress={() => row.open && setOpen(row.open)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={styles.rankChip}><Text style={[styles.rank, { color: colors.page }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{places[i]}</Text></View>
          <View style={styles.whoBox}>
            {people && <Avatar name={row.title} size={30} />}
            <View style={styles.text}>
              <Text style={styles.name} numberOfLines={1}>{row.title}</Text>
              {!!row.sub && <Text style={styles.sub} numberOfLines={1}>{row.sub}</Text>}
            </View>
          </View>
          {row.live && <Text style={styles.live}>LIVE</Text>}
          <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{row.value}</Text>
        </Pressable>
      ))}
    </ScrollView>
  </SlideUp>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  // Records leaderboard look (TripRecords.tsx RecordDetail, owner 2026-12-24).
  board: { paddingHorizontal: gutter, paddingTop: 4, paddingBottom: 48 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  detail: { marginTop: 2, fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.white, 0.7) },
  head: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 14, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.white, 0.3) },
  col: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: withAlpha(colors.white, 0.7), textAlign: "center" },
  pos: { width: 30 },
  who: { flex: 1, textAlign: "left", paddingLeft: 38 },
  whoFlat: { paddingLeft: 0 },
  num: { minWidth: 64, textAlign: "right" },
  empty: { paddingVertical: 14, fontFamily: fonts.semibold, fontSize: 15, color: withAlpha(colors.white, 0.7) },
  row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 54, paddingVertical: 10, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  pressed: { opacity: 0.7 },
  rankChip: { width: 30, height: 30, borderRadius: radius.chip, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 },
  rank: { fontFamily: fonts.bold, fontSize: 13 },
  whoBox: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  text: { flex: 1, minWidth: 0, gap: 1 },
  name: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 19, color: colors.white },
  sub: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.7) },
  live: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: colors.tripLive },
  value: { minWidth: 64, maxWidth: "40%", textAlign: "right", fontFamily: fonts.bold, fontSize: 17, color: colors.goldBright, fontVariant: ["tabular-nums"] },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
