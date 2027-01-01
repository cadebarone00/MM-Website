import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { AppleStepper } from "~/components/AppleStepper.tsx";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { roundDay } from "@/lib/platform/golfTab";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripTeeSheet } from "@/lib/platform/tripTeeSheet";
import type { HoleScoreEntry, TripRoundScoring } from "@/lib/platform/tripScoring";
import { teeTimeLabel } from "@/lib/platform/codeTournaments";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { apiRaw } from "~/lib/api.ts";
import { reopenRound, tripCompAction } from "~/lib/finishRound.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { ScheduleRound } from "./TripGolfSchedule.tsx";

/**
 * Trip Settings → Scorecards (organizer; project_specs.md "Trip Settings — General · Competition · Scorecards", 2026-11-30):
 * One Help/Inbox-style group lists rounds. A round → its tee sheet with a
 * button per player → that player's scorecard and stats for the round. Tap a hole to change it (saved right away and
 * logged; supabase/golf_trip_organizer_score_edits.sql). Holes the organizer changed show a gold dot.
 * A round the organizer finished (owner 2026-12-31) is locked: Reopen Round here first, fix the score, then finish it
 * again from the trip's Home.
 */
type Member = SavedGolfTrip["members"][number];
type Edited = { golferProfileId: string; hole: number };

export function TripScorecards({ tripId, values, basis, members, competitive }: {
  tripId: string; values: Record<string, unknown>; basis: SetupBasis; members: Member[]; competitive: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const accepted = members.filter((m) => m.invitationStatus === "accepted");
  let rounds: ScheduleRound[] = [];
  try { rounds = tripTeeSheet(values, basis, accepted.map((m) => m.displayName), competitive); } catch { rounds = []; }
  const [open, setOpen] = useState<ScheduleRound | null>(null);
  /** Rounds reopened while this page is up (its copy of the settings is from when it opened). */
  const [reopened, setReopened] = useState<string[]>([]);
  // Reopen Trip Comp (owner 2026-12-31): an ended competition can be opened again to add a round or fix a result (picks
  // already paid stay paid). One started by mistake can be un-started while no round has been turned on.
  const [compUndone, setCompUndone] = useState<"" | "reopened" | "unstarted">("");
  const [compBusy, setCompBusy] = useState(false);
  const [compNote, setCompNote] = useState("");
  const compEnded = values.compEnded === true && !compUndone, compStartedOnly = values.compStarted === true && values.compEnded !== true && !compUndone;
  const reopenComp = async (what: "reopened" | "unstarted") => {
    setCompBusy(true); setCompNote("");
    const problem = await tripCompAction(tripId, "reopen");
    setCompBusy(false);
    if (problem) setCompNote(problem);
    else { setCompUndone(what); setCompNote(what === "reopened" ? "The trip competition is open again. End it again from the trip's Home when you're done." : "The trip competition is not started any more."); }
  };
  return <>
    {(compEnded || compStartedOnly) && <View style={styles.group}>
      <Text style={styles.muted}>{compEnded ? "The trip competition is ended." : "The trip competition is started."}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ busy: compBusy }} disabled={compBusy} onPress={() => void reopenComp(compEnded ? "reopened" : "unstarted")} hitSlop={8}>
        <Text style={[styles.back, compBusy && { opacity: 0.5 }]}>{compEnded ? "Reopen Trip Comp" : "Undo Start Trip Comp"}</Text>
      </Pressable>
    </View>}
    {!!compNote && <Text style={styles.muted}>{compNote}</Text>}
    {!rounds.length ? <Text style={styles.muted}>No rounds yet. Add them in the trip's ☰ menu → Golf Schedule.</Text> : <View style={styles.roundGroup}>
      {rounds.map((round) => <Pressable key={round.key} accessibilityRole="button" accessibilityLabel={`Open scorecard for round ${round.number}`} onPress={() => setOpen(round)}
        style={({ pressed }) => [styles.roundRow, pressed && styles.pressed]}>
        <View style={styles.flex}><Text style={styles.roundTitle}>Round {round.number}</Text><Text style={styles.sub} numberOfLines={1}>{courseDisplayName(round.course)} · {roundDay(round.date)}</Text></View>
      </Pressable>)}
    </View>}
    {open && <RoundScorecards tripId={tripId} round={open} members={accepted} onClose={() => setOpen(null)}
      finished={(values.roundsFinal as Record<string, boolean> | undefined)?.[open.key] === true && !reopened.includes(open.key)} onReopened={() => setReopened((keys) => [...keys, open.key])} />}
  </>;
}

