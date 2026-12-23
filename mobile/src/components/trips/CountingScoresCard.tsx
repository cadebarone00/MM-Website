import { useEffect, useRef, useState } from "react";
import { minusSign } from "~/lib/playBoxLook.ts";
import { AppState, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { CountingResult } from "@/lib/platform/countingScores";
import type { TeamWin } from "@/lib/platform/teamWin";
import { halves } from "@/lib/platform/bigBoard";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { apiRaw } from "~/lib/api.ts";
import { useTripLive } from "~/lib/tripLive.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";

/** One Counting Scores round from the server (GET counting-scores). */
/** `strokes`: show stroke totals instead of to par (an imported round with no par). */
export interface CountingRoundView { round: number; count: number; points: number; net: boolean; strokes?: boolean; result: CountingResult }

/** Every Counting Scores round of the trip, refreshed when scores change and every minute while the app is open (null trip = none). */
export function useCountingRounds(tripId: string | null): CountingRoundView[] {
  const [rounds, setRounds] = useState<CountingRoundView[]>([]);
  const loadRef = useRef<(() => Promise<void>) | null>(null);
  // Scores changed: the "round" signal (docs/architecture/scaling.md). Every minute as a backup (30 s without a signal).
  const every = checkEveryMs(useTripLive(tripId, "round", () => void loadRef.current?.()), 30_000);
  useEffect(() => {
    if (!tripId) { setRounds([]); return; }
    let live = true;
    const load = async () => {
      const r = await apiRaw<{ rounds?: CountingRoundView[] }>(`/api/golf-trips/${tripId}/counting-scores`);
      if (live && r.status === 200 && Array.isArray(r.body?.rounds)) setRounds(r.body!.rounds);
    };
    loadRef.current = load;
    void load();
    const timer = setInterval(() => { if (AppState.currentState === "active") void load(); }, every);
    return () => { live = false; loadRef.current = null; clearInterval(timer); };
  }, [tripId, every]);
  return rounds;
}

/** Team wins by strokes (owner 2026-12-10): GET team-strokes, refreshed when scores change and every minute while the app is open. */
export function useTeamStrokes(tripId: string | null): { win: TeamWin; total: [number | null, number | null] } | null {
  const [value, setValue] = useState<{ win: TeamWin; total: [number | null, number | null] } | null>(null);
  const loadRef = useRef<(() => Promise<void>) | null>(null);
  // Scores changed: the "round" signal (docs/architecture/scaling.md). Every minute as a backup (30 s without a signal).
  const every = checkEveryMs(useTripLive(tripId, "round", () => void loadRef.current?.()), 30_000);
  useEffect(() => {
    if (!tripId) { setValue(null); return; }
    let live = true;
    const load = async () => {
      const r = await apiRaw<{ strokes?: { win: TeamWin; total: [number | null, number | null] } | null }>(`/api/golf-trips/${tripId}/team-strokes`);
      if (live && r.status === 200) setValue(r.body?.strokes ?? null);
    };
    loadRef.current = load;
    void load();
    const timer = setInterval(() => { if (AppState.currentState === "active") void load(); }, every);
    return () => { live = false; loadRef.current = null; clearInterval(timer); };
  }, [tripId, every]);
  return value;
}

const toParText = (n: number | null) => n === null ? "—" : n === 0 ? "E" : n > 0 ? `+${n}` : minusSign(String(n));

/**
 * A Counting Scores round on the Golf tab (owner 2026-12-08): each team's score to par from its best `count` players,
 * every player's score with the dropped ones faded, and the result once every card is in.
 */
export function CountingScoresCard({ view, teamNames, count }: { view: CountingRoundView | null; teamNames: [string, string]; count: number }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const result = view?.result ?? null;
  const toPar = (n: number | null) => view?.strokes ? (n === null ? "—" : String(n)) : toParText(n);
  // Stableford rounds (owner 2026-12-16): points, most wins.
  const stableford = result?.by === "stableford";
  const shown = (score: { toPar: number | null; points: number | null }) => stableford ? (score.points === null ? "—" : `${score.points} pts`) : toPar(score.toPar);
  const status = !result ? "No scores yet" : result.final
    ? result.points[0] === result.points[1] ? "Final · Tied" : `Final · ${teamNames[result.points[0] > result.points[1] ? 0 : 1]} +${halves(Math.max(...result.points))}`
    : "Live";
  return (
    <GoldBox style={styles.box}>
      <View style={styles.head}>
        <Text style={styles.title}>Best {view?.count ?? count} count{stableford ? " · Stableford" : ""}{view?.net ? " · Net" : ""}</Text>
        <Text style={[styles.status, result?.final && styles.final]}>{status}</Text>
      </View>
      <View style={styles.teams}>
        {([0, 1] as const).map((t) => {
          const team = result?.teams[t];
          const players = [...(team?.players ?? [])].sort((a, b) => Number(b.counted) - Number(a.counted) || (stableford ? (b.points ?? -1) - (a.points ?? -1) : (a.toPar ?? 999) - (b.toPar ?? 999)));
          return (
            <View key={t} style={styles.team} accessibilityLabel={`${teamNames[t]} ${team ? shown(team) : "—"}`}>
              <Text style={styles.teamName} numberOfLines={1}>{teamNames[t]}</Text>
              <Text style={styles.teamScore}>{team ? shown(team) : "—"}</Text>
              {players.map((p) => (
                <View key={p.name} style={[styles.player, !p.counted && styles.dropped]}>
                  <Text style={styles.playerName} numberOfLines={1}>{p.name}</Text>
                  <Text style={styles.playerScore}>{shown(p)}{p.thru > 0 && p.thru < 18 ? ` (${p.thru})` : ""}</Text>
                </View>
              ))}
            </View>
          );
        })}
      </View>
    </GoldBox>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  box: { marginHorizontal: gutter, marginTop: 12, padding: 14, gap: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.6, color: colors.boardGold },
  status: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  final: { color: colors.cream },
  teams: { flexDirection: "row", gap: 14 },
  team: { flex: 1, gap: 4 },
  teamName: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  teamScore: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream, fontVariant: ["tabular-nums"], marginBottom: 4 },
  player: { flexDirection: "row", justifyContent: "space-between", gap: 6, paddingVertical: 2 },
  dropped: { opacity: 0.4 },
  playerName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  playerScore: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
