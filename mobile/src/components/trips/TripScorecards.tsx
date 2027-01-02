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
import { endTripComp, finishRound, finishWarning, reopenRound, startDay, tripCompAction, type TieAnswers, tripDayAction, turnOnRound, useFinishQueue, type FlowDay, type FlowPlayer, type FlowRound, type Step } from "~/lib/finishRound.ts";
import { SymbolView } from "expo-symbols";
import { END_COMP_WARNING, START_COMP_WARNING } from "@/lib/platform/tripCompetition";
import { Alert } from "react-native";
import { Button } from "~/components/Button.tsx";
import { showToast } from "~/components/Toast.tsx";
import { Platform } from "react-native";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import { tripRoundMatches } from "@/lib/platform/tripRoundMatches";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { rundownFor } from "./CompetitionRundown.tsx";
import { delayLabel } from "@/lib/platform/tripScoring";
import { TripRoundScreen, type RoundTab } from "./TripRoundScreen.tsx";
import { LiveRoundSettings } from "./LiveRoundSettings.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { TripAttesterSettings } from "./TripAttesterSettings.tsx";
import { isScoringMode, type ScoringMode } from "@/lib/platform/tripScorekeeping";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { ScheduleRound } from "./TripGolfSchedule.tsx";
import { gpsRoundOn, gpsRoundValues } from "@/lib/platform/tripGpsRounds";
import { useGpsRounds } from "./TripGps.tsx";
import { askWithdraw, isWithdrawn } from "~/lib/tripWithdraw.ts";
import { RoundGroupPairing, RoundMatchSelection } from "./TripSetupEditors.tsx";
import { MatchGroupsSheet } from "./MatchGroupsSheet.tsx";
import { matchDraftRounds } from "@/lib/platform/matchDraft";
import { selectionSourceRounds } from "@/lib/platform/matchSelectionSetup";
import { defaultRoundComp, isCountingScores, type RoundCompSettings } from "@/lib/platform/roundCompetition";

/**
 * Trip Settings → Trip Control (owner 2026-12-31; it was "Scorecards", project_specs.md "Trip Settings — General ·
 * Competition · Scorecards", 2026-11-30). The full and complete controls for the trip competition, for the organizer and
 * co-organizers:
 * - At the top: Start Trip Comp, which becomes End Trip Comp once it is started. Each warns first. Ended = Reopen.
 * - Every round, with where it stands (not turned on, live with cards still out, all cards in, ended) and its own
 *   button: Turn On, then End Round (with the warning that names who is still out).
 * - A round → its tee sheet with a button per player → that player's scorecard and stats for the round. Tap a hole to
 *   change it (saved right away and logged; supabase/golf_trip_organizer_score_edits.sql). Holes the organizer changed
 *   show a gold dot. The round's settings (delays, restart) and Reopen Round are on that sheet too.
 * Home's golf box keeps the one-tap button for the next step; its settings wheel opens this page.
 */
type Member = SavedGolfTrip["members"][number];
type Edited = { golferProfileId: string; hole: number };