/** One round: its tee times with a button for each player; a player → their card. */
function RoundScorecards({ tripId, round, members, onClose, finished, onReopened }: { tripId: string; round: ScheduleRound; members: Member[]; onClose: () => void;
  /** The organizer finished this round: its scores are locked until it is reopened. */ finished: boolean; onReopened: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [reopening, setReopening] = useState(false);
  const [reopenNote, setReopenNote] = useState("");
  const reopen = async () => {
    setReopening(true); setReopenNote("");
    const problem = await reopenRound(tripId, round.key);
    setReopening(false);
    if (problem) setReopenNote(problem);
    else { setReopenNote(`Round ${round.number} is open again. Fix the score, then finish the round again from the trip's Home.`); onReopened(); }
  };
  const [player, setPlayer] = useState<Member | null>(null);
  const [scoring, setScoring] = useState<TripRoundScoring | null | "loading" | "none">("loading");
  const [edited, setEdited] = useState<Edited[]>([]);
  useEffect(() => {
    let live = true;
    const base = `/api/golf-trips/${encodeURIComponent(tripId)}`;
    void apiRaw<{ ok?: boolean; scoring?: TripRoundScoring }>(`${base}/scoring?round=${round.number}`).then((r) => {
      if (live) setScoring(r.status === 200 && r.body?.scoring ? r.body.scoring : "none");
    });
    void apiRaw<{ edits?: Edited[] }>(`${base}/scoring/organizer?round=${round.number}`).then((r) => { if (live) setEdited(r.body?.edits ?? []); });
    return () => { live = false; };
  }, [tripId, round.number]);
  const memberFor = (name: string) => members.find((m) => m.displayName === name) ?? null;
  const discrepancies = (profileId: string | null) => {
    if (!profileId || !scoring || scoring === "loading" || scoring === "none" || scoring.attestationRequired === false) return 0;
    const golfer = scoring.groups.flatMap((group) => group.players).find((p) => p.profileId === profileId);
    if (!golfer?.attesterProfileId) return 0;
    return scoring.entries.filter((entry) => entry.scoredProfileId === profileId && entry.enteredByProfileId === profileId && entry.strokes !== null)
      .filter((entry) => scoring.entries.some((other) => other.scoredProfileId === profileId && other.enteredByProfileId === golfer.attesterProfileId && other.hole === entry.hole && other.strokes !== null && other.strokes !== entry.strokes)).length;
  };

  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <SafeAreaView style={styles.sheet} edges={["bottom"]}>
      <View style={styles.sheetTop}>
        {player && <Pressable accessibilityRole="button" onPress={() => setPlayer(null)} hitSlop={8}><Text style={styles.back}>‹ Tee sheet</Text></Pressable>}
        <View style={styles.flex}>
          <Text style={styles.sheetTitle} numberOfLines={1}>{player ? player.displayName : `Round ${round.number}`}</Text>
          <Text style={styles.sub} numberOfLines={1}>{player ? `Round ${round.number} · ${courseDisplayName(round.course)}` : `${courseDisplayName(round.course)} · ${roundDay(round.date)}`}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {finished && <View style={styles.group}>
          <Text style={styles.muted}>Round {round.number} is finished, so its scores are locked.</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ busy: reopening }} disabled={reopening} onPress={() => void reopen()} hitSlop={8}><Text style={[styles.back, reopening && { opacity: 0.5 }]}>Reopen Round</Text></Pressable>
        </View>}
        {!!reopenNote && <Text style={styles.muted}>{reopenNote}</Text>}
        {!player ? (!round.groups.length ? <Text style={styles.muted}>Tee times and groups have not been set.</Text> : round.groups.map((group, i) => <View key={i} style={styles.group}>
          <Text style={styles.time}>{group.time ? teeTimeLabel(group.time) : "Tee time TBD"}</Text>
          <View style={styles.players}>
            {group.players.length ? group.players.map((name, k) => { const m = memberFor(name); const count = discrepancies(m?.profileId ?? null); return <Pressable key={`${k}-${name}`} accessibilityRole="button" accessibilityLabel={count ? `${name}, ${count} score discrepancies` : name} disabled={!m}
              onPress={() => m && setPlayer(m)} style={({ pressed }) => [styles.playerRow, pressed && styles.pressed]}><Text style={styles.playerText}>{name}</Text>{count > 0 && <View style={styles.attentionBadge}><Text style={styles.attentionBadgeText}>{count > 9 ? "9+" : count}</Text></View>}</Pressable>; })
              : <Text style={styles.muted}>Players not assigned</Text>}
          </View>
        </View>))
          : scoring === "loading" ? <ActivityIndicator color={colors.goldBright} style={{ marginTop: 24 }} />
          : <PlayerCard tripId={tripId} scoring={scoring === "none" ? null : scoring} profileId={player.profileId} edited={edited}
              onSaved={(next, hole) => { setScoring(next); setEdited((list) => [...list, { golferProfileId: player.profileId!, hole }]); }} />}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

