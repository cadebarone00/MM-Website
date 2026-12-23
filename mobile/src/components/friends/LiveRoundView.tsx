import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { toParLabel, type LiveRound } from "@/lib/platform/liveRounds";
import { Avatar } from "~/components/Avatar.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { PlayerCard } from "~/components/round/Leaderboard.tsx";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * One player's live round (spec 2026-12-06 friends live rounds; approved layout): name + LIVE, course · tees · yards,
 * score to par with pace and thru, the event block for Trip / Tourney / League, the standard scorecard, then the stats
 * they track. Used by the live round sheet and the Building blocks simulator.
 */
export function LiveRoundView({ round }: { round: LiveRound }) {
  const live = round.status === "live";
  const where = [round.tee ? `${round.tee} tees` : null, round.totalYards ? `${round.totalYards.toLocaleString()} yds` : null].filter(Boolean).join(" · ");
  const extra = round.event?.extra;
  const stats = [
    round.stats.fairways ? `Fairways ${round.stats.fairways}` : null,
    round.stats.greens ? `Greens ${round.stats.greens}` : null,
    round.stats.putts !== null ? `Putts ${round.stats.putts}` : null,
  ].filter(Boolean) as string[];
  const card = scorecardArrays(round.holes);

  return (
    <>
      <View style={styles.who}>
        <Avatar name={round.player.name} photoUrl={round.player.photoUrl} size={48} />
        <Text style={styles.name} numberOfLines={1}>{round.player.name}</Text>
        <Text style={[styles.status, live && styles.live]}>{live ? "● LIVE" : "FINAL"}</Text>
      </View>
      <Text style={styles.course}>{courseDisplayName(round.course)}</Text>
      {where ? <Text style={styles.muted}>{where}</Text> : null}

      <GoldBox style={styles.scoreBox}>
        <Text style={styles.toPar}>{toParLabel(round.toPar)}</Text>
        <View>
          <Text style={styles.scoreLine}>{round.thru === 0 ? "Teeing off" : live ? `Thru ${round.thru}` : `${round.holes.reduce((sum, h) => sum + (h.strokes ?? 0), 0)} strokes`}</Text>
          {live && round.pace !== null && <Text style={styles.muted}>{`${round.pace} pace`}</Text>}
          {live && round.currentHole && <Text style={styles.muted}>{`Now on ${round.currentHole.hole}${round.currentHole.yards ? ` · ${round.currentHole.yards}y` : ""}`}</Text>}
        </View>
      </GoldBox>

      {round.event && (
        <GoldBox style={styles.eventBox}>
          <Text style={styles.eventName}>{round.event.name}</Text>
          {extra?.kind === "trip" && (extra.match || extra.team) ? <Text style={styles.muted}>{[extra.team, extra.match].filter(Boolean).join(" · ")}</Text> : null}
          {(extra?.kind === "tourney" || extra?.kind === "league") && extra.place ? <Text style={styles.muted}>{`${extra.place} on the leaderboard`}</Text> : null}
        </GoldBox>
      )}

      <Text style={styles.heading}>Scorecard</Text>
      {/* The standard read-only scorecard (owner 2026-12-07): Out / In nines, Par, Yards, Score with circles and squares. */}
      <PlayerCard strokes={card.strokes} par={card.par} yards={card.yards} range={card.range} pnl={null} doubled={[]} />

      {stats.length > 0 && (
        <>
          <Text style={styles.heading}>Stats</Text>
          <Text style={styles.statsLine}>{stats.join("   ·   ")}</Text>
        </>
      )}
    </>
  );
}

/** The round's holes as the standard card reads them: arrays by hole index (hole 1 = 0) and the nines to show. */
export function scorecardArrays(holes: LiveRound["holes"]): { strokes: (number | null)[]; par: number[]; yards: (number | null)[] | null; range: [number, number] } {
  const strokes: (number | null)[] = Array(18).fill(null), par: number[] = Array(18).fill(4), yards: (number | null)[] = Array(18).fill(null);
  for (const h of holes) { strokes[h.hole - 1] = h.strokes; par[h.hole - 1] = h.par; yards[h.hole - 1] = h.yards; }
  const numbers = holes.map((h) => h.hole);
  const range: [number, number] = numbers.every((n) => n <= 9) ? [0, 9] : numbers.every((n) => n >= 10) ? [9, 18] : [0, 18];
  return { strokes, par, yards: holes.some((h) => h.yards !== null) ? yards : null, range };
}

const styles = StyleSheet.create({
  who: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.searchInk },
  status: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.searchMuted },
  live: { color: colors.goldBright },
  course: { marginTop: 12, fontFamily: fonts.bold, fontSize: 18, color: colors.searchInk },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  scoreBox: { marginTop: 14, padding: 16, flexDirection: "row", alignItems: "center", gap: 18 },
  toPar: { fontFamily: fonts.bold, fontSize: 40, color: colors.searchInk },
  scoreLine: { fontFamily: fonts.semibold, fontSize: 16, color: colors.searchInk },
  eventBox: { marginTop: 10, padding: 14, gap: 2 },
  eventName: { fontFamily: fonts.bold, fontSize: 16, color: colors.avatarGold },
  heading: { marginTop: 20, marginBottom: 6, fontFamily: fonts.bold, fontSize: 16, color: colors.searchInk },
  statsLine: { fontFamily: fonts.semibold, fontSize: 14, color: colors.searchInk },
});