export function TripScorecards({ tripId, values, basis, members, competitive, onChanged, trip, scoring, saveWith, saveProblem, onOpenSelection, startKey = null, viewer, onSetupChanged }: {
  /** The trip's settings were saved somewhere else (Group Rounds, Reopen Matches): read them again. */ onSetupChanged?: () => void;
  tripId: string; values: Record<string, unknown>; basis: SetupBasis; members: Member[]; competitive: boolean;
  /** The trip and today's round, for a round's own page (its Tee Times and Comp tabs are the round editor itself). */
  trip: SavedGolfTrip; scoring: TripRoundScoring | null;
  /** Trip Settings' own save (reads the latest settings, applies the change, saves): a round's tee times and comp save through it. */
  saveWith: (build: (latest: Record<string, unknown>) => Record<string, unknown> | null) => Promise<boolean>; saveProblem?: () => string | null;
  /** A round's Matches tab → its Match Selection room (closes Trip Settings). Missing = no button. */ onOpenSelection?: (roundKey: string) => void;
  /** Open this round's page straight away (Golf Schedule's link to it). */ startKey?: string | null;
  /** Who is looking: the organizer or a co-organizer (both can change who attests for who). */ viewer: { profileId: string; isOrganizer: boolean };
  /** Something about the trip's rounds or competition changed: the trip page reads itself again. */ onChanged?: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const accepted = members.filter((m) => m.invitationStatus === "accepted");
  let rounds: ScheduleRound[] = [];
  try { rounds = tripTeeSheet(values, basis, accepted.map((m) => m.displayName), competitive); } catch { rounds = []; }
  const [openKey, setOpenKey] = useState<string | null>(startKey);
  const open = rounds.find((r) => r.key === openKey) ?? null;
  let slots: ScheduleSlot[] = [];
  try { slots = tripSchedule(values, basis).slots; } catch { slots = []; }
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // The whole timeline comes from the server (lib/platform/tripFlow.ts): what stands where, what can be pressed now and,
  // when it can't, the sentence that says what to press first. This page decides no rule; it draws the reply.
  const queue = useFinishQueue(tripId, true, "", null);
  const flow = queue.flow;
  const after = () => { queue.refresh(); onChanged?.(); };
  const run = async (key: string, work: () => Promise<string | null>) => {
    setBusy(key); setNote("");
    const problem = await work();
    setBusy(null);
    if (problem) setNote(problem);
    after();
  };
  /** A step's button press: do it when the server allows it, else say what has to happen first. `before` = what comes
   *  first when the server gives no reason (a step that isn't its turn yet: the whole timeline shows, owner 2027-01-02). */
  const press = (step: Step, go: () => void, before?: string) => { if (busy) return; if (step.allowed) go(); else { const why = step.why ?? before; if (why) showToast(why); } };
  const confirm = (title: string, message: string, label: string, go: () => void) => Alert.alert(title, message, [{ text: "Cancel", style: "cancel" }, { text: label, onPress: go }]);
  const startComp = () => confirm("Start Trip Comp?", START_COMP_WARNING, "Start Trip Comp", () => void run("comp", () => tripCompAction(tripId, "start")));
  // End Trip Comp, and a tie (owner 2027-01-02): with the Manual tie breaker the server asks who won when it's level; the
  // organizer picks a team (or a player tied for first), or says it's a tie. Then End Trip Comp goes again with the answer.
  const endWith = (answers: TieAnswers) => void run("comp", async () => {
    const reply = await endTripComp(tripId, answers);
    if (!reply) return null;
    if ("problem" in reply) return reply.problem;
    const ask = reply.ask;
    setTimeout(() => ask.kind === "team"
      ? Alert.alert("The teams are tied", "Which team won? Settle it any way you like: a playoff, the cards, a coin flip.", [
        { text: ask.team[0], onPress: () => endWith({ ...answers, teamTieWinner: 0 }) },
        { text: ask.team[1], onPress: () => endWith({ ...answers, teamTieWinner: 1 }) },
        { text: "It's a tie, nobody won", onPress: () => endWith({ ...answers, teamTieWinner: "tie" }) },
        { text: "Cancel", style: "cancel" },
      ])
      : Alert.alert("Tied for first", "Who won the individual? Settle it any way you like.", [
        ...ask.players.map((p) => ({ text: p.name, onPress: () => endWith({ ...answers, indiTieWinner: p.id }) })),
        { text: "It's a tie, nobody won", onPress: () => endWith({ ...answers, indiTieWinner: "tie" }) },
        { text: "Cancel", style: "cancel" as const },
      ]), 0);
    return null;
  });
  const endComp = () => confirm("End Trip Comp?", END_COMP_WARNING, "End Trip Comp", () => endWith({}));
  const reopenComp = () => void run("comp", () => tripCompAction(tripId, "reopen"));
  // Start Day (owner 2027-01-01): one question, three answers. Starting a day never turns a round on unless it is asked to.
  const askStartDay = (day: FlowDay) => {
    const first = day.rounds[0];
    Alert.alert(`Start Day ${day.number}?`, "Its rounds can be turned on once the day is started.", [
      { text: "Start Day only", onPress: () => void run(`day${day.key}`, () => startDay(tripId, day.key)) },
      ...(first ? [{ text: `Start Day and Round ${first.number}`, onPress: () => void run(`day${day.key}`, () => startDay(tripId, day.key, first.number)) }] : []),
      { text: "Cancel", style: "cancel" as const },
    ]);
  };
  const askEndDay = (day: FlowDay) => confirm(`End Day ${day.number}?`, `Day ${day.number} becomes official. Everyone hears it is final, and Predict's day picks pay out.`, `End Day ${day.number}`, () => void run(`day${day.key}`, () => tripDayAction(tripId, "endDay", day.key)));
  const turnOn = (n: number) => void run(`on${n}`, () => turnOnRound(tripId, n));
  const askEndRound = (n: number) => confirm(`End Round ${n}?`, finishWarning(n, "round", []), `End Round ${n}`, () => void run(`end${n}`, () => finishRound(tripId, { roundNumber: n })));
  const reopen = (n: number) => void run(`reopen${n}`, () => reopenRound(tripId, n));
  // Submit for them (owner 2027-01-02): a player who never pressed Submit. Every hole needs a score; the player is told.
  const submitFor = (round: FlowRound, p: FlowPlayer) => confirm(`Submit ${p.name}'s card?`,
    `Their Round ${round.number} card goes in as it is now. They'll get a notification. You can still change a hole after.`, "Submit Card",
    () => void run(`submit${round.number}`, async () => {
      const reply = await apiRaw<{ ok?: boolean; error?: string; status?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/organizer-submit`, { method: "POST", body: { roundNumber: round.number, golferProfileId: p.id } });
      if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) { showToast(`${p.name}'s card is in.`); return null; }
      return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't submit the card. Try again.";
    }));
  // Withdraw (WD) from here too: the same steps as the player menu (Forfeit / Nullify their match, Counting Scores).
  const withdrawFrom = (round: FlowRound, p: FlowPlayer) => {
    const inMatch = (() => { try { return tripRoundMatches(values, basis, round.number, memberPlaceIds(trip.members)).some((m) => m.a.includes(p.id) || m.b.includes(p.id)); } catch { return false; } })();
    askWithdraw({ tripId, name: p.name, profileId: p.id, info: { round: round.number, inMatch }, onDone: (saved) => { if (saved) after(); }, counting: { trip, values, basis } });
  };
  /** Pick a player, then do it. */
  const pickPlayer = (title: string, list: FlowPlayer[], go: (p: FlowPlayer) => void) =>
    Alert.alert(title, undefined, [...list.map((p) => ({ text: p.name, onPress: () => go(p) })), { text: "Cancel", style: "cancel" as const }]);
  // Who is where: not started, live (with the hole they are through), and finished (with the round score).
  const whoIsWhere = (round: FlowRound) => {
    const of = (state: FlowPlayer["state"]) => round.players.filter((p) => p.state === state);
    const part = (title: string, list: FlowPlayer[], line: (p: FlowPlayer) => string) => (list.length ? `${title}\n${list.map(line).join("\n")}` : `${title}\nNobody`);
    const open = round.ended ? [] : round.players.filter((p) => p.state !== "submitted" && !isWithdrawn(trip, p.id));
    const live = open.filter((p) => p.state === "live");
    Alert.alert(`Round ${round.number}`, [
      part("NOT STARTED", of("notStarted"), (p) => p.name),
      part("LIVE", of("live"), (p) => (p.thru === null ? p.name : p.thru === 0 ? `${p.name}  started` : `${p.name}  thru ${p.thru}`)),
      part("FINISHED", of("submitted"), (p) => (p.score === null ? p.name : `${p.name}  ${p.score}`)),
    ].join("\n\n"), [
      ...(live.length ? [{ text: "Submit a Card", onPress: () => pickPlayer("Submit whose card?", live, (p) => submitFor(round, p)) }] : []),
      ...(open.length ? [{ text: "Withdraw a Player", style: "destructive" as const, onPress: () => pickPlayer("Withdraw who?", open, (p) => withdrawFrom(round, p)) }] : []),
      { text: "Done", style: "cancel" as const },
    ]);
  };
  const shown = (step: Step) => step.allowed || !!step.why; // a step with neither is not there to press
  const dayTitle = (date: string) => { const d = new Date(`${date}T12:00:00`); return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); };
  const flowRounds = flow?.days.flatMap((d) => d.rounds) ?? [];
  const openFlow = open ? flowRounds.find((r) => r.number === open.number) ?? null : null;

  return <>
    {!!note && <Text style={[styles.muted, styles.problem]} accessibilityRole="alert">{note}</Text>}
    {!flow ? <Text style={styles.muted}>{rounds.length ? "Loading the trip's timeline…" : "No rounds yet. Add them in the trip's ☰ menu → Golf Schedule."}</Text> : <View style={styles.timeline}>
      {/* The timeline (owner 2027-01-01), top to bottom: it ladders. Each step waits for the one above it; a step that
          isn't ready is grey and a tap says what to press first. */}
      {/* The whole timeline (owner 2027-01-02): every step shows, in order. One that isn't its turn yet is grey, and a tap
          says what comes first. Done steps say so. */}
      {flow.comp.has && !flow.comp.started && <FlowButton label="Start Trip Comp" step={flow.comp.start} busy={busy === "comp"} onPress={() => press(flow.comp.start, startComp)} />}
      {!flow.days.length && <Text style={styles.muted}>No rounds yet. Add them in the trip's ☰ menu → Golf Schedule.</Text>}
      {flow.days.map((day) => <View key={day.key} style={styles.day}>
        <Text style={styles.dayTitle} accessibilityRole="header">{dayTitle(day.date)}</Text>
        <View style={styles.dayLine} />
        {!day.started && <FlowButton label={`Start Day ${day.number}`} step={day.start} busy={busy === `day${day.key}`} onPress={() => press(day.start, () => askStartDay(day), flow.comp.has && !flow.comp.started ? "Start the Trip Comp first." : `End Day ${day.number - 1} first.`)} />}
        <View style={styles.roundGroup}>
          {day.rounds.map((round) => {
            const sheet = rounds.find((r) => r.number === round.number) ?? null;
            const counts = { notStarted: round.players.filter((p) => p.state === "notStarted").length,
              live: round.players.filter((p) => p.state === "live").length, submitted: round.players.filter((p) => p.state === "submitted").length };
            const action: { label: string; step: Step; key: string; go: () => void } | null =
              shown(round.turnOn) ? { label: "Turn On", step: round.turnOn, key: `on${round.number}`, go: () => turnOn(round.number) }
              : shown(round.end) ? { label: "End Round", step: round.end, key: `end${round.number}`, go: () => askEndRound(round.number) }
              : null;
            return <Pressable key={round.number} accessibilityRole="button" accessibilityLabel={`Open round ${round.number}`} disabled={!sheet} onPress={() => sheet && setOpenKey(sheet.key)}
              style={({ pressed }) => [styles.roundRow, pressed && styles.pressed]}>
              <View style={styles.flex}>
                <Text style={styles.roundTitle}>Round {round.number}</Text>
                <Text style={styles.sub} numberOfLines={1}>{courseDisplayName(round.course)}</Text>
              </View>
              {round.players.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`Round ${round.number}: ${counts.notStarted} not started, ${counts.live} live, ${counts.submitted} finished. Show players.`} onPress={() => whoIsWhere(round)} hitSlop={8} style={styles.whoButton}>
                {([[counts.notStarted, colors.white], [counts.live, colors.liveText], [counts.submitted, colors.goldBright]] as const).map(([count, color], index) => <View key={index} style={styles.whoCount}>
                  <SymbolView name="person.2.fill" size={16} tintColor={color} /><Text style={[styles.whoNumber, { color }]}>{count}</Text>
                </View>)}
              </Pressable>}
              {action && <Pressable accessibilityRole="button" accessibilityLabel={`${action.label} round ${round.number}`} onPress={() => press(action.step, action.go)} hitSlop={6} style={[styles.roundAction, (!!busy || !action.step.allowed) && { opacity: 0.4 }]}>
                {busy === action.key ? <ActivityIndicator color={colors.goldBright} /> : <Text style={styles.roundActionText}>{action.label}</Text>}</Pressable>}
            </Pressable>;
          })}
        </View>
        {!day.ended && <FlowButton label={`End Day ${day.number}`} step={day.end} busy={busy === `day${day.key}`} onPress={() => press(day.end, () => askEndDay(day), !day.started ? `Start Day ${day.number} first.` : `End every round on Day ${day.number} first.`)} />}
        {day.ended && <View style={styles.endedRow}>
          <Text style={styles.muted}>Day {day.number} is ended.</Text>
          {shown(day.reopen) && <Pressable accessibilityRole="button" onPress={() => press(day.reopen, () => void run(`day${day.key}`, () => tripDayAction(tripId, "reopenDay", day.key)))} hitSlop={8}><Text style={[styles.back, !day.reopen.allowed && { opacity: 0.5 }]}>Reopen Day {day.number}</Text></Pressable>}
        </View>}
      </View>)}
      {flow.comp.has && !flow.comp.ended && <FlowButton label="End Trip Comp" step={flow.comp.end} busy={busy === "comp"} onPress={() => press(flow.comp.end, endComp, !flow.comp.started ? "Start the Trip Comp first." : "End every day first, then end the trip competition.")} />}
      {flow.comp.has && flow.comp.ended && <View style={styles.endedRow}>
        <Text style={styles.muted}>The trip competition is ended.</Text>
        {shown(flow.comp.reopen) && <Pressable accessibilityRole="button" onPress={() => press(flow.comp.reopen, reopenComp)} hitSlop={8}><Text style={[styles.back, !flow.comp.reopen.allowed && { opacity: 0.5 }]}>Reopen Trip Comp</Text></Pressable>}
      </View>}
      {/* Started by mistake, before anything else has been pressed: the server un-starts it. */}
      {flow.comp.has && flow.comp.started && !flow.comp.ended && !flow.days.some((d) => d.started) && <Pressable accessibilityRole="button" disabled={!!busy} onPress={reopenComp} hitSlop={8}><Text style={styles.back}>Undo Start Trip Comp</Text></Pressable>}
    </View>}
    {open && <RoundControlPage tripId={tripId} trip={trip} round={open} slot={slots.find((s) => s.key === open.key) ?? null} values={values} basis={basis} members={accepted} competitive={competitive}
      today={scoring} saveWith={saveWith} saveProblem={saveProblem} onOpenSelection={onOpenSelection} viewer={viewer}
      flow={openFlow} busy={busy} onTurnOn={() => turnOn(open.number)} onEnd={() => askEndRound(open.number)} onReopen={() => reopen(open.number)} onChanged={after}
      onSetupChanged={onSetupChanged} onClose={() => { setOpenKey(null); after(); }} />}
  </>;
}

/** One step of the timeline as a full-width button. Not ready = grey, and a tap says what to press first. */
function FlowButton({ label, step, busy, onPress }: { label: string; step: Step; busy: boolean; onPress: () => void }) {
  const styles = useTripColors() === defaultColors ? defaultStyles : modStyles;
  return <View style={!step.allowed && !busy ? styles.dim : null}><Button label={label} loading={busy} onPress={onPress} /></View>;
}

/**
 * One round's page in Trip Control (owner 2026-12-31, reshaped 2027-01-01): the round editor itself (TripRoundScreen).
 * Under the round's card: one button for the round's next step (Turn On Round n, then End Round n, then Reopen Round)
 * with the round's settings wheel beside it (rain / frost / other delay or Resume Play, Restart Round). Then the tabs
 * Tee Times · Matches · Comp. Tee Times and Comp are the editor's own tabs, so a tee time or a format is changed in one
 * place only; on Tee Times each player has a Scorecard button beside their name (their card; tap a hole to change it).
 * The course is set up in the ☰ Golf Schedule.
 */
function RoundControlPage({ onSetupChanged, tripId, trip, round, slot, values, basis, members, competitive, today, saveWith, saveProblem, onOpenSelection, flow, busy, onTurnOn, onEnd, onReopen, onChanged, onClose, viewer }: {
  viewer: { profileId: string; isOrganizer: boolean };
  tripId: string; trip: SavedGolfTrip; round: ScheduleRound; slot: ScheduleSlot | null; values: Record<string, unknown>; basis: SetupBasis; members: Member[]; competitive: boolean;
  today: TripRoundScoring | null; saveWith: (build: (latest: Record<string, unknown>) => Record<string, unknown> | null) => Promise<boolean>; saveProblem?: () => string | null;
  onOpenSelection?: (roundKey: string) => void;
  /** This round on the server's timeline: what stands, and which step (Turn On, End, Reopen) can be pressed and why not. Null = not read yet. */ flow: FlowRound | null;
  busy: string | null; onTurnOn: () => void; onEnd: () => void; onReopen: () => void; onChanged: () => void; onClose: () => void;
  /** The trip's settings were saved somewhere else (Group Rounds, Reopen Matches): read them again. */ onSetupChanged?: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [scoring, setScoring] = useState<TripRoundScoring | null | "loading" | "none">("loading");
  const [edited, setEdited] = useState<Edited[]>([]);
  const [player, setPlayer] = useState<Member | null>(null);
  const [attesters, setAttesters] = useState(false);
  const [grouping, setGrouping] = useState(false);
  const [mode, setMode] = useState<ScoringMode | null>(null);
  // The rounds GPS Scoring can cover (a finished 3D course, everyone on their own ball), for the Scoring Type drop-down.
  const gpsCovered = useGpsRounds(values, basis).map((r) => r.key);
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}`;
  const loadScoring = () => void apiRaw<{ ok?: boolean; scoring?: TripRoundScoring }>(`${path}/scoring?round=${round.number}`).then((r) => {
    setScoring(r.status === 200 && r.body?.scoring ? r.body.scoring : "none");
  });
  useEffect(() => {
    let live = true;
    void apiRaw<{ ok?: boolean; scoring?: TripRoundScoring }>(`${path}/scoring?round=${round.number}`).then((r) => {
      if (live) setScoring(r.status === 200 && r.body?.scoring ? r.body.scoring : "none");
    });
    void apiRaw<{ edits?: Edited[] }>(`${path}/scoring/organizer?round=${round.number}`).then((r) => { if (live) setEdited(r.body?.edits ?? []); });
    return () => { live = false; };
  }, [path, round.number]);
  const loaded = scoring !== "loading" && scoring !== "none" ? scoring : null;
  const done = !!flow?.ended;
  const on = !!flow?.turnedOn && !done;
  const out = flow?.players.filter((p) => p.state !== "submitted").map((p) => p.name) ?? [];
  const status = loaded?.delay ? `Play suspended: ${delayLabel(loaded.delay)}`
    : done ? "Ended. Its results are locked."
    : on && flow?.players.length ? (out.length ? `Live. Still out: ${out.join(", ")}.` : "All cards are in.") : "";
  // The round's next step, from the server's timeline: Turn On, then End Round, then Reopen Round. Not ready = grey, and
  // a tap says what to press first.
  const shown = (step: Step | undefined) => !!step && (step.allowed || !!step.why);
  const next: { label: string; step: Step; key: string; go: () => void; glass?: boolean } | null = !flow ? null
    : shown(flow.turnOn) ? { label: `Turn On Round ${round.number}`, step: flow.turnOn, key: `on${round.number}`, go: onTurnOn }
    : shown(flow.end) ? { label: `End Round ${round.number}`, step: flow.end, key: `end${round.number}`, go: onEnd }
    : shown(flow.reopen) ? { label: "Reopen Round", step: flow.reopen, key: `reopen${round.number}`, go: onReopen, glass: true }
    : null;
  // The Round Preview's Marking For card (owner 2027-01-01): on an Attesting round players see who they keep score for on
  // Start Round, so the preview shows it too. Once the pairs are made and I'm playing, it is my real one; before that a stand-in.
  const attestingRound = loaded ? loaded.attestationRequired !== false && mode !== "scorekeeper" && mode !== "individual" : mode === "attesting";
  const myAttestee = loaded?.groups.flatMap((g) => g.players).find((p) => p.attesterProfileId === viewer.profileId) ?? null;
  const previewAttesting = !attestingRound ? null : myAttestee
    ? { me: members.find((m) => m.profileId === viewer.profileId)?.displayName ?? null, marking: myAttestee.displayName }
    : { marking: "A player in your group" };
  // The round's next step, and its settings wheel beside it.
  const controls = <View style={styles.controlArea}>
    <View style={styles.controlRow}>
      <View style={[styles.flex, !!next && !next.step.allowed && styles.dim]}>
        {next ? <Button label={next.label} variant={next.glass ? "glass" : "primary"} loading={busy === next.key} onPress={() => { if (busy) return; if (next.step.allowed) next.go(); else if (next.step.why) showToast(next.step.why); }} />
          : <Button label={done ? `Round ${round.number} Is Ended` : on ? `Round ${round.number} Is On` : `Round ${round.number}`} disabled onPress={() => {}} />}
      </View>
      <LiveRoundSettings tripId={tripId} round={round.number} delay={loaded?.delay ?? null} started={on} onChanged={() => { loadScoring(); onChanged(); }} />
    </View>
    {!!status && <Text style={styles.statusLine}>{status}</Text>}
  </View>;
  // Owner 2027-01-02: a round whose format has matches (a team competition that isn't Counting Scores) has a Matches tab,
  // where its match selection is set (Selection Room or Manual). A Counting Scores round has no matches: its tee groups
  // are set on the Comp tab instead. Pairs trips keep their own matchups (Settings → Match Selection).
  const team = (values.localCompetitionType as { team?: string | null } | undefined)?.team ?? null;
  const roundComp = ((values.compFormats as Record<string, RoundCompSettings> | undefined)?.[round.key]) ?? defaultRoundComp(0);
  const counting = !!team && isCountingScores(roundComp);
  const write = (field: string, value: unknown) => saveWith(() => ({ [field]: value }));
  const matchesTab: RoundTab | null = !team || counting ? null : { id: "matches", label: "Matches", node: team === "Pairs"
    ? <RoundMatchesTab round={round} values={values} basis={basis} members={members} onOpenSelection={onOpenSelection} />
    : <View style={styles.tabBody}><RoundMatchSelection roundKey={round.key} values={values} write={write} saveWith={saveWith} basis={basis} trip={trip} readOnly={!viewer.isOrganizer}
        scoring={today} members={trip.members} onOpenRoom={onOpenSelection} onGroupRounds={() => setGrouping(true)} onReopened={() => { onSetupChanged?.(); onChanged(); }} /></View> };
  const tabs: RoundTab[] = [{ id: "tees", label: "Tee Times" }, ...(matchesTab ? [matchesTab] : []), { id: "comp", label: "Comp" }];
  // Group Rounds (the press, hold and slide screen): which rounds are picked together in one selection.
  const accepted = trip.members.filter((m) => m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted")).length;
  let groupRounds: { key: string; number: number; course: string; date?: string; box?: string | null; locked: boolean; format?: string }[] = [];
  if (grouping) {
    try {
      groupRounds = matchDraftRounds(values, selectionSourceRounds(trip), accepted).map((r) => ({ key: r.key, number: r.number, course: r.course, date: r.date, box: r.box ?? null,
        locked: !!(r.locked || (r as { live?: boolean }).live), format: r.format }));
    } catch { groupRounds = []; }
  }
  return <>
    <TripRoundScreen title={`ROUND ${round.number}`} tabs={tabs} aboveTabs={controls}
      previewAttesting={previewAttesting}
      teesTop={<RoundScoringType tripId={tripId} round={round.number} roundKey={round.key} covered={gpsCovered} gps={gpsCovered.includes(round.key) && gpsRoundOn(values, round.key)} saveWith={saveWith} onMode={setMode} />}
      attesting={attestingRound && loaded ? { pairs: attestPairs(loaded), onChange: viewer.isOrganizer ? () => setAttesters(true) : undefined } : null} onPlayerCard={(name) => setPlayer(members.find((m) => m.displayName === name) ?? null)}
      tripId={tripId} slot={slot} groupNames={round.groups.map((g) => g.players)}
      rundownFor={(n: number) => rundownFor(trip, values, basis, n)} values={values} basis={basis} writeMany={(patch) => saveWith(() => patch)} saveWith={saveWith} saveProblem={saveProblem}
      tripInfo={{ name: trip.trip.name, destination: trip.trip.destination ?? null, startDate: trip.trip.start_date, endDate: trip.trip.end_date }}
      compBottom={counting ? <RoundGroupPairing roundKey={round.key} values={values} write={write} saveWith={saveWith} disabled={!viewer.isOrganizer} /> : null}
      competitive={competitive} players={Number(values.playerTotal) || members.length} scoring={today} onClose={onClose} onSaved={() => { onChanged(); onClose(); }} />
    {grouping && <MatchGroupsSheet tripId={tripId} rounds={groupRounds} onClose={() => { setGrouping(false); onSetupChanged?.(); onChanged(); }} />}
    {/* Change who attests for who: the same editor as Trip Settings → Player Scoring, for this round only. */}
    {attesters && <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { setAttesters(false); loadScoring(); }}>
      <SafeAreaView style={styles.sheet} edges={["bottom"]}>
        <View style={styles.sheetTop}>
          <View style={styles.flex}><Text style={styles.sheetTitle} numberOfLines={1}>Attesting</Text><Text style={styles.sub} numberOfLines={1}>Round {round.number} · {courseDisplayName(round.course)}</Text></View>
          <SheetClose onPress={() => { setAttesters(false); loadScoring(); }} />
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <TripAttesterSettings tripId={tripId} profileId={viewer.profileId} rounds={[{ roundNumber: round.number, playDate: round.date || null, courseName: round.course }]} scoring={loaded} onChanged={() => { loadScoring(); onChanged(); }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>}
    {/* A player's card for this round, from their Scorecard button on Tee Times. */}
    {player && <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPlayer(null)}>
      <SafeAreaView style={styles.sheet} edges={["bottom"]}>
        <View style={styles.sheetTop}>
          <View style={styles.flex}>
            <Text style={styles.sheetTitle} numberOfLines={1}>{player.displayName}</Text>
            <Text style={styles.sub} numberOfLines={1}>Round {round.number} · {courseDisplayName(round.course)}</Text>
          </View>
          <SheetClose onPress={() => setPlayer(null)} />
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          {scoring === "loading" ? <ActivityIndicator color={colors.goldBright} style={{ marginTop: 24 }} />
            : <PlayerCard tripId={tripId} scoring={scoring === "none" ? null : scoring} profileId={player.profileId} edited={edited}
                onSaved={(next, hole) => { setScoring(next); setEdited((list) => [...list, { golferProfileId: player.profileId!, hole }]); }} />}
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}

/**
 * Scoring Type (owner 2027-01-01), at the top of a round's Tee Times tab in Trip Control: how this round is scored, in
 * one drop-down to save room. Golf context:
 * - Scorekeeper: one player in each group enters everyone's scores and submits.
 * - Individual: everyone enters and submits their own card.
 * - Attesting: everyone keeps their own card and one other player's; both must match to submit.
 * - GPS Scoring: Individual, and every shot is dropped on the map.
 * - GPS Scoring w/ Attesting: Attesting, and every shot is dropped on the map.
 * The way of scoring (first three) is saved for THIS round (it can change until scoring starts in the round). GPS is
 * saved for THIS round too (owner 2027-01-02, `gpsOnRounds`): one round can be the full 3D shots, the next just stats.
 * The GPS types only show on a round GPS can cover: a course with a finished 3D model, everyone playing their own ball.
 */
type ScoringType = "scorekeeper" | "individual" | "attesting" | "gps" | "gpsAttesting";
const SCORING_TYPES: { value: ScoringType; label: string; detail: string; mode: ScoringMode; gps: boolean }[] = [
  { value: "scorekeeper", label: "Scorekeeper", detail: "One player in each group enters everyone's scores", mode: "scorekeeper", gps: false },
  { value: "individual", label: "Individual", detail: "Everyone enters and submits their own card", mode: "individual", gps: false },
  { value: "attesting", label: "Attesting", detail: "Your card and one other player's; both must match", mode: "attesting", gps: false },
  { value: "gps", label: "GPS Scoring", detail: "Your own card, every shot dropped on the map", mode: "individual", gps: true },
  { value: "gpsAttesting", label: "GPS Scoring w/ Attesting", detail: "Attesting, with every shot dropped on the map", mode: "attesting", gps: true },
];
function RoundScoringType({ tripId, round, roundKey, covered, gps, saveWith, onMode }: { tripId: string; round: number; roundKey: string;
  /** The keys of the rounds GPS can cover. */ covered: string[]; /** This round has GPS Scoring, as saved. */ gps: boolean;
  /** Told how the round is scored, once read and whenever it changes (the Round Preview shows Marking For on an Attesting round). */ onMode?: (mode: ScoringMode) => void;
  saveWith: (build: (latest: Record<string, unknown>) => Record<string, unknown> | null) => Promise<boolean> }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [mode, setMode] = useState<ScoringMode | null>(null);
  const [gpsOn, setGpsOn] = useState(gps);
  useEffect(() => setGpsOn(gps), [gps]);
  const canGps = covered.includes(roundKey);
  const [installed, setInstalled] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const path = `/api/app/golf-trips/${encodeURIComponent(tripId)}/scorekeeping`;
  useEffect(() => {
    let live = true;
    void apiRaw<{ ok?: boolean; installed?: boolean; scorekeeping?: { mode?: unknown } | null }>(`${path}?round=${round}`).then((r) => {
      if (!live) return;
      if (r.status === 200 && r.body?.installed === false) { setInstalled(false); return; }
      const found = r.body?.scorekeeping?.mode;
      if (r.status === 200 && isScoringMode(found)) { setMode(found); onMode?.(found); }
    });
    return () => { live = false; };
  }, [path, round]);
  if (!installed) return null; // no per-round scoring type on this database: the old attesting switch decides
  const value = mode === null ? null : SCORING_TYPES.find((t) => t.mode === mode && t.gps === (mode === "scorekeeper" ? false : gpsOn))?.value ?? null;
  const pick = async (next: ScoringType) => {
    const type = SCORING_TYPES.find((t) => t.value === next);
    if (!type || busy) return;
    setBusy(true); setNote("");
    if (type.mode !== mode) {
      const r = await apiRaw<{ ok?: boolean; mode?: unknown; error?: string }>(path, { method: "POST", body: { action: "mode", round, mode: type.mode } });
      if (!(r.status >= 200 && r.status < 300 && r.body?.ok)) { setBusy(false); setNote(r.status === 0 ? "You're offline. Nothing changed." : r.body?.error || "Couldn't change the scoring type. Try again."); return; }
      setMode(type.mode); onMode?.(type.mode);
    }
    if (type.gps !== gpsOn) {
      const ok = await saveWith((latest) => gpsRoundValues(latest, covered, roundKey, type.gps));
      if (ok) setGpsOn(type.gps);
      else setNote("The scoring type saved, but GPS scoring couldn't be changed. Try again.");
    }
    setBusy(false);
  };
  return <View style={styles.scoringType}>
    <SelectField tone="dark" label="Scoring Type" value={value} placeholder={mode === null ? "Loading…" : "Choose"} options={SCORING_TYPES.filter((t) => canGps || !t.gps).map(({ value: v, label, detail }) => ({ value: v, label, detail }))} onChange={(v) => void pick(v)} />
    {!!note && <Text style={styles.muted} accessibilityLiveRegion="polite">{note}</Text>}
  </View>;
}

/**
 * Who attests for who, by player name, for the Tee Times tab's "Att." column (owner 2027-01-01). Golf context: in an
 * Attesting round every player keeps their own card AND one other player's in their group; a card can only be submitted
 * when the two agree. The pairs are made automatically with the round's playing groups (each player is attested by the
 * player before them in the group; nobody attests themselves; a lone player joins another group) and rebuild
 * themselves when the round's groups are saved, until the round starts. The organizer can change them until then.
 * Players see theirs on the Start Round screen ("You're scoring: you + Sam" / "Jake checks your card").
 */
function attestPairs(scoring: TripRoundScoring): Record<string, { attests: string | null; by: string | null }> {
  const players = scoring.groups.flatMap((g) => g.players);
  const nameOf = (id: string | null) => players.find((p) => p.profileId === id)?.displayName ?? null;
  return Object.fromEntries(players.map((p) => [p.displayName, { attests: players.find((x) => x.attesterProfileId === p.profileId)?.displayName ?? null, by: nameOf(p.attesterProfileId) }]));
}

/** Matches tab: who plays who this round, and the way to change it (its Match Selection room). */
function RoundMatchesTab({ round, values, basis, members, onOpenSelection }: { round: ScheduleRound; values: Record<string, unknown>; basis: SetupBasis; members: Member[]; onOpenSelection?: (roundKey: string) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  let matches: ReturnType<typeof tripRoundMatches> = [];
  try { matches = tripRoundMatches(values, basis, round.number, memberPlaceIds(members), true); } catch { matches = []; }
  const name = (id: string) => members.find((m) => m.profileId === id)?.displayName ?? "A player";
  return <View style={styles.tabBody}>
    {!matches.length ? <Text style={styles.muted}>No matches set for this round yet.</Text> : matches.map((m) => <View key={m.index} style={styles.group}>
      <Text style={styles.time}>Match {m.index + 1}</Text>
      <Text style={styles.playerText}>{m.a.map(name).join(" & ")}</Text>
      <Text style={styles.muted}>vs</Text>
      <Text style={styles.playerText}>{m.b.map(name).join(" & ")}</Text>
    </View>)}
    {onOpenSelection && <Button label={matches.length ? "Change Matches" : "Set Matches"} variant="glass" onPress={() => onOpenSelection(round.key)} />}
    <Text style={styles.muted}>How each match stands is on the trip's Golf tab.</Text>
  </View>;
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
  compBox: { gap: 8, paddingBottom: 12 },
  timeline: { gap: 14 },
  day: { gap: 10 },
  dayTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  dayLine: { height: StyleSheet.hairlineWidth, backgroundColor: colors.wizardLine, marginTop: -4 },
  endedRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  whoButton: { minWidth: 44, minHeight: 60, alignItems: "center", justifyContent: "center", gap: 2 },
  whoCount: { flexDirection: "row", alignItems: "center", gap: 4 },
  whoNumber: { minWidth: 16, fontFamily: fonts.bold, fontSize: 14 },
  tabBody: { paddingHorizontal: gutter, paddingTop: 12, gap: 12 },
  controlArea: { marginHorizontal: gutter, marginTop: 12, gap: 8 },
  attesting: { alignSelf: "stretch", marginHorizontal: gutter, marginTop: 8, paddingTop: 12, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  attestingHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  attestLine: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.cream },
  attestName: { fontFamily: fonts.semibold },
  scoringType: { alignSelf: "stretch", marginHorizontal: gutter, gap: 6, paddingBottom: 12 },
  controlRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  statusLine: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.cream },
  dim: { opacity: 0.45 },
  delayRow: { flexDirection: "row", gap: 8 },
  delayPill: { flex: 1, minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  sheetTopInline: { flexDirection: "row", alignItems: "center", gap: 12 },
  roundAction: { minWidth: 92, minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  roundActionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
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