/** A player's card for the round: Hole · Par · Score, then Putts, Fairway, Green; front 9 + OUT, back 9 + IN, TOT. */
function PlayerCard({ tripId, scoring, profileId, edited, onSaved }: { tripId: string; scoring: TripRoundScoring | null; profileId: string | null;
  edited: Edited[]; onSaved: (scoring: TripRoundScoring, hole: number) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [editing, setEditing] = useState<number | null>(null);
  if (!scoring || !profileId) return <Text style={styles.muted}>No scores for this round yet. Scorecards open once the round's groups are set (when it opens for scoring).</Text>;
  const group = scoring.groups.find((g) => g.players.some((p) => p.profileId === profileId));
  if (!group) return <Text style={styles.muted}>This player isn't in a group for this round yet.</Text>;
  const changed = new Set(edited.filter((e) => e.golferProfileId === profileId).map((e) => e.hole));
  const mine = (hole: number): HoleScoreEntry | undefined =>
    scoring.entries.find((e) => e.scoredProfileId === profileId && e.enteredByProfileId === profileId && e.hole === hole)
    ?? scoring.entries.find((e) => e.scoredProfileId === profileId && e.hole === hole && e.strokes !== null);
  const holes = Array.from({ length: 18 }, (_, i) => mine(i + 1));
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
        <View style={styles.cardLine}>
          <Text style={styles.cardHead}>Hole</Text>
          {part.map((_, k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Change hole ${from + k + 1}`} onPress={() => setEditing(from + k + 1)} style={styles.holeTap}>
            <Text style={[styles.cell, styles.holeLink]}>{from + k + 1}</Text>
            {changed.has(from + k + 1) && <View style={styles.dot} />}
          </Pressable>)}
          <Text style={[styles.cell, styles.total, styles.faint]}>{label}</Text>
        </View>
        {pars && line("Par", pars.slice(from, from + 9), sum(pars.slice(from, from + 9)), true)}
        {line("Score", part.map((e) => e?.strokes), sum(part.map((e) => e?.strokes)))}
        {line("Putts", part.map((e) => e?.putts), sum(part.map((e) => e?.putts)))}
        {line("Fwy", part.map((e) => (e ? mark(e.fairway) : null)), null)}
        {line("Green", part.map((e) => (e ? mark(e.green) : null)), null)}
      </View>
    </ScrollView>;
  };
  const total = sum(holes.map((e) => e?.strokes));
  const parTotal = pars ? pars.reduce((t, p) => t + p, 0) : null;
  return <View style={{ gap: 10 }}>
    {nine(0, "OUT")}
    {nine(9, "IN")}
    <Text style={styles.muted}>Total {total ?? "—"}{parTotal !== null && total !== null ? ` (${total - parTotal >= 0 ? "+" : ""}${total - parTotal})` : ""} · Putts {sum(holes.map((e) => e?.putts)) ?? "—"}</Text>
    <Text style={styles.hint}>Tap a hole number to change it. A gold dot = changed by the organizer.</Text>
    {editing !== null && <HoleEditor tripId={tripId} groupId={group.id} profileId={profileId} hole={editing} entry={holes[editing - 1]} par={pars?.[editing - 1] ?? null}
      onClose={() => setEditing(null)} onSaved={(next) => { onSaved(next, editing); setEditing(null); }} />}
  </View>;
}

const SPOTS: [string | null, string][] = [["center", "Hit"], ["left", "Left"], ["right", "Right"], ["down", "Short"], ["up", "Long"], [null, "—"]];

/** The organizer changes one hole: strokes, putts, fairway, green, penalties. Saved right away, logged. */
function HoleEditor({ tripId, groupId, profileId, hole, entry, par, onClose, onSaved }: {
  tripId: string; groupId: string; profileId: string; hole: number; entry: HoleScoreEntry | undefined; par: number | null;
  onClose: () => void; onSaved: (scoring: TripRoundScoring) => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [strokes, setStrokes] = useState<number>(entry?.strokes ?? par ?? 4);
  const [putts, setPutts] = useState<number | null>(entry?.putts ?? null);
  const [fairway, setFairway] = useState<string | null>(entry?.fairway ?? null);
  const [green, setGreen] = useState<string | null>(entry?.green ?? null);
  const [penFairway, setPenFairway] = useState(entry?.penaltyFairway ?? false);
  const [penGreen, setPenGreen] = useState(entry?.penaltyGreen ?? false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setProblem(null);
    const r = await apiRaw<{ ok?: boolean; scoring?: TripRoundScoring; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/organizer`, { method: "POST",
      body: { groupId, golferProfileId: profileId, hole, strokes, putts, fairway, green, penaltyFairway: penFairway, penaltyGreen: penGreen } });
    setBusy(false);
    if (r.status === 200 && r.body?.scoring) onSaved(r.body.scoring);
    else setProblem(r.status === 0 ? "Couldn't reach Balata. Check your connection." : r.body?.error ?? "Couldn't save the change. Try again.");
  };
  const stepper = (label: string, value: number | null, set: (v: number | null) => void, min: number, max: number) => <View style={styles.editRow}>
    <Text style={styles.editLabel}>{label}</Text>
    <Text style={styles.editValue}>{value ?? "—"}</Text>
    <AppleStepper label={label} minusDisabled={value !== null && value <= min} plusDisabled={value !== null && value >= max}
      onMinus={() => set(Math.max(min, (value ?? min + 1) - 1))} onPlus={() => set(Math.min(max, (value ?? min - 1) + 1))} />
  </View>;
  const spots = (label: string, value: string | null, set: (v: string | null) => void) => <View style={{ gap: 6 }}>
    <Text style={styles.editLabel}>{label}</Text>
    <View style={styles.chips}>{SPOTS.map(([id, text]) => <Pressable key={text} accessibilityRole="radio" accessibilityState={{ checked: value === id }} onPress={() => set(id)}
      style={[styles.chip, value === id && styles.chipOn]}><Text style={[styles.chipText, value === id && styles.chipTextOn]}>{text}</Text></Pressable>)}</View>
  </View>;
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={styles.editSheet}>
        <View style={styles.sheetTop}>
          <View style={styles.flex}><Text style={styles.sheetTitle}>Hole {hole}</Text><Text style={styles.sub}>{par ? `Par ${par}` : "Par not set"} · saved right away; the player sees it was changed</Text></View>
          <SheetClose onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={styles.editBody}>
          {stepper("Strokes", strokes, (v) => setStrokes(v ?? 1), 1, 20)}
          {stepper("Putts", putts, setPutts, 0, 10)}
          {spots("Fairway", fairway, setFairway)}
          {spots("Green", green, setGreen)}
          <View style={styles.editRow}><Text style={[styles.editLabel, styles.flex]}>Fairway penalty</Text><Switch value={penFairway} onValueChange={setPenFairway} trackColor={{ true: colors.gold, false: "rgba(251,248,241,0.2)" }} /></View>
          <View style={styles.editRow}><Text style={[styles.editLabel, styles.flex]}>Green penalty</Text><Switch value={penGreen} onValueChange={setPenGreen} trackColor={{ true: colors.gold, false: "rgba(251,248,241,0.2)" }} /></View>
          {problem && <Text style={styles.problem}>{problem}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy} onPress={() => void save()} style={[styles.save, busy && { opacity: 0.6 }]}>
            {busy ? <ActivityIndicator color={colors.page} /> : <Text style={styles.saveText}>Save hole {hole}</Text>}
          </Pressable>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.8 },
  muted: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  sheet: { flex: 1, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", gap: 10, padding: gutter },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  back: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  body: { paddingHorizontal: gutter, paddingBottom: 40, gap: 12 },
  roundGroup: { overflow: "hidden", paddingHorizontal: 16, borderRadius: radius.sheet, backgroundColor: colors.wizardFill },
  roundRow: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12 },
  roundTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  group: { gap: 8 },
  time: { fontFamily: fonts.semibold, fontSize: 20, color: colors.tripGold },
  players: { gap: 0, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.sheet, backgroundColor: colors.wizardFill },
  playerRow: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  playerText: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  attentionBadge: { minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 4, alignItems: "center", justifyContent: "center", backgroundColor: "#e7444e" },
  attentionBadgeText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: colors.white },
  card: { borderRadius: radius.control, backgroundColor: colors.wizardFill, paddingVertical: 6 },
  cardLine: { flexDirection: "row", alignItems: "center", height: 30 },
  cardHead: { width: 54, paddingLeft: 10, fontFamily: fonts.semibold, fontSize: 12, color: colors.wizardMuted },
  cell: { width: 30, textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  faint: { color: colors.wizardMuted, fontSize: 13 },
  total: { width: 44, fontFamily: fonts.bold },
  holeTap: { width: 30, alignItems: "center" },
  holeLink: { color: colors.gold, textDecorationLine: "underline", fontSize: 13 },
  dot: { position: "absolute", top: -2, right: 3, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.sheetBackdrop },
  editSheet: { maxHeight: "80%", backgroundColor: colors.page, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingBottom: 28 },
  editBody: { paddingHorizontal: gutter, gap: 14, paddingBottom: 12 },
  editRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  editLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream, minWidth: 70 },
  editValue: { minWidth: 36, textAlign: "center", fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  step: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  stepText: { fontFamily: fonts.bold, fontSize: 22, color: colors.gold },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, justifyContent: "center" },
  chipOn: { backgroundColor: colors.gold },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  chipTextOn: { color: colors.page },
  problem: { fontFamily: fonts.semibold, fontSize: 14, color: colors.errorOnMaroon },
  save: { minHeight: 52, borderRadius: radius.control, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  saveText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.page },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
