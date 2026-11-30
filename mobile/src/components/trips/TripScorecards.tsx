import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { roundDay } from "@/lib/platform/golfTab";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripTeeSheet } from "@/lib/platform/tripTeeSheet";
import type { HoleScoreEntry, TripRoundScoring } from "@/lib/platform/tripScoring";
import { teeTimeLabel } from "@/lib/platform/codeTournaments";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SettingsRow } from "~/components/settings/SettingsParts.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";
import { ScheduleRoundBox, type ScheduleRound } from "./TripGolfSchedule.tsx";

/**
 * Trip Settings → Scorecards (organizer; project_specs.md "Trip Settings — General · Competition · Scorecards", 2026-11-30):
 * Player Scoring at the top, then one box per round (the same boxes as ☰ Golf Schedule). A round → its tee sheet with a
 * button per player → that player's scorecard and stats for the round. (Part B: the organizer can change any of it.)
 */
type Member = SavedGolfTrip["members"][number];

export function TripScorecards({ tripId, values, basis, members, competitive, onPlayerScoring }: {
  tripId: string; values: Record<string, unknown>; basis: SetupBasis; members: Member[]; competitive: boolean; onPlayerScoring: () => void;
}) {
  const accepted = members.filter((m) => m.invitationStatus === "accepted");
  let rounds: ScheduleRound[] = [];
  try { rounds = tripTeeSheet(values, basis, accepted.map((m) => m.displayName), competitive); } catch { rounds = []; }
  const [open, setOpen] = useState<ScheduleRound | null>(null);
  return <>
    <View><SettingsRow label="Player Scoring" onPress={onPlayerScoring} /></View>
    {!rounds.length && <Text style={styles.muted}>No rounds yet. Add them in the trip's ☰ menu → Golf Schedule.</Text>}
    {rounds.map((round) => <Pressable key={round.key} accessibilityRole="button" accessibilityLabel={`Round ${round.number} scorecards`} onPress={() => setOpen(round)}
      style={({ pressed }) => pressed && styles.pressed}>
      <ScheduleRoundBox round={round} competitive={competitive} onTeeSheet={() => setOpen(round)} pillLabel="Scorecards" />
    </Pressable>)}
    {open && <RoundScorecards tripId={tripId} round={open} members={accepted} onClose={() => setOpen(null)} />}
  </>;
}

/** One round: its tee times with a button for each player; a player → their card. */
function RoundScorecards({ tripId, round, members, onClose }: { tripId: string; round: ScheduleRound; members: Member[]; onClose: () => void }) {
  const [player, setPlayer] = useState<Member | null>(null);
  const [scoring, setScoring] = useState<TripRoundScoring | null | "loading" | "none">("loading");
  useEffect(() => {
    let live = true;
    void apiRaw<{ ok?: boolean; scoring?: TripRoundScoring }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring?round=${round.number}`).then((r) => {
      if (live) setScoring(r.status === 200 && r.body?.scoring ? r.body.scoring : "none");
    });
    return () => { live = false; };
  }, [tripId, round.number]);
  const memberFor = (name: string) => members.find((m) => m.displayName === name) ?? null;

  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <SafeAreaView style={styles.sheet} edges={["bottom"]}>
      <View style={styles.sheetTop}>
        {player && <Pressable accessibilityRole="button" onPress={() => setPlayer(null)} hitSlop={8}><Text style={styles.back}>‹ Tee sheet</Text></Pressable>}
        <View style={styles.flex}>
          <Text style={styles.sheetTitle} numberOfLines={1}>{player ? player.displayName : `Round ${round.number}`}</Text>
          <Text style={styles.sub} numberOfLines={1}>{player ? `Round ${round.number} · ${round.course}` : `${round.course} · ${roundDay(round.date)}`}</Text>
        </View>
        <SheetClose onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {!player ? (!round.groups.length ? <Text style={styles.muted}>Tee times and groups have not been set.</Text> : round.groups.map((group, i) => <View key={i} style={styles.group}>
          <Text style={styles.time}>{group.time ? teeTimeLabel(group.time) : "Tee time TBD"}</Text>
          <View style={styles.players}>
            {group.players.length ? group.players.map((name, k) => { const m = memberFor(name); return <Pressable key={`${k}-${name}`} accessibilityRole="button" disabled={!m}
              onPress={() => m && setPlayer(m)} style={({ pressed }) => [styles.playerPill, pressed && styles.pressed]}><Text style={styles.playerText}>{name}</Text></Pressable>; })
              : <Text style={styles.muted}>Players not assigned</Text>}
          </View>
        </View>))
          : scoring === "loading" ? <ActivityIndicator color={colors.goldBright} style={{ marginTop: 24 }} />
          : <PlayerCard scoring={scoring === "none" ? null : scoring} profileId={player.profileId} />}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

/** A player's card for the round: Hole · Par · Score, then Putts, Fairway, Green; front 9 + OUT, back 9 + IN, TOT. */
function PlayerCard({ scoring, profileId }: { scoring: TripRoundScoring | null; profileId: string | null }) {
  if (!scoring || !profileId) return <Text style={styles.muted}>No scores for this round yet.</Text>;
  const mine = (hole: number): HoleScoreEntry | undefined =>
    scoring.entries.find((e) => e.scoredProfileId === profileId && e.enteredByProfileId === profileId && e.hole === hole)
    ?? scoring.entries.find((e) => e.scoredProfileId === profileId && e.hole === hole && e.strokes !== null);
  const holes = Array.from({ length: 18 }, (_, i) => mine(i + 1));
  if (!holes.some(Boolean)) return <Text style={styles.muted}>No scores for this player in this round yet.</Text>;
  const pars = scoring.pars?.pars ?? null;
  const sum = (list: (number | null | undefined)[]) => list.every((v) => typeof v === "number") ? list.reduce<number>((t, v) => t + (v as number), 0) : null;
  const mark = (v: string | null | undefined) => (v === "center" ? "✓" : v ? "✗" : "–");
  const line = (label: string, cells: (string | number | null | undefined)[], total: string | number | null, faint = false) => <View style={styles.cardLine}>
    <Text style={styles.cardHead}>{label}</Text>
    {cells.map((c, i) => <Text key={i} style={[styles.cell, faint && styles.faint]}>{c ?? "–"}</Text>)}
    <Text style={[styles.cell, styles.total, faint && styles.faint]}>{total ?? "–"}</Text>
  </View>;
  const nine = (from: number, label: string) => {
    const part = holes.slice(from, from + 9);
    return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.card}>
      <View>
        {line("Hole", part.map((_, k) => from + k + 1), label, true)}
        {pars && line("Par", pars.slice(from, from + 9), sum(pars.slice(from, from + 9)), true)}
        {line("Score", part.map((e) => e?.strokes), sum(part.map((e) => e?.strokes)))}
        {line("Putts", part.map((e) => e?.putts), sum(part.map((e) => e?.putts)))}
        {line("Fwy", part.map((e) => (e ? mark(e.fairway) : null)), null)}
        {line("Green", part.map((e) => (e ? mark(e.green) : null)), null)}
      </View>
    </ScrollView>;
  };
  const total = sum(holes.map((e) => e?.strokes));
  return <View style={{ gap: 10 }}>
    {nine(0, "OUT")}
    {nine(9, "IN")}
    <Text style={styles.muted}>Total {total ?? "—"}{pars && total !== null ? ` (${total - pars.reduce((t, p) => t + p, 0) >= 0 ? "+" : ""}${total - pars.reduce((t, p) => t + p, 0)})` : ""} · Putts {sum(holes.map((e) => e?.putts)) ?? "—"}</Text>
  </View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.8 },
  muted: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  sheet: { flex: 1, backgroundColor: colors.maroon900 },
  sheetTop: { flexDirection: "row", alignItems: "center", gap: 10, padding: gutter },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  back: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  body: { paddingHorizontal: gutter, paddingBottom: 40, gap: 12 },
  group: { flexDirection: "row", gap: 12, paddingVertical: 8 },
  time: { width: 90, paddingTop: 8, fontFamily: fonts.semibold, fontSize: 15, color: colors.tripGold },
  players: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 8 },
  playerPill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.tripGold, justifyContent: "center" },
  playerText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  card: { borderRadius: radius.control, backgroundColor: colors.wizardFill, paddingVertical: 6 },
  cardLine: { flexDirection: "row", alignItems: "center", height: 30 },
  cardHead: { width: 54, paddingLeft: 10, fontFamily: fonts.capsSemibold, fontSize: 12, color: colors.wizardMuted },
  cell: { width: 30, textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  faint: { color: colors.wizardMuted, fontSize: 13 },
  total: { width: 44, fontFamily: fonts.bold },
});
