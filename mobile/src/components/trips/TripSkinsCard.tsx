import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { initialsOf, skinsTotals, type SkinsCard } from "@/lib/platform/tripSkins";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Golf → Games → Skins (owner 2026-12-16, project_specs.md "Trip Games tab"): an 18-hole card per round. A hole someone
 * in the whole trip won outright is filled gold with their initials. Active = the round being played (one card);
 * Settled = every finished round, swiped left / right with page dots. Trip totals under the cards.
 */
export function TripSkins({ cards, view, liveRound, courseOf }: { cards: SkinsCard[]; view: "Active" | "Settled"; liveRound: number | null; courseOf: (round: number) => string | undefined }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const shown = view === "Active"
    ? cards.filter((c) => c.round === liveRound)
    : cards.filter((c) => c.scored && c.round !== liveRound).sort((a, b) => b.round - a.round);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const totals = skinsTotals(cards);
  if (!cards.length) return null;
  return <View style={styles.wrap}>
    <Text style={styles.heading} accessibilityRole="header">Skins</Text>
    {!shown.length ? <Text style={styles.empty}>{view === "Active" ? "No round in play" : "No finished rounds"}</Text> : <>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEnabled={shown.length > 1}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
          {shown.map((card) => <View key={card.round} style={{ width }}><Card card={card} course={courseOf(card.round)} /></View>)}
        </ScrollView>}
      </View>
      {shown.length > 1 && <View style={styles.dots} accessibilityLabel={`Round ${page + 1} of ${shown.length}`}>
        {shown.map((c, i) => <View key={c.round} style={[styles.dot, i === page && styles.dotOn]} />)}
      </View>}
    </>}
    {totals.length > 0 && <View style={styles.totals}>
      {totals.map((t) => <View key={t.name} style={styles.totalRow}>
        <View style={styles.badge}><Text style={styles.badgeText}>{initialsOf(t.name)}</Text></View>
        <Text style={styles.totalName} numberOfLines={1}>{t.name}</Text>
        <Text style={styles.totalCount}>{t.skins}</Text>
      </View>)}
    </View>}
  </View>;
}

function Card({ card, course }: { card: SkinsCard; course?: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const nine = (start: number) => <View style={styles.nine}>
    {card.winners.slice(start, start + 9).map((winner, i) => {
      const hole = start + i;
      return <View key={hole} style={[styles.hole, winner && styles.holeWon]} accessibilityLabel={`Hole ${hole + 1}${winner ? `, skin ${winner}` : ""}`}>
        <Text style={[styles.holeNumber, winner && styles.holeTextWon]}>{hole + 1}</Text>
        <Text style={[styles.holeMark, winner && styles.holeTextWon]}>{winner ? initialsOf(winner) : card.par[hole] ?? "–"}</Text>
      </View>;
    })}
  </View>;
  return <View style={styles.card}>
    <Text style={styles.cardTitle} numberOfLines={1}>Round {card.round}{course ? ` · ${course}` : ""}</Text>
    {nine(0)}
    {nine(9)}
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  wrap: { gap: 10 },
  heading: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  empty: { marginHorizontal: gutter, fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  card: { marginHorizontal: gutter, padding: 12, gap: 6, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream, marginBottom: 2 },
  nine: { flexDirection: "row", gap: 3 },
  hole: { flex: 1, aspectRatio: 0.8, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.white, 0.06) },
  holeWon: { backgroundColor: colors.goldBright },
  holeNumber: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk, opacity: 0.8 },
  holeMark: { fontFamily: fonts.bold, fontSize: 12, color: colors.cream },
  holeTextWon: { color: colors.page, opacity: 1 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: withAlpha(colors.cream, 0.25) },
  dotOn: { backgroundColor: colors.goldBright },
  totals: { marginHorizontal: gutter, gap: 6 },
  totalRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: { width: 28, height: 28, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.goldBright },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.page },
  totalName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  totalCount: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
