import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { buildLiveRound, liveCard, sortCards, type LiveRoundInput, type LiveRoundKind } from "@/lib/platform/liveRounds";
import { stripEventExtra } from "@/lib/platform/liveRoundWatch";
import { LiveRoundView } from "~/components/friends/LiveRoundView.tsx";
import { PlayingCard } from "~/components/friends/PlayingCard.tsx";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * Building blocks → Friends' live rounds (spec 2026-12-06): the real Playing card and live round page on made-up rounds,
 * switched through each kind (Play / Trip / Tourney / League), each state (teeing off, mid-round, final, no yardages,
 * event hidden from a non-member) and the Playing tab (empty / two friends). Nothing here talks to the server.
 */
const PAR = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
const YARDS = PAR.map((p, i) => (p === 3 ? 165 : p === 4 ? 395 : 540) + (i % 4) * 12);
const ALL = Array.from({ length: 18 }, (_, i) => i + 1);
const SCORES = [5, 4, 3, 4, 4, 5, 2, 5, 4, 3, 5]; // 11 holes: +1 with a birdie and an eagle

type Mode = "teeing" | "mid" | "final" | "noYards" | "hidden";
const MODES: [Mode, string][] = [["teeing", "Teeing off"], ["mid", "Thru 11"], ["final", "Final"], ["noYards", "No yardages"], ["hidden", "Event hidden"]];
const KINDS: [LiveRoundKind, string][] = [["play", "Play"], ["trip", "Trip"], ["tourney", "Tourney"], ["league", "League"]];

function sample(kind: LiveRoundKind, mode: Mode, name = "Cade Barone", id = "p1"): LiveRoundInput {
  const played = mode === "teeing" ? 0 : mode === "final" ? 18 : SCORES.length;
  const strokes = (i: number) => SCORES[i] ?? PAR[i] + (i % 5 === 0 ? 1 : 0);
  const event = kind === "play" ? null : kind === "trip" ? { name: "Myrtle Beach Trip", extra: { kind: "trip" as const, match: "Cade & Cam vs Jack & Will", team: "Maroon" } }
    : kind === "tourney" ? { name: "Club Championship", extra: { kind: "tourney" as const, place: "T3" } } : { name: "Tuesday Night League", extra: { kind: "league" as const, place: "2nd" } };
  return {
    kind, sourceId: `${kind}-sample`, player: { profileId: id, name, username: "cadebarone", photoUrl: null }, course: "Pebble Beach Golf Links", tee: kind === "play" ? "Blue" : null,
    order: ALL, par: PAR, yards: mode === "noYards" || kind !== "play" ? null : YARDS,
    scores: Array.from({ length: played }, (_, i) => ({ hole: i + 1, strokes: strokes(i), putts: 2, fairway: i % 3 ? "center" as const : "left" as const, green: i % 2 ? "center" as const : "down" as const })),
    tracked: { putts: kind === "play", fairways: kind === "play", greens: kind === "play" },
    startedAt: "2026-12-06T15:00:00Z", finishedAt: mode === "final" ? "2026-12-06T19:10:00Z" : null, event,
  };
}

export function LiveRoundSimulator() {
  const [kind, setKind] = useState<LiveRoundKind>("play");
  const [mode, setMode] = useState<Mode>("mid");
  const [friends, setFriends] = useState<0 | 2>(2);
  const round = buildLiveRound(sample(kind, mode));
  const shown = mode === "hidden" ? stripEventExtra(round, false) : round;
  const cards = sortCards([liveCard(buildLiveRound(sample("play", "mid"))), liveCard(buildLiveRound(sample("trip", "teeing", "Cam Latto", "p2")))]);
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Playing tab</Text>
      <Chips items={[[0, "No one playing"], [2, "Two friends"]]} value={friends} onChange={setFriends} />
      <View style={styles.page}>
        {friends === 0 ? <Text style={styles.note}>None of your friends are playing right now.</Text> : cards.map((c) => <PlayingCard key={c.player.profileId} card={c} onPress={() => undefined} />)}
      </View>
      <Text style={styles.title}>Live round page</Text>
      <Chips items={KINDS} value={kind} onChange={setKind} />
      <Chips items={MODES} value={mode} onChange={setMode} />
      <View style={styles.page}>
        <PlayingCard card={liveCard(shown)} onPress={() => undefined} />
        <LiveRoundView round={shown} />
      </View>
    </View>
  );
}

function Chips<T extends string | number>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.chips}>
      {items.map(([v, text]) => <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
        style={[styles.chip, v === value && styles.chipOn]}><Text style={[styles.chipText, v === value && styles.chipTextOn]}>{text}</Text></Pressable>)}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  page: { padding: 16, borderRadius: 16, backgroundColor: colors.maroon900 },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.maroon900 },
  chipOn: { backgroundColor: colors.maroon900 },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.maroon900 },
  chipTextOn: { color: colors.cream },
});
