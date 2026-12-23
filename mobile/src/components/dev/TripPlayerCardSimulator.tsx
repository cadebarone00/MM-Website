import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { sampleTripRounds } from "@/lib/dev/sampleTripRounds";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { parLabel } from "@/lib/platform/golfTab";
import { normalizeCompetitor } from "@/lib/platform/golfTripPreviewFixture";
import { roundStats } from "@/lib/profile/roundStats";
import { TripPlayerCard } from "~/components/trips/TripPlayerCard.tsx";
import { golfTabSample } from "~/lib/golfTabSamples.ts";
import { colors, fonts } from "~/lib/theme.ts";

/** Fictional players, scores and stats; the actual trip player card is used for the preview. */
export function TripPlayerCardSimulator() {
  const [picked, setPicked] = useState<string | null>(null);
  const sample = useMemo(() => golfTabSample({ competition: "both", players: 8, state: "live", seed: 1, predict: false, stats: true, teamColors: ["maroon", "white"] }), []);
  const { match, tripStats } = sample;
  const rows = rankLeaderboard(match.leaderboard, { net: false, stableford: false });
  const card = rows.find((row) => row.golfer.name === picked);
  const teams = (["left", "right"] as const).map((side) => new Set(match.matches.flatMap((pair) => { const side_ = pair[side]; return side_ ? normalizeCompetitor(side_).golfers.map((golfer) => golfer.name) : []; })));
  const assigned = new Set([...teams[0], ...teams[1]]);
  const unassigned = rows.filter((row) => !assigned.has(row.golfer.name));
  const players = match.leaderboard.map((row) => ({ id: row.golfer.name, name: row.golfer.name, hcp: Number(row.golfer.hcp) || 6 }));
  const career = card ? roundStats(sampleTripRounds(players).filter((round) => round.profileId === card.golfer.name)) : null;
  const playerButton = (name: string) => <Pressable key={name} accessibilityRole="button" accessibilityLabel={`Open ${name} player card`} onPress={() => setPicked(name)} style={styles.player}><Text style={styles.playerText}>{name}</Text></Pressable>;
  return <View style={styles.wrap}>
    <Text style={styles.note}>Choose a player to open their scorecard and stats.</Text>
    {teams.map((names, index) => <View key={index} style={styles.team}><Text style={styles.heading}>{match.sides[index].name}</Text>{rows.filter((row) => names.has(row.golfer.name)).map((row) => playerButton(row.golfer.name))}</View>)}
    {unassigned.length > 0 && <View style={styles.team}><Text style={styles.heading}>Other players</Text>{unassigned.map((row) => playerButton(row.golfer.name))}</View>}
    {card && <TripPlayerCard key={card.golfer.name} match={match} name={card.golfer.name} net={false} stableford={false} holes={card.holes}
      snapshot={{ position: card.position, total: parLabel(card.total), roundScore: parLabel(card.today), thru: card.thru }}
      tripStats={tripStats} showStats sample sampleNumbers={{ handicap: Number(card.golfer.hcp), stats: career }} onClose={() => setPicked(null)} />}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 12 }, note: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  team: { gap: 6 }, heading: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  player: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.page },
  playerText: { fontFamily: fonts.semibold, color: colors.cream, fontSize: 15 },
});
