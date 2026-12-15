import { StyleSheet, Text, View } from "react-native";
import { savedTripAsDraft } from "@/lib/platform/golfTripCreate";
import type { ImportedTripData } from "~/lib/tripPageRules.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { TripGolf } from "./TripGolf.tsx";

/**
 * An imported past trip in the app: exactly a built trip's Golf tab (owner 2026-12-14) — leaderboard, matches, scorecards
 * and stats — read only, with no Predict or Games. The trip page draws the same header a built trip has. Nothing to score, plan or book: the trip is over. Results are worked out on the server.
 */
export function ImportedTrip({ data }: { data: ImportedTripData }) {
  const { savedTrip, view } = data;
  return (
    <View style={{ flex: 1 }}>
      {view ? <TripGolf match={view.previewMatch} schedule={{ ...savedTripAsDraft(savedTrip), ...view.roundFormats }}
        structure={{ individual: !!view.competitionType.individual, team: !!view.competitionType.team }} viewerName={null} roundLive={false}
        playerStats={false} predict={{ on: false, off: [] }} games={null} spectator tripStats={view.tripStats ?? undefined} countingRounds={view.countingRounds}
        // The teams' colors picked when importing (owner 2026-12-14).
        setup={view.teamColors ? { teamColors: view.teamColors } : undefined} />
        : <Text style={styles.muted}>This past trip's results couldn't be loaded. Pull down on Golf Trips and open it again.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  muted: { padding: gutter, fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
});
