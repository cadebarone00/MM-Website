import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { savedTripAsDraft } from "@/lib/platform/golfTripCreate";
import type { ImportedTripData } from "~/lib/tripPageRules.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { TripGolf } from "./TripGolf.tsx";
import { TripPlayerLive, type RoundFormats } from "./TripPlayerCard.tsx";

/** One ball a side: no individual scores, so no Indi Comp that round. */
const SHARED_BALL = new Set(["Scramble", "Shamble", "Alternate Shot", "Chapman"]);

/**
 * An imported past trip in the app: exactly a built trip's Golf tab (owner 2026-12-14) — leaderboard, matches, scorecards
 * and stats — read only, with no Predict or Games. The trip page draws the same header a built trip has. Nothing to score, plan or book: the trip is over. Results are worked out on the server.
 */
export function ImportedTrip({ data }: { data: ImportedTripData }) {
  const { savedTrip, view } = data;
  const schedule = useMemo(() => view ? { ...savedTripAsDraft(savedTrip), ...view.roundFormats } as Record<string, string> : null, [savedTrip, view]);
  // A player's sheet (owner 2026-12-17): the shown round's course, Indi Comp and Team Comp, like a built trip. No live
  // round or reactions on a past trip, so no account ids.
  const playerLive = useMemo(() => view && schedule ? {
    tripId: savedTrip.trip.id, profileIdOf: () => null,
    courseOf: (round: number) => schedule[`round${round}Course`] || null,
    formatsOf: (round: number): RoundFormats | null => {
      const format = schedule[`round${round}Format`];
      if (!format) return null;
      return { indi: view.competitionType.individual && !SHARED_BALL.has(format) ? view.competitionType.individual : null, team: view.competitionType.team ? format : null, out: false };
    },
  } : null, [savedTrip, view, schedule]);
  return (
    <View style={{ flex: 1 }}><TripPlayerLive.Provider value={playerLive}>
      {view ? <TripGolf match={view.previewMatch} schedule={schedule ?? {}}
        structure={{ individual: !!view.competitionType.individual, team: !!view.competitionType.team }} viewerName={null} roundLive={false}
        // Stats under each match (owner 2026-12-17): on when the import kept any stats; per round as recorded.
        playerStats={!!view.tripStats} predict={{ on: false, off: [] }} games={null} spectator tripStats={view.tripStats ?? undefined} countingRounds={view.countingRounds}
        // The teams' colors picked when importing (owner 2026-12-14).
        setup={{ ...(view.teamColors ? { teamColors: view.teamColors } : {}), ...(view.teamNames ? { teamNames: view.teamNames } : {}), ...(view.roundStats ? { roundStats: view.roundStats } : {}) }} />
        : <Text style={styles.muted}>This past trip's results couldn't be loaded. Pull down on Golf Trips and open it again.</Text>}
    </TripPlayerLive.Provider></View>
  );
}

const styles = StyleSheet.create({
  muted: { padding: gutter, fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
});
