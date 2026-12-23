import { useEffect, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SIDE_GAMES, sideHoles, sideStandings, sideTally, sideWinners, type SideDistance, type SideKind } from "@/lib/platform/tripSideGames";
import { showActionSheet } from "~/lib/actionSheet.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Longest Drive / Closest to the Pin (owner 2026-12-16, project_specs.md "Trip Games tab").
 *  - SideDistanceBox: on my scorecard, under a chosen hole: the question and a number box; saved when I leave the box.
 *  - TripSideGames: Golf → Games: each chosen hole by round with the winner, their distance and the runner-up, then
 *    holes won per player. The organizer taps an entry to clear a wrong number.
 */
export function SideDistanceBox({ kind, value, locked, onSave }: { kind: SideKind; value: number | null; locked: boolean; onSave: (distance: number | null) => Promise<boolean> }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const game = SIDE_GAMES[kind];
  const [text, setText] = useState(value == null ? "" : String(value));
  useEffect(() => { setText(value == null ? "" : String(value)); }, [value]);
  const commit = () => {
    const n = text.trim() ? Number(text.replace(",", ".")) : null;
    if (n === value || (n !== null && !(n > 0 && n < 1000))) { setText(value == null ? "" : String(value)); return; }
    void onSave(n).then((ok) => { if (!ok) setText(value == null ? "" : String(value)); });
  };
  return <View style={styles.box}>
    <Text style={styles.boxTitle}>{game.title}</Text>
    <View style={styles.boxRow}>
      <Text style={styles.boxPrompt}>{game.prompt}</Text>
      <TextInput value={text} onChangeText={(t) => setText(t.replace(/[^0-9.,]/g, ""))} onEndEditing={commit} editable={!locked} keyboardType="decimal-pad" maxLength={5}
        placeholder="—" placeholderTextColor={colors.sheetMuted ?? colors.sheetInk} accessibilityLabel={`${game.title}: ${game.prompt}`} style={styles.input} selectTextOnFocus />
      <Text style={styles.unit}>{game.unit}</Text>
    </View>
  </View>;
}

type Round = { number: number; course?: string; par: (number | null)[] };

export function TripSideGames({ kinds, distances, rounds, view, liveRound, manager, onClear, onRound }: {
  kinds: SideKind[]; distances: SideDistance[]; rounds: Round[]; view: "Active" | "Settled"; liveRound: number | null; manager: boolean;
  onClear: (d: SideDistance) => void;
  /** Off for a round = its par holes aren't listed (any distances already in still show). */ onRound?: (round: number, kind: SideKind) => boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const shownRounds = rounds.filter((r) => view === "Active" ? r.number === liveRound : r.number !== liveRound && distances.some((d) => d.round === r.number))
    .sort((a, b) => view === "Active" ? 0 : b.number - a.number);
  return <>{kinds.map((kind) => {
    const game = SIDE_GAMES[kind];
    const tally = sideTally(distances, kind);
    return <View key={kind} style={styles.wrap}>
      <Text style={styles.heading} accessibilityRole="header">{game.title}</Text>
      {!shownRounds.length && <Text style={styles.empty}>{view === "Active" ? "No round in play" : "No results yet"}</Text>}
      {shownRounds.map((round) => {
        const holes = [...new Set([...(onRound && !onRound(round.number, kind) ? [] : sideHoles(kind, round.par)), ...distances.filter((d) => d.round === round.number && d.kind === kind).map((d) => d.hole)])].sort((a, b) => a - b);
        if (!holes.length) return null;
        return <View key={round.number} style={styles.card}>
          <Text style={styles.cardTitle} numberOfLines={1}>Round {round.number}{round.course ? ` · ${round.course}` : ""}</Text>
          {holes.map((hole, i) => {
            const list = sideStandings(distances, round.number, hole, kind);
            const winners = sideWinners(distances, round.number, hole, kind);
            const next = list.find((d) => !winners.includes(d));
            const clear = manager && list.length ? () => showActionSheet({ title: `Hole ${hole}`, choices: list.map((d) => ({ label: `Clear ${d.name} · ${d.distance} ${game.unit}`, destructive: true, onPress: () => onClear(d) })) }) : undefined;
            return <Pressable key={hole} disabled={!clear} onPress={clear} accessibilityRole={clear ? "button" : undefined} style={[styles.row, i > 0 && styles.rowLine]}>
              <Text style={styles.hole}>{hole}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.winner, !winners.length && styles.none]} numberOfLines={1}>{winners.length ? winners.map((w) => w.name).join(" & ") : "—"}</Text>
                {next && <Text style={styles.runnerUp} numberOfLines={1}>{next.name} · {next.distance} {game.unit}</Text>}
              </View>
              {winners.length > 0 && <Text style={styles.distance}>{winners[0].distance} {game.unit}</Text>}
            </Pressable>;
          })}
        </View>;
      })}
      {tally.length > 0 && <View style={styles.tally}>
        {tally.map((t) => <View key={t.profileId} style={styles.tallyRow}>
          <Text style={styles.tallyName} numberOfLines={1}>{t.name}</Text>
          <Text style={styles.tallyWins}>{t.wins}</Text>
        </View>)}
      </View>}
    </View>;
  })}</>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  box: { gap: 6 },
  boxTitle: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: colors.sheetInk, textTransform: "uppercase" },
  boxRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  boxPrompt: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.sheetInk },
  input: { minWidth: 64, minHeight: 38, paddingHorizontal: 8, borderWidth: 1, borderColor: withAlpha(colors.black, 0.2), borderRadius: radius.chip, textAlign: "center", fontFamily: fonts.bold, fontSize: 17, color: colors.sheetInk },
  unit: { fontFamily: fonts.semibold, fontSize: 14, color: colors.sheetInk },
  wrap: { gap: 10 },
  heading: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  empty: { marginHorizontal: gutter, fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  card: { marginHorizontal: gutter, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream, paddingVertical: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingVertical: 6 },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.white, 0.12) },
  hole: { width: 28, height: 28, borderRadius: 6, overflow: "hidden", textAlign: "center", lineHeight: 28, fontFamily: fonts.bold, fontSize: 13, color: colors.page, backgroundColor: colors.goldBright },
  winner: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  none: { color: colors.boardInk, opacity: 0.6 },
  runnerUp: { fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk, opacity: 0.8 },
  distance: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  tally: { marginHorizontal: gutter, gap: 6 },
  tallyRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  tallyName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  tallyWins: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
