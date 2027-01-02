import { isPressFormat } from "@/lib/platform/tripPress";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SymbolView } from "expo-symbols";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { DRAFT_TRIP_ID } from "~/lib/draftTripServer.ts";
import { AppleStepper } from "~/components/AppleStepper.tsx";
import { teamWinOf } from "@/lib/platform/teamWin";
import { compLocks, newCompetitionPatch, type Rundown } from "@/lib/platform/competitionLock";
import { CompetitionRundown, rundownFor } from "./CompetitionRundown.tsx";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Alert, Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { acceptedMembers } from "@/lib/platform/golfTripMembers";
import { countByOf, stablefordMixError } from "@/lib/platform/countingScores";
import { COUNTING_SCORES, countOf, DEFAULT_COUNT, defaultRoundComp, isCountingScores, nassauPointsOf, playersForTeeSlots, ROUND_FORMATS, roundMatchCount, roundPointsAvailable, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { MAX_TRIP_PLAYERS, type SetupBasis } from "@/lib/platform/savedTripSetup";
import { teamDraftSize, teamDraftTeamCount, teamLetter } from "@/lib/platform/teamDraft";
import { removeFromTeamPatch, teamsAreSaved, withOrganizerCaptain } from "@/lib/platform/teamsSaved";
import { TEAM_COLORS, teamColor } from "@/lib/platform/teamColors";
import { TRIP_GAMES, tripGamesHidden } from "@/lib/platform/tripGames";
import { GROUP_MODES, groupModeOf, type GroupMode } from "@/lib/platform/matchDraft";
import { boxesFromLegacy, defaultBoxId, newBoxId, putBox, runningBoxIds, savedBoxes, startedBoxes, type BoxMethod, type MatchSelectionBox } from "@/lib/platform/matchSelectionBoxes";
import { roundCompParts, tripTeeSheet } from "@/lib/platform/tripTeeSheet";
import { roundDay } from "@/lib/platform/golfTab";
import { daysWithRoom } from "@/lib/platform/tripRoundSlots";
import { tripSchedule, type ScheduleSlot } from "@/lib/platform/tripScheduleView";
import { roundLocks } from "@/lib/platform/roundLocks";
import { groupStarted, type TripRoundScoring } from "@/lib/platform/tripScoring";
import { teeClock } from "@/lib/notifications/format";
import { apiRaw } from "~/lib/api.ts";
import { SheetClose } from "~/components/SheetClose.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";
import { useTripSettingsDetail } from "~/lib/tripSettingsDetail.ts";
import { TripRoundScreen } from "./TripRoundScreen.tsx";
import { ScheduleRoundList, ScheduleRoundBox } from "./TripGolfSchedule.tsx";
import { roundBoxInfo } from "@/lib/platform/roundBoxInfo";
import { FormatSlider } from "./FormatSlider.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { drawTeams } from "@/lib/platform/randomTeams";
import { GlassBacking, glassGoldTint } from "~/components/Glass.tsx";
import { GlassSegments } from "./GlassSegments.tsx";
import { SearchBar } from "~/components/Search.tsx";
import { AddDateTime, ClearDateTime } from "~/components/AddDateTime.tsx";
import { showToast } from "~/components/Toast.tsx";
import { Button } from "~/components/Button.tsx";
import { tripRoundMatches } from "@/lib/platform/tripRoundMatches";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";

type Write = (field: string, value: unknown) => Promise<boolean> | void;
type Props = { values: Record<string, unknown>; write: Write; basis: SetupBasis; trip: SavedGolfTrip; readOnly: boolean;
  /** Today's round's scoring groups (Start round: who has started); null = no round today. */
  scoring?: TripRoundScoring | null;
  /** Reload the trip after the organizer starts a group. */
  onReload?: () => void;
  /** Why the last save was refused, in the server's words (the round screen shows it). */
  saveProblem?: () => string | null;
  /** Golf Schedule: a round's Comp tab → Competition Settings (organizer). */
  onCompSettings?: () => void;
  /** Several settings in one save (the round screen). */
  writeMany?: (patch: Record<string, unknown>) => Promise<boolean>;
  /** Save now, built from the latest saved settings (one round's format, owner 2026-12-01). */
  saveWith?: (build: (latest: Record<string, unknown>) => Record<string, unknown> | null) => Promise<boolean>;
  onDraftSwitchConfirmed?: (confirmed: boolean) => void };
const pad = (n: number) => String(n).padStart(2, "0");
/** Round numbers the organizer has turned on (Round Moments): the competition lock reads them (Step 5d). */
const turnedOnRounds = (trip: SavedGolfTrip) => trip.rounds.filter((r) => !!r.turnedOnAt).map((r) => r.roundNumber);
const isoDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const timeLabel = (t: string) => { const [h, m] = t.split(":").map(Number); return Number.isFinite(h) ? `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}` : t; };
const setNums = (value: unknown, fallback: number[]): number[] => value && typeof value === "object" && Array.isArray((value as { $set?: unknown }).$set) ? (value as { $set: number[] }).$set : fallback;
/** Start round (spec "Start round"): what's locked for a round now (roundLocks: a group starting locks it, not the date). */
const locksOf = (slot: ScheduleSlot, values: Record<string, unknown>, scoring: TripRoundScoring | null | undefined) =>
  roundLocks(slot, todayIso(), scoring ?? null, values.unlockedRounds as Record<string, boolean> | undefined);

/**
 * Trip Settings → the setup editors in the app (project_specs.md Golf Trips part 2g slice 2): Golf Schedule, Games,
 * Individual / Team Competition, Skins, Match Selection and the trip's basics. Every change is one saved setting through
 * useTripSetup (latest settings + revision; the server checks each setting with the website's own rules), keyed exactly
 * like the website (rounds by "golfDay-slot", players by their place in the trip's accepted list).
 */
export function GolfSchedule({ values, write, writeMany, basis, trip, readOnly, scoring, onReload }: Props) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const view = tripSchedule(values, basis);
  // A round's course, tees, pars and the rest: the same round screen as ☰ Golf Schedule (spec "Golf Schedule — Add Round").
  const [picking, setPicking] = useState<ScheduleSlot | null>(null);
  const lct = values.localCompetitionType as { individual?: unknown; team?: unknown } | undefined;
  const competitive = !!(lct && (lct.individual || lct.team));
  const counts = (values.roundsPerDay as Record<string, number> | undefined) ?? Object.fromEntries(view.days.map((d) => [d.index, d.count]));
  const setTimes = (slot: ScheduleSlot, times: string[]) => write("teeTimes", { ...(values.teeTimes as object ?? {}), [slot.key]: times });
  return <>
    <Box title="Golf days">
      <Toggle label="Golf on arrival day" value={view.golfOnArrival} disabled={readOnly} onChange={(v) => write("golfOnArrival", v)} />
      <Toggle label="Golf on departure day" value={view.golfOnDeparture} disabled={readOnly} onChange={(v) => write("golfOnDeparture", v)} />
    </Box>
    {view.days.length === 0 && <Text style={styles.muted}>No golf days yet. Set the trip dates first.</Text>}
    {picking && writeMany && <TripRoundScreen rundownFor={(round: number) => rundownFor(trip, values, basis, round)} tripId={trip.trip.id} tripInfo={{ name: trip.trip.name, destination: trip.trip.destination ?? null, startDate: trip.trip.start_date, endDate: trip.trip.end_date }} slot={picking} values={values} basis={basis} writeMany={writeMany} competitive={competitive}
      players={acceptedMembers(trip.members).length} scoring={scoring ?? null} onClose={() => setPicking(null)} onSaved={() => { setPicking(null); onReload?.(); }} />}
    {view.days.map((day) => <Box key={day.index} title={`Golf Day ${day.index + 1} · ${isoDay(day.date)}`}>
      <Stepper label="Rounds" value={day.count} min={0} max={2} disabled={readOnly || day.slots.some((slot) => locksOf(slot, values, scoring).round) || day.date < todayIso()}
        onChange={(n) => write("roundsPerDay", { ...counts, [day.index]: n })} />
      {day.slots.map((slot) => {
        const locks = locksOf(slot, values, scoring);
        const locked = readOnly || locks.round;
        const today = scoring && slot.date === todayIso() && scoring.roundNumber === slot.number ? scoring : null;
        return <View key={slot.key} style={styles.item}>
          <Text style={styles.itemTitle}>Round {slot.number}</Text>
          <Pressable accessibilityRole="button" accessibilityHint="Change this round's course, tees, pars and more" disabled={locked || !writeMany} onPress={() => setPicking(slot)}>
            <Text style={[styles.value, locked && styles.dim]}>{courseDisplayName(slot.course)}</Text>
            {!locked && <Text style={styles.muted}>{slot.course === "Course TBD" ? "Tap to pick the course" : "Tap to change the course"}</Text>}
          </Pressable>
          <Text style={styles.label}>Tee times</Text>
          {slot.teeTimes.map((t, i) => <View key={i} style={styles.row}>
            <TimeField label={`Group ${i + 1}`} value={t} disabled={readOnly || locks.tee(i)} onChange={(v) => setTimes(slot, slot.teeTimes.map((x, j) => j === i ? v : x))} />
            {!locked && !locks.tee(i) && <Small label="Remove" onPress={() => setTimes(slot, slot.teeTimes.filter((_, j) => j !== i))} />}
          </View>)}
          {!locked && slot.teeTimes.length < 16 && <Small label="+ Add tee time" onPress={() => setTimes(slot, [...slot.teeTimes, slot.teeTimes.at(-1) ? bump(slot.teeTimes.at(-1)!) : "08:00"])} />}
          {locks.reason && <Text style={styles.muted}>{locks.reason}</Text>}
          {!readOnly && locks.lockable && <RoundUnlock unlocked={locks.unlocked} round={slot.number}
            onChange={(open) => write("unlockedRounds", { ...(values.unlockedRounds as object ?? {}), [slot.key]: open })} />}
          {today && <StartGroups tripId={trip.trip.id} scoring={today} organizer={!readOnly} onStarted={onReload} rundownFor={(round) => rundownFor(trip, values, basis, round)} />}
        </View>;
      })}
    </Box>)}
  </>;
}
/** "Unlock to edit" (with a warning first) / "Lock again": the organizer's override for a started or played round. */
export function RoundUnlock({ unlocked, round, onChange }: { unlocked: boolean; round: number; onChange: (open: boolean) => void }) {
  if (unlocked) return <Small label="Lock again" onPress={() => onChange(false)} />;
  return <Small label="Unlock to edit" onPress={() => Alert.alert(`Unlock Round ${round}?`,
    "A group has already started (or it's been played). Changing the course, format or skins now can change scores and results that are already in. The round stays unlocked until you tap Lock again.",
    [{ text: "Cancel", style: "cancel" }, { text: "Unlock round", style: "destructive", onPress: () => onChange(true) }])} />;
}

/**
 * Today's groups (Round Moments Step 2, owner 2026-12-17): the organizer turns the round on for everyone ("Turn on
 * Round 2"); each player then presses Start. A group shows Started (when, by whom) once all but one pressed, otherwise
 * how many have pressed. A database without turn-on (turnedOnAt absent) keeps the old per-group Start.
 */
export function StartGroups({ tripId, scoring, organizer, onStarted, rundownFor: gate }: { tripId: string; scoring: TripRoundScoring; organizer: boolean; onStarted?: () => void;
  /** The competition rundown to show first when turning this round on locks the competition (Step 5d); null = none. */
  rundownFor?: (round: number) => Rundown | null }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [busy, setBusy] = useState<string | null>(null);
  const [rundown, setRundown] = useState<Rundown | null>(null);
  const names = (id: string | null | undefined) => scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === id)?.displayName ?? "the organizer";
  const start = async (body: Record<string, unknown>, key: string) => {
    setBusy(key);
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/start`, { method: "POST", body });
    setBusy(null);
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) onStarted?.();
    else showToast(`Couldn't start it. ${reply.body?.error || "Try again."}`);
  };
  const groups = [...scoring.groups].sort((a, b) => (a.teeIndex ?? a.groupNumber) - (b.teeIndex ?? b.groupNumber));
  const anyLeft = groups.some((g) => !groupStarted(g));
  const moments = scoring.turnedOnAt !== undefined;
  const on = scoring.turnedOnAt ? new Date(scoring.turnedOnAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : null;
  return <View style={{ gap: 8 }}>
    <Text style={styles.label}>Groups today</Text>
    {moments && (on ? <Text style={styles.muted}>{`Round ${scoring.roundNumber} turned on at ${on}. Players press Start themselves.`}</Text>
      : organizer ? <Small label={busy === "on" ? "Turning on…" : `Turn on Round ${scoring.roundNumber}`} onPress={() => {
        if (busy) return;
        const first = gate?.(scoring.roundNumber) ?? null;
        if (first) setRundown(first); else void start({ roundNumber: scoring.roundNumber, turnOn: true }, "on");
      }} />
      : <Text style={styles.muted}>Waiting for the organizer to turn this round on.</Text>)}
    {groups.map((g) => {
      const started = groupStarted(g);
      const at = g.startedAt ? new Date(g.startedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";
      const pressed = g.players.filter((p) => p.startedAt).length;
      return <View key={g.id} style={[styles.row, { justifyContent: "space-between" }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.value}>Group {(g.teeIndex ?? g.groupNumber - 1) + 1}{g.teeAt ? `, ${teeClock(g.teeAt)}` : ""}</Text>
          <Text style={styles.muted} numberOfLines={2}>{g.players.map((p) => p.displayName).join(", ")}</Text>
        </View>
        {started ? <Text style={styles.muted}>{g.startedAt ? `Started ${at} by ${names(g.startedBy)}` : "Started"}</Text>
          : moments ? <Text style={styles.muted}>{`${pressed} of ${g.players.length} pressed Start`}</Text>
          : organizer ? <Small label={busy === g.id ? "Starting…" : "Start group"} onPress={() => { if (!busy) void start({ groupId: g.id }, g.id); }} />
          : <Text style={styles.muted}>Not started</Text>}
      </View>;
    })}
    {rundown && <CompetitionRundown rundown={rundown} round={scoring.roundNumber} onBack={() => setRundown(null)}
      onStart={() => { setRundown(null); void start({ roundNumber: scoring.roundNumber, turnOn: true }, "on"); }} />}
    {!moments && organizer && anyLeft && groups.length > 1 && <Small label={busy === "all" ? "Starting…" : "Start all groups"} onPress={() => { if (!busy) void start({ roundNumber: scoring.roundNumber, all: true }, "all"); }} />}
  </View>;
}

const bump = (t: string) => { const [h, m] = t.split(":").map(Number); const total = Math.min(23 * 60 + 50, h * 60 + m + 10); return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`; };

/** A round's competition settings by slot key (null when left out of the competition or not set). */
const roundCompOf = (values: Record<string, unknown>, key: string | undefined) => !key || (values.compRounds as Record<string, boolean> | undefined)?.[key] === false ? null
  : (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[key] ?? null;

export function Games({ values, write, basis, readOnly }: Props) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const view = tripSchedule(values, basis);
  const [round, setRound] = useState(view.slots[0]?.number ?? 1);
  const games = (values.gameRounds as Record<string, string[]> | undefined) ?? {};
  if (!view.slots.length) return <Text style={styles.muted}>Add rounds in Golf Schedule first.</Text>;
  const list = games[round] ?? [];
  return <>
    <Chips items={view.slots.map((s) => [s.number, `Round ${s.number}${games[s.number]?.length ? ` · ${games[s.number].length}` : ""}`] as [number, string])} value={round} onChange={setRound} />
    <Box title={`Round ${round} games`}>
      <Text style={styles.muted}>Games switched on here show up for every group on that round, ready to play.</Text>
      {/* Games that clash with this round's competition are left out (owner 2026-12-10); ones already on stay. */}
      {TRIP_GAMES.filter((def) => list.includes(def.id) || !tripGamesHidden(roundCompOf(values, view.slots.find((s) => s.number === round)?.key)).includes(def.id)).map((def) => {
        const on = list.includes(def.id);
        return <Toggle key={def.id} label={def.name} note={`${def.players.join(" / ")} players · ${def.blurb}`} value={on} disabled={readOnly}
          onChange={() => write("gameRounds", { ...games, [round]: on ? list.filter((id) => id !== def.id) : [...list, def.id] })} />;
      })}
    </Box>
  </>;
}

export function Competition({ values, write, saveWith, basis, trip, readOnly, scoring, kind }: Props & { kind: "individual" | "team" }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const types = (values.localCompetitionType as { individual: string | null; team: string | null } | undefined) ?? { individual: null, team: null };
  const players = acceptedMembers(trip.members);
  const total = Number(values.playerTotal) || players.length;
  const teamSize = Math.max(1, Math.floor(total / 2));
  // Owner rule 2026-12-16: a trip that adds strokes across rounds can't have Stableford-counted rounds.
  const setWinBy = (value: string) => {
    if (stablefordMixError({ ...values, teamWinBy: value })) {
      showToast("Some rounds count Stableford. Change them to count Strokes so the trip can add up strokes.");
      return;
    }
    void write("teamWinBy", value);
  };
  const current = types[kind];
  // The competition lock (Round Moments Step 5d): after its first counting round is turned on, how it's won is locked and
  // switching the type starts a new competition (every round already turned on leaves it), after a warning.
  const turned = turnedOnRounds(trip);
  const locked = compLocks(values, basis, turned)[kind];
  const pickType = (value: string | null) => {
    if (!locked) return void write("localCompetitionType", { ...types, [kind]: value });
    Alert.alert("Start a new competition?", `The ${kind === "team" ? "team" : "individual"} competition has started. Switching it cancels this competition and starts a new one: the rounds already played stop counting for it (their scores stay for stats).`, [
      { text: "Go back", style: "cancel" },
      { text: "Start new competition", style: "destructive", onPress: () => {
        if (saveWith) return void saveWith((latest) => newCompetitionPatch(latest, basis, turned, kind, value));
        // One field at a time: rounds out of the competition first (that unlocks it), then the new type.
        const patch = newCompetitionPatch(values, basis, turned, kind, value);
        void (async () => { await write("compRounds", patch.compRounds); await write("localCompetitionType", patch.localCompetitionType); })();
      } },
    ]);
  };
  return <>
    {locked && !readOnly && <Text style={styles.muted}>{`The competition has started, so ${kind === "team" ? "its type, teams and how it's won are" : "its format is"} locked. Switching the format starts a new competition.`}</Text>}
    {kind === "team" ? <View style={styles.teamCompetition}>
      {/* iPhone Settings-style lists (owner 2026-12-16: cleaner, no boxes); saved values unchanged. */}
      <PickList boxes title="Format" disabled={readOnly} value={current} explain={TEAM_FORMAT_WORDS}
        items={[["2 Teams", "Teams"], ["Pairs", "Pairs"], ["3-Ball", "3-Ball"], ["4-Ball", "4-Ball"]]}
        onPick={(value) => pickType(value)} />
      {current && <>
        <PickList boxes title="Scoring" disabled={readOnly || locked} explain={TEAM_SCORING_WORDS} value={teamWinOf(values).by === "points" ? "points" : "strokes"}
          items={[["points", "Points per match"], ["strokes", "Total strokes"]]}
          onPick={(value) => {
            const by = teamWinOf(values).by;
            if (value === "points" ? by !== "points" : by === "points") setWinBy(value);
          }} />
        <TieBreaker field="teamTieBreaker" values={values} write={write} disabled={readOnly} />
        {/* Pairs: a pair's score is already its best ball (or one team ball), so there's nothing to drop. */}
        {teamWinOf(values).by !== "points" && current !== "Pairs" && <PickList boxes title="Scores that count" disabled={readOnly || locked} value={teamWinOf(values).by}
          items={[["strokes", "Everyone counts"], ["counting", "Drop each round"], ["players", "Drop for the trip"]]}
          onPick={setWinBy}>
          {(teamWinOf(values).by === "counting" || teamWinOf(values).by === "players") && <View style={styles.pickStepper}><Stepper small
            label={teamWinOf(values).by === "players" ? "Drop for the trip" : "Drop each round"}
            value={Math.max(0, teamSize - Math.min(teamSize, teamWinOf(values).count))} min={0} max={Math.max(0, teamSize - 1)}
            disabled={readOnly || locked} onChange={(drop) => write("teamWinCount", Math.max(1, teamSize - drop))} /></View>}
        </PickList>}
      </>}
    </View> : <View style={styles.teamCompetition}>
      {/* Indi: the format only, two boxes; rounds are set later (owner 2026-12-16). On / off is the Indi Comp card. */}
      <PickList boxes title="Format" disabled={readOnly} value={current} explain={INDI_FORMAT_WORDS}
        items={[["Stroke Play", "Stroke Play"], ["Stableford", "Stableford"]]}
        onPick={(value) => pickType(value)} />
      {current && <TieBreaker field="indiTieBreaker" values={values} write={write} disabled={readOnly} />}
    </View>}
  </>;
}

/**
 * Tie breaker (owner 2027-01-02, lib/platform/tripFinal.ts teamTieResult): Team Settings (under Scoring) and Indi
 * Settings (under Format). Two choices only:
 * - Retain (teams only): the organizer picks which team retains, in a second row. It is saved by the team's place, so a
 *   renamed team still retains. On a tie that team keeps the cup (the scores still count as a tie for Predict).
 * - Manual: at End Trip Comp, if it's level, the organizer picks who won or says it's a tie.
 * The older choices (Playoff, Scorecard, Finish tied) read as Manual. Never picked = Manual.
 */
/** What each choice means, for the "i" pop-ups in Team / Indi Settings (owner 2026-12-31), by the choice's saved value. */
const TEAM_FORMAT_WORDS: Record<string, string> = {
  "2 Teams": "Everyone is split into two teams that play each other for the whole trip.",
  Pairs: "Teams of two. Every pair plays against all the other pairs.",
  "3-Ball": "Teams of three. Every team plays against all the other teams.",
  "4-Ball": "Teams of four. Every team plays against all the other teams.",
};
const TEAM_SCORING_WORDS: Record<string, string> = {
  points: "Each match is worth points. The team with the most points at the end of the trip wins.",
  strokes: "Every stroke counts. The team with the fewest total strokes at the end of the trip wins.",
};
const INDI_FORMAT_WORDS: Record<string, string> = {
  "Stroke Play": "Count every stroke. The lowest total for the trip wins.",
  Stableford: "Each hole earns points for your score against par. The most points for the trip wins.",
};
const TIE_WORDS: Record<string, string> = {
  retain: "On a tie, the team you pick below keeps the cup. Predict still counts it as a tie.",
  manual: "On a tie, you pick who won when you end the trip comp (settle it any way you like), or say it's a tie.",
};
function TieBreaker({ field, values, write, disabled }: { field: "teamTieBreaker" | "indiTieBreaker"; values: Record<string, unknown>; write: Props["write"]; disabled: boolean }) {
  const items: [string, string][] = [...(field === "teamTieBreaker" ? [["retain", "Retain"] as [string, string]] : []), ["manual", "Manual"]];
  const value = field === "teamTieBreaker" && values[field] === "retain" ? "retain" : "manual";
  const names = Array.isArray(values.teamNames) ? values.teamNames : [];
  const teams: [string, string][] = [0, 1].map((i) => [String(i), typeof names[i] === "string" && names[i].trim() ? names[i].trim() : `Team ${i + 1}`]);
  const retains = values.teamRetains === 0 || values.teamRetains === 1 ? String(values.teamRetains) : "";
  // Owner 2026-12-31: no line under the choices; the little "i" next to the title opens what each one means.
  return <>
    <PickList boxes title="Tie breaker" disabled={disabled} value={value} items={items} explain={TIE_WORDS}
      onPick={(next) => { if (next !== value) void write(field, next); }} />
    {value === "retain" && <PickList boxes title="Who retains" disabled={disabled} value={retains} items={teams}
      onPick={(next) => { if (next !== retains) void write("teamRetains", Number(next)); }} />}
  </>;
}

/** Competition → Specific → Teams (owner 2026-11-30): team names + who's on each team, moved out of Team Comp. Needs a team competition. */
export function TeamsEditor({ values, write, saveWith, trip, readOnly, onDraftSwitchConfirmed, basis, teamsArea }: Props & {
  /** 2 Teams (owner 2026-12-31): Trip Home's Teams area, worked on here. It replaces the team names boxes and the player slots. */
  teamsArea?: React.ReactNode }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const team = (values.localCompetitionType as { team?: string | null } | undefined)?.team ?? null;
  if (!team) return <Box title="Teams"><Text style={styles.muted}>Turn on Team Comp (Competition → Overview) first. Then set the teams here.</Text></Box>;
  // Owner 2026-12-09: a running match selection locks the teams (the server refuses the change too); Reset unlocks them.
  const selectionRunning = runningBoxIds(values).length > 0;
  // The competition lock (Round Moments Step 5d): once its first counting round is turned on, the teams can't change.
  const compLocked = compLocks(values, basis, turnedOnRounds(trip)).team;
  const area = team === "2 Teams" ? teamsArea : undefined;
  return <>
    {!area && <TeamNames values={values} write={write} trip={trip} readOnly={readOnly || selectionRunning || compLocked || (values.teamSelection === "Manual" && teamsAreSaved(values))} teamType={team} />}
    {compLocked && !readOnly && <Text style={styles.muted}>The competition has started, so players, team names and colors are locked.</Text>}
    {!compLocked && !selectionRunning && !readOnly && values.teamSelection === "Manual" && teamsAreSaved(values) && <Text style={styles.muted}>Unlock Teams to change players, team names or colors.</Text>}
    {selectionRunning && !readOnly && !compLocked && <Text style={styles.muted}>A match selection is running, so the teams are locked. Reset it in the Selection Room to change the teams.</Text>}
    <Teams values={values} write={write} saveWith={saveWith} trip={trip} readOnly={readOnly || selectionRunning || compLocked} teamType={team} onDraftSwitchConfirmed={onDraftSwitchConfirmed} area={area} />
  </>;
}

/**
 * One round's format (owner 2026-12-01): edits stay in this box until its Save, which saves only this round.
 * "None" (left of Singles) = the round isn't in the competition; the other rows hide.
 */
/** Pairs rounds: the two-player formats. */
export const PAIR_FORMATS = ["Fourball", "Alternate Shot", "Chapman", "Scramble", "Shamble", "Press Fourball"];

function NassauPointSteppers({ draft, set, disabled }: { draft: RoundCompSettings; set: (part: Partial<RoundCompSettings>) => void; disabled: boolean }) {
  const points = nassauPointsOf(draft);
  const update = (index: number, value: number) => set({ nassauPoints: points.map((point, i) => i === index ? value : point) as RoundCompSettings["nassauPoints"] });
  return <View style={{ gap: 2 }}>
    <Stepper small label="Front 9" value={points[0]} min={0} max={10} step={0.5} disabled={disabled} onChange={(value) => update(0, value)} />
    <Stepper small label="Back 9" value={points[1]} min={0} max={10} step={0.5} disabled={disabled} onChange={(value) => update(1, value)} />
    <Stepper small label="Total" value={points[2]} min={0} max={10} step={0.5} disabled={disabled} onChange={(value) => update(2, value)} />
  </View>;
}

export function RoundFormat({ value, inComp, onSave, disabled, competition = true, times, locks, onUnlock, roundNumber = 0, formats, hideHeadings = false, headings, dense = false, nassauFirst = false, liquidGlassSelectors = false, stablefordBlocked = null, onChange, hideSave = false, autoSave = false }: { value: RoundCompSettings; inComp: boolean;
  /** Heading words (owner 2026-12-16, round Comp tab: Match Format, Match Decided By, Handicapped?), with more space between. */
  headings?: { format: string; matchType: string; scoring: string };
  /** The round page's Comp tab (owner 2026-12-16): every edit goes up and the round's own Save saves it, so this box shows no Save (`hideSave`). */
  onChange?: (draft: RoundCompSettings, inComp: boolean) => void; hideSave?: boolean;
  /** Trip builder (owner 2026-12-16): no Save button; closing the box or leaving the page saves it. */
  autoSave?: boolean;
  /** Counting Scores' "Count by Stableford" is refused with this note (the trip adds strokes across rounds, owner rule 2026-12-16). */
  stablefordBlocked?: string | null;
  /** `times` null = this box doesn't edit tee times (they live on the Tee Sheet tab), so the save leaves them alone. */
  onSave: (v: RoundCompSettings, inComp: boolean, times: string[] | null) => Promise<boolean>; disabled: boolean; competition?: boolean; times?: string[]; locks?: ReturnType<typeof locksOf>; onUnlock?: (open: boolean) => void; roundNumber?: number; formats?: string[]; hideHeadings?: boolean; dense?: boolean; nassauFirst?: boolean; liquidGlassSelectors?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [draft, setDraft] = useState(value);
  const [on, setOn] = useState(inComp);
  const [busy, setBusy] = useState(false);
  const [timeDraft, setTimeDraft] = useState(times ?? []);
  const set = (part: Partial<RoundCompSettings>) => setDraft((d) => ({ ...d, ...part }));
  const reported = useRef(false);
  useEffect(() => { if (reported.current) onChange?.(draft, on); reported.current = true; }, [draft, on]); // eslint-disable-line react-hooks/exhaustive-deps
  const changed = (competition && (on !== inComp || (on && JSON.stringify(draft) !== JSON.stringify(value)))) || JSON.stringify(timeDraft) !== JSON.stringify(times ?? []);
  // Trip builder: save whatever changed when the box closes or the page is left (no confirm, no Save button).
  const latest = useRef({ changed, draft, on, timeDraft });
  latest.current = { changed, draft, on, timeDraft };
  useEffect(() => () => {
    const l = latest.current;
    if (autoSave && l.changed && !disabled) void onSave(l.draft, l.on, times ? l.timeDraft : null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const nassauControl = liquidGlassSelectors ? <View style={styles.roundGlassToggle}>
    <Text style={styles.value}>Nassau</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="What is Nassau?" hitSlop={10} style={styles.info}
      onPress={() => showToast("Nassau: the front 9, the back 9 and the overall match each pay.")}><Text style={styles.infoText}>i</Text></Pressable>
    <GlassSegments small role="radio" label="Nassau" items={[{ id: "Off", text: "Off" }, { id: "On", text: "On" }]} value={draft.nassau ? "On" : "Off"} disabled={disabled}
      onPress={(value) => { const nassau = value === "On"; set({ nassau, ...(nassau && !draft.nassauPoints ? { nassauPoints: nassauPointsOf(draft) } : {}) }); }} style={styles.roundGlassSwitch} />
  </View> : <View style={[styles.toggle, disabled && styles.dim]}>
    <Text style={styles.value}>Nassau</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="What is Nassau?" hitSlop={10} style={styles.info}
      onPress={() => showToast("Nassau: the front 9, the back 9 and the overall match each pay.")}><Text style={styles.infoText}>i</Text></Pressable>
    <View style={{ flex: 1 }} />
    <Switch value={draft.nassau} onValueChange={(nassau) => set({ nassau, ...(nassau && !draft.nassauPoints ? { nassauPoints: nassauPointsOf(draft) } : {}) })} disabled={disabled} trackColor={{ true: colors.goldBright }} accessibilityLabel="Nassau" />
  </View>;
  const save = async () => {
    if (!changed || busy) return;
    if (competition && inComp && !on) {
      const ok = await new Promise<boolean>((done) => Alert.alert("Take this round out of the competition?", "Its format settings are cleared.", [
        { text: "Keep", style: "cancel", onPress: () => done(false) }, { text: "Take out", style: "destructive", onPress: () => done(true) }]));
      if (!ok) return;
    }
    setBusy(true);
    const ok = await onSave(draft, on, times ? timeDraft : null);
    setBusy(false);
    if (!ok) showToast("Couldn't save this round. Check your connection and try again.");
  };
  const spaced = headings ? styles.spacedLabel : null;
  return <View style={{ gap: headings ? 8 : dense ? 2 : 6 }}>
    {competition && <>{!hideHeadings && <Text style={[styles.label, dense && styles.denseLabel, spaced]}>{headings?.format ?? "Format"}</Text>}
    <FormatSlider compact liquidGlass={liquidGlassSelectors} options={["None", ...(formats ?? ROUND_FORMATS.map((f) => f.name))]} value={on ? draft.format : "None"} disabled={disabled}
      onChange={(format) => {
        if (format === "None") { setOn(false); return; }
        setOn(true);
        // Counting Scores (owner 2026-12-08): no matches; everyone plays and the best `count` scores count.
        if (format === COUNTING_SCORES) set({ format: COUNTING_SCORES, matchType: "Stroke Play", nassau: false, pointsPerMatch: 1, count: draft.count ?? DEFAULT_COUNT }); // always 1 point
        // Balata Press (owner 2026-12-17): always match play, scored Gross or Net (Both would need two sets of choices).
        else if (isPressFormat(format)) { const { count: _count, countBy: _countBy, ...rest } = draft; setDraft({ ...rest, format: format as RoundCompSettings["format"], matchType: "Match Play", scoring: draft.scoring === "Gross" ? "Gross" : "Net" }); }
        else { const { count: _count, countBy: _countBy, ...rest } = draft; setDraft({ ...rest, format: format as RoundCompSettings["format"], matchType: draft.format === COUNTING_SCORES ? "Match Play" : draft.matchType }); }
      }} />
    {on && isCountingScores(draft) && <>
      {!hideHeadings && <Text style={[styles.label, dense && styles.denseLabel, spaced]}>{headings?.scoring ?? "Scoring"}</Text>}
      {liquidGlassSelectors ? <GlassSegments role="radio" label="Scoring" items={["Gross", "Net", "Both"].map((id) => ({ id, text: id }))} value={draft.scoring} disabled={disabled} onPress={(scoring) => set({ scoring: scoring as RoundCompSettings["scoring"] })} style={styles.roundGlassSegments} />
        : <FormatSlider compact label="Scoring" options={["Gross", "Net", "Both"]} value={draft.scoring} disabled={disabled} onChange={(scoring) => set({ scoring: scoring as RoundCompSettings["scoring"] })} />}
      <Stepper small label="Count" value={countOf(draft)} min={1} max={MAX_TRIP_PLAYERS} step={1} disabled={disabled} onChange={(count) => set({ count })} />
      {/* Count by (owner 2026-12-16): each team's best stroke totals (lowest wins) or best Stableford points (most wins). */}
      {!hideHeadings && <Text style={[styles.label, dense && styles.denseLabel]}>Count by</Text>}
      <GlassSegments role="radio" label="Count by" items={[{ id: "strokes", text: "Strokes" }, { id: "stableford", text: "Stableford" }]} value={countByOf(draft)} disabled={disabled}
        onPress={(by) => {
          if (by === "stableford" && stablefordBlocked) { showToast(`Can't count Stableford here. ${stablefordBlocked}`); return; }
          if (by === "stableford") set({ countBy: "stableford" });
          else { const { countBy: _countBy, ...rest } = draft; setDraft(rest); }
        }} style={styles.roundGlassSegments} />
    </>}
    {on && !isCountingScores(draft) && <>
      {!isPressFormat(draft.format) && <>{!hideHeadings && <Text style={[styles.label, dense && styles.denseLabel, spaced]}>{headings?.matchType ?? "Match type"}</Text>}
      {liquidGlassSelectors ? <GlassSegments role="radio" label="Match type" items={["Match Play", "Stroke Play"].map((id) => ({ id, text: id }))} value={draft.matchType} disabled={disabled} onPress={(matchType) => set({ matchType: matchType as RoundCompSettings["matchType"] })} style={styles.roundGlassSegments} />
        : <FormatSlider compact label="Match type" options={["Match Play", "Stroke Play"]} value={draft.matchType} disabled={disabled} onChange={(matchType) => set({ matchType: matchType as RoundCompSettings["matchType"] })} />}</>}
      {!hideHeadings && <Text style={[styles.label, dense && styles.denseLabel, spaced]}>{headings?.scoring ?? "Scoring"}</Text>}
      {liquidGlassSelectors ? <GlassSegments role="radio" label="Scoring" items={(isPressFormat(draft.format) ? ["Gross", "Net"] : ["Gross", "Net", "Both"]).map((id) => ({ id, text: id }))} value={draft.scoring} disabled={disabled} onPress={(scoring) => set({ scoring: scoring as RoundCompSettings["scoring"] })} style={styles.roundGlassSegments} />
        : <FormatSlider compact label="Scoring" options={isPressFormat(draft.format) ? ["Gross", "Net"] : ["Gross", "Net", "Both"]} value={draft.scoring} disabled={disabled} onChange={(scoring) => set({ scoring: scoring as RoundCompSettings["scoring"] })} />}
      {nassauFirst ? <>{nassauControl}{draft.nassau ? <NassauPointSteppers draft={draft} set={set} disabled={disabled} /> : <Stepper small label="Points per match" value={draft.pointsPerMatch} min={0} max={10} step={0.5} disabled={disabled} onChange={(pointsPerMatch) => set({ pointsPerMatch })} />}</>
        : <><Stepper small label="Points per match" value={draft.pointsPerMatch} min={0} max={10} step={0.5} disabled={disabled} onChange={(pointsPerMatch) => set({ pointsPerMatch })} />{nassauControl}{draft.nassau && <NassauPointSteppers draft={draft} set={set} disabled={disabled} />}</>}
    </>}</>}
    {times && <><Text style={styles.label}>Tee times</Text>
      {timeDraft.map((t, i) => <View key={i} style={styles.row}><TimeField label={`Group ${i + 1}`} value={t} disabled={disabled || !!locks?.tee(i)} onChange={(v) => setTimeDraft((old) => old.map((x, j) => i === j ? v : x))} />
        {!disabled && !locks?.tee(i) && <Small label="Remove" onPress={() => setTimeDraft((old) => old.filter((_, j) => j !== i))} />}</View>)}
      {!disabled && timeDraft.length < 16 && <Small label="+ Add tee time" onPress={() => setTimeDraft((old) => [...old, old.length && old[old.length - 1] ? bump(old[old.length - 1]) : "08:00"])} />}
    </>}
    {locks?.reason && <Text style={styles.muted}>{locks.reason}</Text>}
    {locks?.lockable && onUnlock && <RoundUnlock unlocked={locks.unlocked} round={roundNumber} onChange={onUnlock} />}
    {!hideSave && !autoSave && <Pressable accessibilityRole="button" accessibilityLabel="Save this round" accessibilityState={{ disabled: !changed || busy, busy }} disabled={!changed || busy || disabled} onPress={() => void save()}
      style={({ pressed }) => [styles.roundSave, (!changed || busy) && styles.roundSaveOff, pressed && { opacity: 0.8 }]}>
      <Text style={[styles.roundSaveText, (!changed || busy) && styles.roundSaveTextOff]}>{busy ? "Saving…" : changed ? "Save" : "Saved"}</Text>
    </Pressable>}
  </View>;
}

/** Team names (owner 2026-11-30): side-by-side boxes, two to a row. Saved with the Save button. */
function TeamNames({ values, write, trip, readOnly, teamType }: { values: Record<string, unknown>; write: Write; trip: SavedGolfTrip; readOnly: boolean; teamType: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [pickingColor, setPickingColor] = useState<number | null>(null);
  const count = Math.max(2, teamDraftTeamCount(teamType, Number(values.playerTotal) || acceptedMembers(trip.members).length));
  const names = (values.teamNames as string[] | undefined) ?? [];
  const teamColors = Array.isArray(values.teamColors) ? values.teamColors as (string | null)[] : [];
  const typed = (i: number, text: string) => write("teamNames", Array.from({ length: count }, (_, j) => j === i ? text : names[j] ?? ""));
  return <Box title="Team names">
    <View style={styles.nameGrid}>
      {Array.from({ length: count }, (_, i) => {
        const selected = teamColor(teamColors[i]) ?? (i < 2 ? teamColor(i === 0 ? "maroon" : "white") : undefined);
        return <View key={i} style={styles.nameBox}>
          <TextInput value={names[i] ?? ""} editable={!readOnly} placeholder={`Team ${teamLetter(i)}`} placeholderTextColor={colors.searchFaint} maxLength={120} style={styles.input}
            accessibilityLabel={`Team ${teamLetter(i)} name`} onChangeText={(t) => typed(i, t)}
            onEndEditing={() => { if (!readOnly) void write("teamNames", Array.from({ length: count }, (_, j) => (names[j] ?? "").trim())); }} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Team ${teamLetter(i)} color: ${selected?.name ?? "Not set"}`} disabled={readOnly} onPress={() => setPickingColor(i)}
            style={[styles.colorButton, readOnly && styles.dim]}>
            <View style={[styles.colorSwatch, { backgroundColor: selected?.base ?? "transparent" }]} />
            <Text style={styles.colorButtonText}>{selected?.name ?? "Choose color"}</Text>
          </Pressable>
        </View>;
      })}
    </View>
    <Modal visible={pickingColor !== null} transparent animationType="fade" onRequestClose={() => setPickingColor(null)}>
      <View style={styles.colorBackdrop}>
        <View style={styles.colorPicker}>
          <View style={styles.colorPickerHead}><Text style={styles.colorPickerTitle}>Team {pickingColor === null ? "" : teamLetter(pickingColor)} color</Text><SheetClose onPress={() => setPickingColor(null)} /></View>
          <View style={styles.colorGrid}>{TEAM_COLORS.map((color) => <Pressable key={color.id} accessibilityRole="button" accessibilityLabel={color.name}
            accessibilityState={{ selected: pickingColor !== null && (teamColors[pickingColor] ?? (pickingColor === 0 ? "maroon" : pickingColor === 1 ? "white" : null)) === color.id }}
            onPress={() => { if (readOnly || pickingColor === null) return; const next = [...teamColors]; while (next.length <= pickingColor) next.push(null); next[pickingColor] = color.id; void write("teamColors", next); setPickingColor(null); }}
            style={[styles.colorChoice, { backgroundColor: color.base }]}><Text style={[styles.colorChoiceText, { color: color.text }]}>{color.name}</Text></Pressable>)}</View>
        </View>
      </View>
    </Modal>
  </Box>;
}

/**
 * The Team Draft, then the teams (owner 2026-11-30): Draft / Random / Manual, the draft day + time (greyed out for
 * Manual), Draft's order / type / captains. Then each team's slots: with Manual, an empty slot's Add opens a slide-up of
 * the players not on a team yet; with Draft / Random the slots show who's on each team once that's done.
 */
function Teams({ values, write, saveWith, trip, readOnly, teamType, onDraftSwitchConfirmed, area }: { /** Trip Home's Teams area in place of the player slots (2 Teams). It saves each move itself. */ area?: React.ReactNode; values: Record<string, unknown>; write: Write; saveWith?: Props["saveWith"]; trip: SavedGolfTrip; readOnly: boolean; teamType: string; onDraftSwitchConfirmed?: (confirmed: boolean) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const players = acceptedMembers(trip.members);
  const [coOrganizers, setCoOrganizers] = useState<string[]>([]);
  const [coCaptains, setCoCaptains] = useState<{ team: number; profileId: string }[]>([]);
  useEffect(() => { let active = true; void apiRaw<{ memberIds?: string[] }>(`/api/app/golf-trips/${trip.trip.id}/co-organizers`).then(r => { if (active) setCoOrganizers(r.body?.memberIds ?? []); }); return () => { active = false; }; }, [trip.trip.id]);
  useEffect(() => { let active = true; void apiRaw<{ roles?: { team: number; profileId: string }[] }>(`/api/app/golf-trips/${trip.trip.id}/co-captains`).then(r => { if (active) setCoCaptains(r.body?.roles ?? []); }); return () => { active = false; }; }, [trip.trip.id]);
  const total = Number(values.playerTotal) || players.length;
  const count = Math.max(2, teamDraftTeamCount(teamType, total));
  const size = teamDraftSize(teamType) ?? Math.max(1, Math.ceil(total / count));
  const names = (values.teamNames as string[] | undefined) ?? [];
  const teamName = (t: number) => names[t]?.trim() || `Team ${teamLetter(t)}`;
  const selection = (values.teamSelection as string | null | undefined) ?? null;
  const manual = selection === "Manual";
  const picks = (values.teamPicks as Record<string, number> | undefined) ?? {};
  const captains = (values.draftCaptains as Record<string, string> | undefined) ?? {};
  const submitted = Array.isArray(values.submittedTeams) ? values.submittedTeams as number[][] : null;
  // Who's on each team (player positions): Manual = the picks; Draft / Random = the finished teams, once there are some.
  const roster = (t: number) => manual ? players.flatMap((_, i) => picks[i] === t ? [i] : []) : (submitted?.[t] ?? []).filter((i) => players[i]);
  const unassigned = players.flatMap((p, i) => picks[i] === undefined || picks[i] < 0 || picks[i] >= count ? [{ p, i }] : []);
  const [adding, setAdding] = useState<number | null>(null);
  // Manual teams also save as submittedTeams: Match Selection, Trip Home and Predict read the teams from there.
  const teamsFrom = (next: Record<string, number>) => Array.from({ length: count }, (_, t) => players.flatMap((_, i) => next[i] === t ? [i] : []));
  // Lock Teams (owner 2026-12-13, was Save Teams): locked teams can't be changed until the organizer taps Unlock Teams;
  // locking again tells the trip who moved (the server compares with the last locked teams).
  const saved = teamsAreSaved(values);
  const [teamNote, setTeamNote] = useState("");
  const savePicks = (next: Record<string, number>) => {
    write("teamPicks", next);
    write("submittedTeams", teamsFrom(next));
    if (values.teamsSaved === true) write("teamsSaved", false);
  };
  const clearCoCaptain = async (team: number) => {
    const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/app/golf-trips/${trip.trip.id}/co-captains`, { method: "POST", body: { team, profileId: null } });
    if (r.status === 200 && r.body?.ok) { setCoCaptains((list) => list.filter((c) => c.team !== team)); return true; }
    setTeamNote(r.body?.error ?? "Couldn't take off the co-captain. Try again."); return false;
  };
  /** Taking a player off: their co-captain role goes; if they were the captain, the captain (and that team's co-captain) goes too. */
  const remove = async (i: number) => {
    const t = picks[i], id = players[i]?.profileId ?? null;
    setTeamNote("");
    const wasCaptain = !!id && captains[String(t)] === id;
    if (t !== undefined && (coCaptains.some((c) => c.team === t && c.profileId === id) || (wasCaptain && coCaptains.some((c) => c.team === t)))) {
      if (!(await clearCoCaptain(t))) return;
    }
    // Saved teams: save straight away (teams become unsaved). Unsaved teams: change on screen until Save, as before.
    if (saved && saveWith) {
      const ok = await saveWith((latest) => removeFromTeamPatch(latest, i, count, id));
      setTeamNote(ok ? "Teams are unlocked. Tap Lock Teams when they're ready." : "Couldn't save that change. Try again.");
      return;
    }
    const next = { ...picks }; delete next[i]; savePicks(next);
    if (wasCaptain) { const c = { ...captains }; delete c[String(t)]; write("draftCaptains", c); }
  };
  const everyTeamFilled = Array.from({ length: count }, (_, t) => t).every((t) => players.some((_, i) => picks[i] === t));
  const saveTeams = async () => {
    if (!saveWith) return;
    setTeamNote("");
    const ok = await saveWith((latest) => ({ teamPicks: picks, submittedTeams: teamsFrom(picks), draftCaptains: withOrganizerCaptain({ ...latest, draftCaptains: captains }, teamsFrom(picks), players), teamsSaved: true }));
    setTeamNote(ok ? "Teams locked. You can now choose captains and co-captains." : "Couldn't lock the teams. Try again.");
  };
  // Random (owner 2026-12-15): Draw Teams shuffles everyone into even teams and saves them; Draw Again re-draws.
  const drawRandom = async () => {
    if (!saveWith || readOnly) return;
    setTeamNote("");
    const next = drawTeams(players.length, count);
    const ok = await saveWith(() => ({ teamPicks: next, submittedTeams: teamsFrom(next), draftCaptains: withOrganizerCaptain({}, teamsFrom(next), players) }));
    setTeamNote(ok ? "Teams drawn. Choose a captain for the other team." : "Couldn't save the draw. Try again.");
  };
  const unlockTeams = async () => {
    if (!saveWith) return;
    setTeamNote("");
    const ok = await saveWith(() => ({ teamsSaved: false }));
    setTeamNote(ok ? "Teams unlocked. Move players, then tap Lock Teams. Everyone hears who moved." : "Couldn't unlock the teams. Try again.");
  };
  // Locked Manual teams: no Remove / + Add until Unlock Teams.
  const editing = manual && !readOnly && !saved;
  const emptyWord = selection === "Draft" ? "Picked in the draft" : selection === "Random" ? "Drawn at random" : manual ? "" : "Pick how teams are made";
  const drawButton = selection === "Random" && !readOnly && saveWith ? <Pressable accessibilityRole="button" disabled={players.length < 2} onPress={() => {
    if (!saved) { void drawRandom(); return; }
    Alert.alert("Draw Again?", "Everyone gets a new team and the captains start over.", [{ text: "Cancel", style: "cancel" }, { text: "Draw Again", onPress: () => void drawRandom() }]);
  }} style={({ pressed }) => [styles.saveTeams, players.length < 2 && styles.dim, pressed && { opacity: 0.8 }]}>
    <Text style={styles.saveTeamsText}>{saved ? "Draw Again" : "Draw Teams"}</Text></Pressable> : null;
  const draftNote = selection === "Draft" && !saved ? <Text style={styles.muted}>The teams save when the draft finishes.</Text> : null;

  return <>
    <Box title="The Team Draft">
      <Chips items={[["Draft", "Draft"], ["Random", "Random"], ["Manual", "Manual"]]} value={selection ?? ""} disabled={readOnly} onChange={(v) => {
        if (v === "Draft" && selection !== "Draft") {
          Alert.alert("Switch to Team Draft?", "Switching to Team Draft will remove all players from the teams they are currently on when you save. Continue?", [
            { text: "No", style: "cancel" },
            { text: "Yes", onPress: () => { onDraftSwitchConfirmed?.(true); void write("teamSelection", "Draft"); const me = players.find((p) => p.role === "organizer")?.profileId; if (me && !Object.keys(captains).length) void write("draftCaptains", { 0: me }); } },
          ]);
          return;
        }
        if (v !== "Draft") onDraftSwitchConfirmed?.(false);
        if (values.teamsSaved === true) void write("teamsSaved", false);
        // With the teams area, each move is already saved as it is made: nothing to copy across here.
        void write("teamSelection", v); if (v === "Manual" && !area) savePicks(picks);
      }} />
      <View style={manual && styles.dim} accessibilityState={{ disabled: manual }}>
        <DateField label="Date" value={(values.draftDate as string) ?? ""} disabled={readOnly || manual} onChange={(v) => write("draftDate", v)} />
        <TimeField label="Time" value={(values.draftTime as string) ?? ""} disabled={readOnly || manual} onChange={(v) => write("draftTime", v)} />
      </View>
      {selection === "Draft" && <>
        <Text style={styles.label}>Draft order</Text>
        <Chips items={[["Snake", "Snake"], ["Straight", "Straight"]]} value={(values.draftType as string) ?? "Snake"} disabled={readOnly} onChange={(v) => write("draftType", v)} />
        {/* Captains (owner 2026-12-15): a dropdown per team, not pills; Duck Race is gone (Captain's Picks only). */}
        {Array.from({ length: count }, (_, t) => <SelectField key={t} tone="dark" label={`${teamName(t)} Captain`} value={captains[t] ?? null}
          options={players.filter((p) => p.profileId).map((p) => ({ value: p.profileId!, label: p.displayName }))}
          onChange={(id) => { if (!readOnly) void write("draftCaptains", { ...captains, [t]: id }); }} />)}
      </>}
    </Box>

    {/* 2 Teams (owner 2026-12-31): the same Teams area as Trip Home, worked on here; then what Random and Draft still need. */}
    {area ? <>
      {area}
      {drawButton}
      {draftNote}
      {!!teamNote && <Text style={styles.muted} accessibilityLiveRegion="polite">{teamNote}</Text>}
    </> : <Box title="Teams">
      {Array.from({ length: count }, (_, t) => {
        const on = roster(t);
        return <View key={t} style={styles.teamBlock}>
          <Text style={styles.label}>{teamName(t)}</Text>
          {teamType === "2 Teams" && <>
            {!saved ? <Text style={styles.muted}>Save the teams to choose a captain.</Text> : on.length ? <SelectField tone="dark" label="Captain"
              options={on.flatMap(i => players[i]?.profileId ? [{ value: players[i].profileId!, label: players[i].displayName }] : [])}
              value={on.some(i => players[i]?.profileId === captains[t]) ? captains[t] : null}
              onChange={(id) => { if (!readOnly) void write("draftCaptains", { ...captains, [t]: id }); }} /> : <Text style={styles.muted}>Add players to this team to choose a captain.</Text>}</>}
          {Array.from({ length: Math.max(size, on.length) }, (_, slot) => {
            const i = on[slot];
            if (i !== undefined) return <View key={slot} style={styles.slot}>
              <Text style={[styles.value, { flex: 1 }]} numberOfLines={1}>{players[i].displayName} - {[players[i].role === "organizer" ? "Organizer" : coOrganizers.includes(players[i].id) ? "Co-organizer" : null, players[i].profileId === captains[t] ? "Captain" : null, coCaptains.some(c => c.team === t && c.profileId === players[i].profileId) ? "Co-captain" : null].filter(Boolean).join(" & ") || "Player"}</Text>
              {editing && <Pressable accessibilityRole="button" accessibilityLabel={`Take ${players[i].displayName} off ${teamName(t)}`} onPress={() => void remove(i)} hitSlop={8}>
                <Text style={styles.slotRemove}>Remove</Text></Pressable>}
            </View>;
            return editing
              ? <Pressable key={slot} accessibilityRole="button" accessibilityLabel={`Add a player to ${teamName(t)}`} onPress={() => setAdding(t)} style={[styles.slot, styles.slotEmpty]}>
                  <Text style={styles.slotAdd}>+ Add</Text></Pressable>
              : <View key={slot} style={[styles.slot, styles.slotEmpty]}><Text style={styles.muted}>{emptyWord}</Text></View>;
          })}
        </View>;
      })}
      {manual && !readOnly && saveWith && <Pressable accessibilityRole="button" disabled={!saved && !everyTeamFilled} onPress={() => void (saved ? unlockTeams() : saveTeams())}
        style={({ pressed }) => [styles.saveTeams, !saved && !everyTeamFilled && styles.dim, pressed && { opacity: 0.8 }]}>
        <Text style={styles.saveTeamsText}>{saved ? "Unlock Teams" : "Lock Teams"}</Text></Pressable>}
      {manual && !saved && !everyTeamFilled && !readOnly && <Text style={styles.muted}>Put at least one player on every team to lock the teams.</Text>}
      {drawButton}
      {draftNote}
      {!!teamNote && <Text style={styles.muted} accessibilityLiveRegion="polite">{teamNote}</Text>}
    </Box>}

    {/* The 85% slide-up: the players who aren't on a team yet. Tap one to put them on this team. */}
    <Modal visible={adding !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAdding(null)}>
      <View style={styles.sheet}>
        <View style={styles.sheetTop}>
          <Text style={styles.sheetTitle}>Add to {adding !== null ? teamName(adding) : ""}</Text>
        </View>
        <ScrollView contentContainerStyle={{ gap: 8 }}>
          {unassigned.length ? unassigned.map(({ p, i }) => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Add ${p.displayName}`}
            onPress={() => { if (adding !== null) savePicks({ ...picks, [i]: adding }); setAdding(null); }} style={styles.sheetRow}>
            <Text style={styles.value} numberOfLines={1}>{p.displayName}</Text>
          </Pressable>) : <Text style={styles.muted}>Everyone who's joined is already on a team.</Text>}
        </ScrollView>
      </View>
    </Modal>
  </>;
}

export function Skins({ values, write, basis, trip, readOnly, scoring }: Props) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const view = tripSchedule(values, basis);
  const on = values.skinsOn === true;
  const rounds = (values.skinsRounds as Record<string, boolean> | undefined) ?? {};
  const playersBy = (values.skinsPlayers as Record<string, unknown> | undefined) ?? {};
  const players = acceptedMembers(trip.members);
  const all = players.map((_, i) => i);
  const [editing, setEditing] = useState<ScheduleSlot | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  return <>
    <Box title="Skins">
      <Toggle label="Skins" value={on} disabled={readOnly} onChange={(v) => write("skinsOn", v)} />
      <Text style={styles.label}>Scoring</Text>
      <Chips items={[["Gross", "Gross"], ["Net", "Net"]]} value={(values.skinsScoring as string) ?? "Gross"} disabled={readOnly || !on} onChange={(v) => write("skinsScoring", v)} />
    </Box>
    {on && <Box title="Rounds">
      {view.slots.map((slot) => {
        const roundOn = rounds[slot.key] ?? true, locked = readOnly || locksOf(slot, values, scoring).round;
        const inSkins = setNums(playersBy[slot.key], all);
        return <View key={slot.key} style={styles.item}>
          <Toggle label={`Round ${slot.number} · ${courseDisplayName(slot.course)}`} note={roundOn ? `${inSkins.length} players` : "Off"} value={roundOn} disabled={locked} onChange={(v) => write("skinsRounds", { ...rounds, [slot.key]: v })} />
          {roundOn && <Pressable accessibilityRole="button" onPress={() => setOpen(open === slot.key ? null : slot.key)}><Text style={styles.link}>Players {open === slot.key ? "▲" : "▼"}</Text></Pressable>}
          {roundOn && open === slot.key && players.map((p, i) => <Toggle key={p.id} label={p.displayName} value={inSkins.includes(i)} disabled={locked}
            onChange={(v) => write("skinsPlayers", { ...playersBy, [slot.key]: { $set: v ? [...inSkins, i].sort((a, b) => a - b) : inSkins.filter((x) => x !== i) } })} />)}
        </View>;
      })}
    </Box>}
  </>;
}

/**
 * Settings → Match Selection as boxes (docs/superpowers/specs/2026-12-05-match-selection-boxes-design.md): a Create
 * Match Selection button on top, the boxes made so far (their method, type, time and rounds), then the rounds not in a box
 * yet. Each box = one selection session for all of its rounds. Old trips show their old settings as boxes until saved.
 * A started box keeps its rounds, method and type (only its day, time and timers change); Reset in the room unlocks it.
 */
const METHOD_LABEL: Record<BoxMethod, string> = { "Match Draft": "Selection Room", Manual: "Manual" };
export function MatchSelection({ values, write, saveWith, basis, readOnly, scoring, onOpenRoom, trip, onReopened }: Props & { onOpenRoom?: (roundKey: string) => void;
  /** Reopen Matches changed the saved settings on the server: read them again. */ onReopened?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const view = tripSchedule(values, basis);
  const compRounds = (values.compRounds as Record<string, boolean> | undefined) ?? {};
  const completed = Array.isArray(values.completedMatchDrafts) ? values.completedMatchDrafts as string[] : [];
  const formats = (values.compFormats as Record<string, { format?: string }> | undefined) ?? {};
  const slots = view.slots.filter((s) => compRounds[s.key] ?? true);
  const boxes = savedBoxes(values) ?? boxesFromLegacy(values, slots.map((s) => s.key));
  const started = startedBoxes(values);
  const twoTeams = (values.localCompetitionType as { team?: unknown } | undefined)?.team === "2 Teams";
  const names = Array.isArray(values.teamNames) ? values.teamNames as string[] : [];
  const teamLabel = (t: 0 | 1) => names[t]?.trim() || `Team ${teamLetter(t)}`;
  // Owner 2026-12-06: match selections can be set up any time; they just can't run until the teams and both captains are
  // picked. The Selection Room enforces that (boxStartError: Start / Manual's first placement show why).
  // Rounds already played or with their matches set can't go in a box.
  const closed = (slot: ScheduleSlot) => completed.includes(slot.key) || locksOf(slot, values, scoring).round;
  const slotOf = (key: string) => slots.find((s) => s.key === key) ?? view.slots.find((s) => s.key === key);
  const [editing, setEditing] = useState<MatchSelectionBox | null>(null);
  const [isNew, setIsNew] = useState(false);
  /**
   * Reopen Matches (owner 2026-12-31): the organizer or a co-organizer opens a CONFIRMED selection back up. It shows on
   * a selection whose rounds are all confirmed and none has started (play sets a round's matches in stone). Players stay
   * where they were placed; they are moved in the Selection Room and the matches confirmed again. Predict returns the
   * picks taken on those matches.
   */
  const [reopening, setReopening] = useState<string | null>(null);
  const canReopen = (box: MatchSelectionBox | null): box is MatchSelectionBox => !!box && !readOnly && trip.trip.id !== DRAFT_TRIP_ID && !!started[box.id]
    && box.rounds.every((key) => { const slot = slotOf(key); return completed.includes(key) && !!slot && !locksOf(slot, values, scoring).round; });
  const roundsOf = (box: MatchSelectionBox) => {
    const numbers = box.rounds.flatMap((key) => { const slot = slotOf(key); return slot ? [slot.number] : []; }).sort((a, b) => a - b);
    return numbers.length === 1 ? `Round ${numbers[0]}'s` : `Rounds ${numbers.slice(0, -1).join(", ")} and ${numbers[numbers.length - 1]}'s`;
  };
  const reopen = async (box: MatchSelectionBox) => {
    setReopening(box.id);
    const reply = await apiRaw<{ ok?: boolean; returned?: number; error?: string }>(`/api/golf-trips/${encodeURIComponent(trip.trip.id)}/match-selection/box`, { method: "POST", body: { box: box.id, action: "reopen" } });
    setReopening(null);
    if (!(reply.status >= 200 && reply.status < 300 && reply.body?.ok)) {
      Alert.alert("Couldn't reopen the matches", reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Try again.");
      return;
    }
    onReopened?.();
    const returned = reply.body.returned ?? 0;
    const picks = returned === 0 ? "No Predict picks were on these matches." : returned === 1 ? "1 Predict pick was returned." : `${returned} Predict picks were returned.`;
    Alert.alert("Matches reopened", `${picks} Move players in the Selection Room, then confirm the matches again.`,
      [...(onOpenRoom ? [{ text: "Open Selection Room", onPress: () => onOpenRoom(box.rounds[0]) }] : []), { text: "Done", style: "cancel" as const }]);
  };
  const askReopen = (box: MatchSelectionBox) => Alert.alert(`Reopen ${roundsOf(box)} matches?`,
    "Players can be moved again, and the matches must be confirmed again. Any Predict picks taken on these matches will be returned.",
    [{ text: "Cancel", style: "cancel" }, { text: "Reopen Matches", style: "destructive", onPress: () => void reopen(box) }]);
  // Group pairings (owner 2026-12-16): a Counting Scores round picks how its tee groups are set; co-organizers can too.
  const [grouping, setGrouping] = useState<ScheduleSlot | null>(null);
  const counting = (key: string) => isCountingScores((formats[key] ?? {}) as RoundCompSettings);
  const saveGroups = (key: string, mode: GroupMode) => {
    setGrouping(null);
    void (saveWith ? saveWith((latest) => ({ roundGroups: { ...((latest.roundGroups as Record<string, string> | undefined) ?? {}), [key]: mode } }))
      : write("roundGroups", { ...((values.roundGroups as Record<string, string> | undefined) ?? {}), [key]: mode }));
  };
  // Auto save (owner 2026-12-06): every create / edit / delete saves straight away, built on the latest saved settings.
  const saveBoxes = (change: (list: MatchSelectionBox[]) => MatchSelectionBox[]): Promise<boolean> => saveWith
    ? saveWith((latest) => ({ matchSelectionBoxes: change(savedBoxes(latest) ?? boxesFromLegacy(latest, slots.map((s) => s.key))) }))
    : Promise.resolve(write("matchSelectionBoxes", change(boxes))).then((ok) => ok !== false);
  const title = (box: MatchSelectionBox) => box.method === "Match Draft" ? `Selection Room ${boxes.filter((b) => b.method === "Match Draft").indexOf(box) + 1}` : METHOD_LABEL[box.method];
  // Owner 2026-12-16: one match selection per round, no grouping and no time. Tapping a round's card opens its settings:
  // its own saved settings, or (no settings yet / it was grouped with other rounds) new ones for just this round. A round
  // with nothing saved runs as the default match draft (matchDraftRounds), under the same id, so saving keeps it.
  const openRound = (key: string, box: MatchSelectionBox | null) => {
    if (box && box.rounds.length === 1) { setIsNew(false); setEditing(box); return; }
    setIsNew(true);
    setEditing(box ? { ...box, id: newBoxId(boxes), rounds: [key] }
      : { id: defaultBoxId(key), method: "Match Draft", draftType: "Response", firstTeam: 0, rounds: [key], date: "", time: "", putForwardMinutes: 3 });
  };
  const commit = (box: MatchSelectionBox) => {
    const adding = isNew;
    setEditing(null);
    // A new grouped-round copy gets its id from the latest saved list, so two phones saving at once can't overwrite each other.
    const fresh = (list: MatchSelectionBox[]) => adding && box.id !== defaultBoxId(box.rounds[0]) && list.some((b) => b.id === box.id) ? { ...box, id: newBoxId(list) } : box;
    void saveBoxes((list) => putBox(list, fresh(list))).then((ok) => {
      // Manual (owner 2026-12-05): save it, then go straight in and place the players.
      if (ok && adding && box.method === "Manual" && onOpenRoom) onOpenRoom(box.rounds[0]);
    });
  };

  return <>
    {slots.map((s) => {
      const box = boxes.find((b) => b.rounds.includes(s.key)) ?? null;
      const card = <ScheduleRoundBox round={{ ...s, formatLine: null }} competitive size="settings" stackedComp comp={roundCompParts(values, s.key)} />;
      // One button per selection, under its first round.
      const reopenHere = canReopen(box) && box.rounds[0] === s.key ? box : null;
      return readOnly || closed(s) ? <View key={s.key} style={styles.reopenWrap}>
        <View style={[styles.pickRing, closed(s) && styles.dim]}>{card}</View>
        {reopenHere && <Small label={reopening === reopenHere.id ? "Reopening…" : "Reopen Matches"} onPress={() => { if (!reopening) askReopen(reopenHere); }} />}
      </View>
        : <Pressable key={s.key} accessibilityRole="button" accessibilityLabel={`Round ${s.number} match selection settings`} onPress={() => counting(s.key) ? setGrouping(s) : openRound(s.key, box)} style={({ pressed }) => [styles.pickRing, pressed && { opacity: 0.8 }]}>{card}</Pressable>;
    })}
    {!slots.length && <Text style={styles.muted}>No rounds yet.</Text>}

    <Modal visible={!!grouping} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setGrouping(null)}>
      {grouping && <View style={{ flex: 1, backgroundColor: colors.page, padding: 20, gap: 16 }}>
        <Text style={styles.pickHeading}>{`Round ${grouping.number}`}</Text>
        <PickList boxes title="Groups" disabled={!!started[(boxes.find((b) => b.rounds.includes(grouping.key))?.id) ?? defaultBoxId(grouping.key)]}
          value={groupModeOf(values, grouping.key)} items={GROUP_MODES.map((mode) => [mode, mode] as const)} onPick={(mode) => saveGroups(grouping.key, mode as GroupMode)} />
      </View>}
    </Modal>
    <Modal visible={!!editing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(null)}>
      {editing && <BoxSheet box={editing} isNew={isNew} started={!!started[editing.id]} teamLabel={teamLabel}
        onClose={() => setEditing(null)} onSave={commit} />}
    </Modal>
  </>;
}

/**
 * One round's match selection, on its Matches tab in Trip Settings → Trip Control (owner 2027-01-02,
 * docs/superpowers/specs/2027-01-02-timeline-and-round-matches-design.md). Golf context:
 * - Selection Room: the captains pick the matches in the Selection Room (the room runs it all, as before). The match
 *   boxes show who is in them; tapping one says so. Quick links: Open Selection Room, Group Rounds, and the room's own
 *   settings (day and time, pick type, who puts forward first, timers).
 * - Manual: the organizer places the players; tapping a match box opens the room to place them.
 * Rounds grouped into one selection share it: changing Selection Room / Manual here changes it for the whole group
 * (asked first). A selection that has started keeps its method until it is Reset in the room.
 * Reopen Matches (a confirmed selection, no round played yet) is here too.
 */
export function RoundMatchSelection({ roundKey, values, write, saveWith, basis, readOnly, scoring, trip, onOpenRoom, onGroupRounds, onReopened, members }: Props & {
  roundKey: string; onOpenRoom?: (roundKey: string) => void; onGroupRounds?: () => void; onReopened?: () => void;
  /** The trip's members, for the players' names in the match boxes. */ members: SavedGolfTrip["members"] }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const view = tripSchedule(values, basis);
  const slot = view.slots.find((s) => s.key === roundKey) ?? null;
  const completed = Array.isArray(values.completedMatchDrafts) ? values.completedMatchDrafts as string[] : [];
  const boxes = savedBoxes(values) ?? boxesFromLegacy(values, view.slots.map((s) => s.key));
  const started = startedBoxes(values);
  const box = boxes.find((b) => b.rounds.includes(roundKey)) ?? null;
  const method: BoxMethod = box?.method ?? "Match Draft";
  const names = Array.isArray(values.teamNames) ? values.teamNames as string[] : [];
  const teamLabel = (t: 0 | 1) => names[t]?.trim() || `Team ${teamLetter(t)}`;
  const [editing, setEditing] = useState<MatchSelectionBox | null>(null);
  const [reopening, setReopening] = useState(false);
  if (!slot) return <Text style={styles.muted}>This round isn't on the Golf Schedule.</Text>;
  const closed = completed.includes(roundKey) || locksOf(slot, values, scoring).round;
  const isStarted = !!box && !!started[box.id];
  const fresh: MatchSelectionBox = { id: defaultBoxId(roundKey), method: "Match Draft", draftType: "Response", firstTeam: 0, rounds: [roundKey], date: "", time: "", putForwardMinutes: 3 };
  const numbers = (b: MatchSelectionBox | null) => (b?.rounds ?? [roundKey]).flatMap((key) => { const s = view.slots.find((x) => x.key === key); return s ? [s.number] : []; }).sort((a, b) => a - b);
  const together = numbers(box);
  const saveBoxes = (change: (list: MatchSelectionBox[]) => MatchSelectionBox[]): Promise<boolean> => saveWith
    ? saveWith((latest) => ({ matchSelectionBoxes: change(savedBoxes(latest) ?? boxesFromLegacy(latest, view.slots.map((s) => s.key))) }))
    : Promise.resolve(write("matchSelectionBoxes", change(boxes))).then((ok) => ok !== false);
  const pickMethod = (next: BoxMethod) => {
    if (next === method) return;
    if (isStarted) { showToast("This selection has started. Reset it in the Selection Room to change it."); return; }
    const save = () => void saveBoxes((list) => putBox(list, { ...(box ?? fresh), method: next }));
    if (together.length > 1) Alert.alert(`Change Rounds ${together.slice(0, -1).join(", ")} and ${together[together.length - 1]}?`,
      `These rounds are picked together in one selection, so all of them become ${METHOD_LABEL[next]}.`,
      [{ text: "Cancel", style: "cancel" }, { text: `Make Them ${METHOD_LABEL[next]}`, onPress: save }]);
    else save();
  };
  const canReopen = !readOnly && trip.trip.id !== DRAFT_TRIP_ID && isStarted && !!box
    && box.rounds.every((key) => { const s = view.slots.find((x) => x.key === key); return completed.includes(key) && !!s && !locksOf(s, values, scoring).round; });
  const reopen = async () => {
    if (!box) return;
    setReopening(true);
    const reply = await apiRaw<{ ok?: boolean; returned?: number; error?: string }>(`/api/golf-trips/${encodeURIComponent(trip.trip.id)}/match-selection/box`, { method: "POST", body: { box: box.id, action: "reopen" } });
    setReopening(false);
    if (!(reply.status >= 200 && reply.status < 300 && reply.body?.ok)) {
      Alert.alert("Couldn't reopen the matches", reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Try again.");
      return;
    }
    onReopened?.();
    const returned = reply.body.returned ?? 0;
    const picks = returned === 0 ? "No Predict picks were on these matches." : returned === 1 ? "1 Predict pick was returned." : `${returned} Predict picks were returned.`;
    Alert.alert("Matches reopened", `${picks} Move players in the Selection Room, then confirm the matches again.`,
      [...(onOpenRoom ? [{ text: "Open Selection Room", onPress: () => onOpenRoom(roundKey) }] : []), { text: "Done", style: "cancel" as const }]);
  };
  const askReopen = () => Alert.alert(`Reopen Round ${slot.number}'s matches?`,
    "Players can be moved again, and the matches must be confirmed again. Any Predict picks taken on these matches will be returned.",
    [{ text: "Cancel", style: "cancel" }, { text: "Reopen Matches", style: "destructive", onPress: () => void reopen() }]);

  let matches: ReturnType<typeof tripRoundMatches> = [];
  try { matches = tripRoundMatches(values, basis, slot.number, memberPlaceIds(members), true); } catch { matches = []; }
  const nameOf = (id: string) => members.find((m) => m.profileId === id)?.displayName ?? "A player";
  const tapBox = () => {
    if (method === "Manual") { if (closed) showToast("This round's matches are set."); else onOpenRoom?.(roundKey); return; }
    showToast("This round's matches are picked in the Selection Room. Open it to see or change them.");
  };
  return <View style={{ gap: 12 }}>
    <PickList boxes title="Match Selection" disabled={readOnly || closed} value={method === "Manual" ? "Manual" : "Match Draft"}
      items={[["Match Draft", "Selection Room"], ["Manual", "Manual"]]} onPick={(next) => pickMethod(next as BoxMethod)} />
    {together.length > 1 && <Text style={styles.muted}>Picked together with Rounds {together.filter((n) => n !== slot.number).join(", ")}.</Text>}
    {method !== "Manual" && !readOnly && <View style={{ gap: 8 }}>
      {onOpenRoom && <Button label="Open Selection Room" variant="glass" onPress={() => onOpenRoom(roundKey)} />}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {onGroupRounds && <View style={{ flex: 1 }}><Button label="Group Rounds" variant="glass" onPress={onGroupRounds} /></View>}
        <View style={{ flex: 1 }}><Button label="Selection Room Settings" variant="glass" disabled={closed} onPress={() => setEditing(box ?? fresh)} /></View>
      </View>
    </View>}
    {matches.length ? matches.map((m) => <Pressable key={m.index} accessibilityRole="button" accessibilityLabel={`Match ${m.index + 1}`} onPress={tapBox}
      style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}>
      <Text style={styles.itemTitle}>Match {m.index + 1}</Text>
      <Text style={styles.value}>{m.a.map(nameOf).join(" & ")}</Text>
      <Text style={styles.muted}>vs</Text>
      <Text style={styles.value}>{m.b.map(nameOf).join(" & ")}</Text>
    </Pressable>)
      : <Pressable accessibilityRole="button" onPress={tapBox} style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}>
        <Text style={styles.muted}>{method === "Manual" ? "No matches set yet. Tap to place the players." : "No matches set yet. The captains pick them in the Selection Room."}</Text>
      </Pressable>}
    {canReopen && <Small label={reopening ? "Reopening…" : "Reopen Matches"} onPress={() => { if (!reopening) askReopen(); }} />}
    <Modal visible={!!editing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(null)}>
      {editing && <BoxSheet box={editing} isNew={!box} started={isStarted} teamLabel={teamLabel}
        onClose={() => setEditing(null)} onSave={(next) => { setEditing(null); void saveBoxes((list) => putBox(list, next)); }} />}
    </Modal>
  </View>;
}

/** A Counting Scores round's tee groups (owner 2026-12-16): how they are set. On the round's Comp tab (owner 2027-01-02). */
export function RoundGroupPairing({ roundKey, values, write, saveWith, disabled }: { roundKey: string; values: Record<string, unknown>; write: Write; disabled: boolean;
  saveWith?: (build: (latest: Record<string, unknown>) => Record<string, unknown> | null) => Promise<boolean> }) {
  const boxes = savedBoxes(values) ?? [];
  const started = startedBoxes(values);
  const boxId = boxes.find((b) => b.rounds.includes(roundKey))?.id ?? defaultBoxId(roundKey);
  const save = (mode: GroupMode) => void (saveWith ? saveWith((latest) => ({ roundGroups: { ...((latest.roundGroups as Record<string, string> | undefined) ?? {}), [roundKey]: mode } }))
    : write("roundGroups", { ...((values.roundGroups as Record<string, string> | undefined) ?? {}), [roundKey]: mode }));
  return <PickList boxes title="Groups" disabled={disabled || !!started[boxId]} value={groupModeOf(values, roundKey)} items={GROUP_MODES.map((mode) => [mode, mode] as const)} onPick={(mode) => save(mode as GroupMode)} />;
}

/**
 * The 85% slide-up for one box (owner 2026-12-06): day and time on top, then Selection Room or Manual, pick type, who puts
 * forward first, the timers, then Create. The rounds were already picked on the Match Selection screen.
 */
/** A section label with a "?" beside it: tap for a short explanation of what each choice under it means (owner 2026-12-15). */
function HelpLabel({ label, help }: { label: string; help: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
    <Text style={styles.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`What ${label} means`} hitSlop={10} onPress={() => Alert.alert(label, help)}
      style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.gold }}>?</Text>
    </Pressable>
  </View>;
}

function BoxSheet({ box, started, teamLabel, onClose, onSave }: {
  box: MatchSelectionBox; isNew: boolean; started: boolean; teamLabel: (t: 0 | 1) => string;
  onClose: () => void; onSave: (b: MatchSelectionBox) => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [draft, setDraft] = useState(box);
  const set = (patch: Partial<MatchSelectionBox>) => setDraft((d) => ({ ...d, ...patch }));
  const methods: [BoxMethod, string][] = [["Match Draft", "Selection Room"], ["Manual", "Manual"]];
  const minutes = (key: "rankMinutes" | "responseMinutes") => draft[key] ?? 10;
  return <View style={styles.sheet}>
    <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Match Selection Settings</Text></View>
    <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 40 }}>
      {started && <Text style={styles.muted}>This match selection has started. Its method and pick type are locked; reset it in the Selection Room to change them.</Text>}
      <HelpLabel label="Method" help="Selection Room: both captains choose their matches together in a live room at the day and time you set. Manual: you place every player into matches yourself." />
      <Chips items={methods} value={draft.method} disabled={started} onChange={(method) => set({ method, draftType: method === "Match Draft" ? draft.draftType ?? "Response" : null })} />
      {draft.method === "Match Draft" && <>
        <HelpLabel label="Pick Type" help="Response: teams take turns putting a player forward and the other team answers with who they will play. Ranks: each captain secretly ranks their players and matches form once both lock in, while Randomized draws the matches at random." />
        <Chips items={[["Response", "Response"], ["Ranks", "Ranks"], ["Randomized", "Randomized"]]} value={draft.draftType ?? "Response"} disabled={started} onChange={(draftType) => set({ draftType })} />
        {draft.draftType === "Response" && <>
          <HelpLabel label="Who Puts Forward First" help="The team you pick puts a player forward in Match 1 and the other team responds. After that it alternates each match." />
          <Chips items={[[0, teamLabel(0)], [1, teamLabel(1)]]} value={draft.firstTeam ?? 0} disabled={started} onChange={(firstTeam) => set({ firstTeam: firstTeam as 0 | 1 })} />
        </>}
        {/* Owner 2026-12-09: one Timer switch. Off = no clock; teams take their time. On = a missed turn is filled at random. */}
        {(draft.draftType === "Response" || draft.draftType === "Ranks") && <Toggle label="Timer" value={draft.timer !== false} disabled={false} onChange={(timer) => set({ timer })} />}
        {draft.timer === false && (draft.draftType === "Response" || draft.draftType === "Ranks") && <Text style={styles.muted}>No timer: teams take as long as they need. {draft.draftType === "Ranks" ? "Ranks are revealed once both teams lock in." : "Each turn waits for that team."}</Text>}
        {draft.draftType === "Response" && draft.timer !== false && <>
          <Stepper label="Put forward (minutes)" value={draft.putForwardMinutes ?? 3} min={1} max={10} onChange={(n) => set({ putForwardMinutes: n })} />
          <Stepper label="Response (minutes)" value={minutes("responseMinutes")} min={1} max={120} onChange={(n) => set({ responseMinutes: n })} />
        </>}
        {draft.draftType === "Ranks" && draft.timer !== false && <>
          <Stepper label="Time to rank (minutes)" value={minutes("rankMinutes")} min={1} max={120} onChange={(n) => set({ rankMinutes: n })} />
          <Text style={styles.muted}>When time runs out, any spots not ranked are filled at random.</Text>
        </>}
      </>}
      <Pressable accessibilityRole="button" onPress={() => onSave(draft)} style={styles.roundSave}><Text style={styles.roundSaveText}>Done</Text></Pressable>
    </ScrollView>
  </View>;
}

/**
 * Pairs → Match Selection (owner 2026-12-08, "Manual + Random"): the organizer sets each match-play round's matchups,
 * pair against pair, or draws them at random (an odd pair out sits the round out). Saved the way Match Selection saves
 * matches (`teeMatches`: each side's member places), so scoring reads them the same way.
 */
export function PairsMatchups({ values, saveWith, basis, trip, readOnly }: Props) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const teams = (Array.isArray(values.submittedTeams) ? values.submittedTeams as unknown[] : [])
    .map((t) => (Array.isArray(t) ? t : []).filter((p): p is number => Number.isInteger(p))).filter((t) => t.length === 2);
  const label = (pair: number) => teams[pair].map((p) => trip.members[p]?.displayName ?? "?").join(" & ");
  const formats = (values.compFormats as Record<string, RoundCompSettings> | undefined) ?? {};
  const included = (values.compRounds as Record<string, boolean> | undefined) ?? {};
  const slots = tripSchedule(values, basis).slots.filter((slot) => included[slot.key] !== false && (formats[slot.key] ?? defaultRoundComp(0)).matchType === "Match Play");
  if (teams.length < 2) return <Box title="Matchups"><Text style={styles.muted}>Set the pairs in Teams first.</Text></Box>;
  if (!slots.length) return <Box title="Matchups"><Text style={styles.muted}>No match play rounds.</Text></Box>;
  const pairOf = (side: unknown) => Array.isArray(side) ? teams.findIndex((t) => t.every((p) => side.includes(p)) && side.length === 2) : -1;
  const saved = (key: string): [number, number][] => Object.entries(((values.teeMatches as Record<string, Record<string, { a?: unknown; b?: unknown }>> | undefined) ?? {})[key] ?? {})
    .sort(([a], [b]) => Number(a) - Number(b)).map(([, m]) => [pairOf(m.a), pairOf(m.b)] as [number, number]);
  const save = (key: string, list: [number, number][]) => saveWith?.((latest) => ({
    teeMatches: { ...((latest.teeMatches as Record<string, unknown>) ?? {}), [key]: Object.fromEntries(list.filter(([a, b]) => a >= 0 && b >= 0 && a !== b).map(([a, b], i) => [String(i), { a: teams[a], b: teams[b] }])) },
  }));
  const random = (key: string) => {
    const order = teams.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    void save(key, Array.from({ length: Math.floor(order.length / 2) }, (_, i) => [order[2 * i], order[2 * i + 1]] as [number, number]));
  };
  const options = teams.map((_, i) => ({ value: String(i), label: label(i) }));
  return <>{slots.map((slot) => {
    const list = saved(slot.key);
    const used = new Set(list.flat());
    return <Box key={slot.key} title={`Round ${slot.number}${slot.course ? ` · ${courseDisplayName(slot.course)}` : ""}`}>
      {list.map(([a, b], i) => <View key={i} style={{ gap: 4 }}>
        <Text style={styles.label}>Match {i + 1}</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}><SelectField tone="dark" label={`Match ${i + 1} first pair`} value={a >= 0 ? String(a) : null} options={options} onChange={(v) => { if (readOnly) return; const next = [...list]; next[i] = [Number(v), b]; void save(slot.key, next); }} /></View>
          <Text style={styles.muted}>vs</Text>
          <View style={{ flex: 1 }}><SelectField tone="dark" label={`Match ${i + 1} second pair`} value={b >= 0 ? String(b) : null} options={options} onChange={(v) => { if (readOnly) return; const next = [...list]; next[i] = [a, Number(v)]; void save(slot.key, next); }} /></View>
        </View>
      </View>)}
      {!readOnly && <View style={styles.row}>
        {list.length < Math.floor(teams.length / 2) && <Small label="+ Match" onPress={() => { const free = teams.map((_, i) => i).filter((i) => !used.has(i)); if (free.length >= 2) void save(slot.key, [...list, [free[0], free[1]]]); }} />}
        <Small label="Random" onPress={() => random(slot.key)} />
        {list.length > 0 && <Small label="Clear" onPress={() => void save(slot.key, [])} />}
      </View>}
    </Box>;
  })}</>;
}

/**
 * Main Trip Settings page, editable for the organizer: name / destination (trip details), arrival and length.
 * Player amount lives in Players; trip details use Trip Settings' existing Save action.
 */
export function TripDetailsEditor({ values, write, basis, readOnly, details, onDetails, edition, afterLocation }: Props & {
  /** Shown right under Location (owner 2026-12-31: the trip's time zone sits with its location). */ afterLocation?: React.ReactNode; details: { name: string; destination: string }; onDetails: (d: { name: string; destination: string }) => void;
  /** This year's edition name (trip folders), between Name and Location; editable only by the folder's organizer. */
  edition?: { value: string; editable: boolean; onChange: (value: string) => void } }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const view = tripSchedule(values, basis);
  // Moving the trip's dates stays locked once a round's day has come (the server refuses it once scoring groups exist).
  const anyPlayed = view.slots.some((slot) => slot.date <= todayIso());
  const [editingName, setEditingName] = useState(false);
  const [editingLocation, setEditingLocation] = useState(false);
  const [editingEdition, setEditingEdition] = useState(false);
  const canEditEdition = !readOnly && !!edition?.editable;
  const shiftDays = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
  const dateValue = (iso: string) => new Date(`${iso}T12:00:00`);
  const isoValue = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const arrivalDate = dateValue(view.arrival), departureDate = dateValue(view.departure);
  const saveArrival = (date: Date) => write("arrivalShift", shiftDays(basis.startDate, isoValue(date)));
  const saveDeparture = (date: Date) => write("dayCount", Math.max(1, Math.min(31, shiftDays(view.arrival, isoValue(date)) + 1)));
  return <>
    {/* The Edit trip popup (owner 2026-12-31): its "EDIT TRIP" header is the popup's own, centered above (TripSettings),
        so this section has no title line and no line under it. Name / Edition / Location / Time Zone are spaced the same. */}
    <Box title="" bare>
      <Text style={styles.tripFieldLabel}>Name</Text>
      <View style={[styles.tripFieldRow, styles.tripFieldRowTight]}>
        <TextInput value={details.name} onChangeText={(name) => onDetails({ ...details, name })} editable={!readOnly && editingName} maxLength={120} style={[styles.input, styles.tripFieldValue, styles.tripFieldInput]} accessibilityLabel="Trip name" />
        {!readOnly && <Pressable accessibilityRole="button" accessibilityLabel={editingName ? "Done editing trip name" : "Edit trip name"} onPress={() => setEditingName(!editingName)} hitSlop={10} style={styles.tripEditButton}><SymbolView name={editingName ? "checkmark" : "square.and.pencil"} size={19} weight="medium" tintColor={colors.goldBright} /></Pressable>}
      </View>
      {edition && <>
        <Text style={styles.tripFieldLabel}>Edition</Text>
        <View style={[styles.tripFieldRow, styles.tripFieldRowTight]}>
          <TextInput value={edition.value} onChangeText={edition.onChange} editable={canEditEdition && editingEdition} maxLength={40} placeholder="2027" placeholderTextColor={colors.searchFaint} style={[styles.input, styles.tripFieldValue, styles.tripFieldInput]} accessibilityLabel="Edition name" />
          {canEditEdition && <Pressable accessibilityRole="button" accessibilityLabel={editingEdition ? "Done editing edition name" : "Edit edition name"} onPress={() => setEditingEdition(!editingEdition)} hitSlop={10} style={styles.tripEditButton}><SymbolView name={editingEdition ? "checkmark" : "square.and.pencil"} size={19} weight="medium" tintColor={colors.goldBright} /></Pressable>}
        </View>
      </>}
      <Text style={styles.tripFieldLabel}>Location</Text>
      <View style={[styles.tripFieldRow, styles.tripFieldRowTight]}>
        <TextInput value={details.destination} onChangeText={(destination) => onDetails({ ...details, destination })} editable={!readOnly && editingLocation} maxLength={200} style={[styles.input, styles.tripFieldValue, styles.tripFieldInput]} accessibilityLabel="Trip location" />
        {!readOnly && <Pressable accessibilityRole="button" accessibilityLabel={editingLocation ? "Done editing trip location" : "Edit trip location"} onPress={() => setEditingLocation(!editingLocation)} hitSlop={10} style={styles.tripEditButton}><SymbolView name={editingLocation ? "checkmark" : "square.and.pencil"} size={19} weight="medium" tintColor={colors.goldBright} /></Pressable>}
      </View>
      {afterLocation}
      <View style={styles.tripDates}>
        {(["arrival", "departure"] as const).map((kind) => {
          const isArrival = kind === "arrival", selectedDate = isArrival ? arrivalDate : departureDate;
          return <View key={kind} style={styles.tripDateBox}>
            <Text style={styles.tripDateTitle}>{isArrival ? "Arrival" : "Departure"}</Text>
            {readOnly || anyPlayed
              ? <Text style={styles.tripDateValue}>{isoDay(isArrival ? view.arrival : view.departure)}</Text>
              : <DateTimePicker value={selectedDate} mode="date" display="compact" onChange={(event, date) => {
                if (event.type === "set" && date) (isArrival ? saveArrival : saveDeparture)(date);
              }} minimumDate={isArrival ? undefined : arrivalDate} maximumDate={isArrival ? undefined : new Date(arrivalDate.getTime() + 30 * 86400000)} themeVariant="dark" accentColor={colors.gold} accessibilityLabel={isArrival ? "Arrival date" : "Departure date"} />}
          </View>;
        })}
      </View>
    </Box>
  </>;
}

export function PlayerAmountSetting({ values, write, trip, readOnly }: Pick<Props, "values" | "write" | "trip" | "readOnly">) {
  const joined = acceptedMembers(trip.members).length;
  // No gold "PLAYERS" line above it on the Players page (owner 2026-12-31): the page already says what it is.
  return <Box title="Players" hideTitle><Stepper label="Player amount" value={Number(values.playerTotal) || joined} min={Math.max(1, joined)} max={MAX_TRIP_PLAYERS} disabled={readOnly} scorecardStyle onChange={(n) => write("playerTotal", n)} /></Box>;
}

function Box({ title, children, bare = false, hideTitle = false }: { title: string; children: React.ReactNode; /** On a detail page: no title line and no line under the section (the popup has its own header and button). */ bare?: boolean; /** On a detail page: no title line (the section keeps its line underneath). */ hideTitle?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const detail = useTripSettingsDetail();
  if (detail && bare) return <View style={[styles.detailSection, styles.detailSectionBare]} accessibilityLabel={title}>{children}</View>;
  if (detail) return <View style={styles.detailSection} accessibilityLabel={title}>{!hideTitle && <Text style={styles.detailTitle}>{title.toUpperCase()}</Text>}{children}</View>;
  return <GoldBox style={styles.box} accessibilityLabel={title}><Text style={styles.boxTitle}>{title}</Text>{children}</GoldBox>;
}
function Toggle({ label, note, value, onChange, disabled = false }: { label: string; note?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={[styles.toggle, disabled && styles.dim]}><View style={{ flex: 1 }}><Text style={styles.value}>{label}</Text>{note && <Text style={styles.muted}>{note}</Text>}</View>
    <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: colors.goldBright }} accessibilityLabel={label} /></View>;
}
function Chips<T extends string | number>({ items, value, onChange, disabled = false }: { items: [T, string][]; value: T; onChange: (v: T) => void; disabled?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.chips}>{items.map(([v, label]) => <Pressable key={String(v)} accessibilityRole="radio" accessibilityState={{ checked: value === v, disabled }} disabled={disabled} onPress={() => onChange(v)}
    style={[styles.chip, value === v && styles.chipOn, disabled && styles.dim]}><Text style={[styles.chipText, value === v && styles.chipTextOn]}>{label}</Text></Pressable>)}</View>;
}
/** One choice from a short list, drawn like iPhone Settings: small heading, rounded group; the picked row fills gold. */
function PickList({ title, items, value, onPick, disabled = false, children, boxes = false, explain }: { /** Boxes only: what each choice means, by its value. Puts a little "i" in a circle next to the title; tapping it opens them in a pop-up. */ explain?: Record<string, string>; title: string; items: readonly (readonly [string, string])[]; value: string | null | undefined; onPick: (value: string) => void; disabled?: boolean; children?: React.ReactNode;
  /** Two boxes per row instead of list rows (Team Comp format + scoring, owner 2026-12-16). */ boxes?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const pick = (id: string, on: boolean) => { if (!on) { void Haptics.selectionAsync().catch(() => undefined); onPick(id); } };
  const [explaining, setExplaining] = useState(false);
  if (boxes) return <View style={styles.pickSection}>
    {explain ? <View style={styles.pickHeadingRow}>
      <Text style={[styles.pickHeading, styles.pickHeadingFlush]}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`What does ${title} mean?`} hitSlop={12} style={styles.info} onPress={() => setExplaining(true)}><Text style={styles.infoText}>i</Text></Pressable>
    </View> : <Text style={[styles.pickHeading, styles.pickHeadingFlush]}>{title}</Text>}
    {explain && <Modal visible={explaining} transparent animationType="fade" onRequestClose={() => setExplaining(false)}>
      <View style={styles.colorBackdrop}>
        <View style={styles.colorPicker} accessibilityViewIsModal>
          <View style={styles.colorPickerHead}><Text accessibilityRole="header" style={styles.colorPickerTitle}>{title}</Text><SheetClose onPress={() => setExplaining(false)} /></View>
          {items.map(([id, label]) => explain[id] ? <View key={id} style={styles.tieRow}>
            <Text style={styles.tieName}>{label}</Text>
            <Text style={styles.tieWords}>{explain[id]}</Text>
          </View> : null)}
        </View>
      </View>
    </Modal>}
    <View style={styles.pickBoxes} accessibilityRole="radiogroup" accessibilityLabel={title}>
      {items.map(([id, label]) => {
        const on = value === id;
        return <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: on, disabled }} disabled={disabled} onPress={() => pick(id, on)}
          style={({ pressed }) => [styles.pickBox, items.length === 3 && styles.pickBoxThird, pressed && !disabled && styles.pickPressed, on && styles.pickRowOn, disabled && styles.dim]}>
          <Text style={[styles.pickText, items.length === 3 && styles.pickTextSmall, on && styles.pickTextOn]} numberOfLines={2}>{label}</Text>
        </Pressable>;
      })}
    </View>
    {children ? <View style={[styles.pickGroup, styles.pickStepperBox]}>{children}</View> : null}
  </View>;
  return <View style={styles.pickSection}>
    <Text style={styles.pickHeading}>{title}</Text>
    <View style={styles.pickGroup} accessibilityRole="radiogroup" accessibilityLabel={title}>
      {items.map(([id, label], i) => {
        const on = value === id;
        return <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: on, disabled }} disabled={disabled}
          onPress={() => pick(id, on)}
          style={({ pressed }) => [styles.pickRow, i > 0 && styles.pickDivider, pressed && !disabled && styles.pickPressed, on && styles.pickRowOn, disabled && styles.dim]}>
          <Text style={[styles.pickText, on && styles.pickTextOn]}>{label}</Text>
        </Pressable>;
      })}
      {children ? <View style={styles.pickDivider}>{children}</View> : null}
    </View>
  </View>;
}

function Stepper({ label, value, min, max, step = 1, onChange, disabled = false, small = false, scorecardStyle = false }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; disabled?: boolean; scorecardStyle?: boolean;
  /** Smaller − / + (Trip Settings' round format, owner 2026-12-01). */
  small?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={[scorecardStyle ? styles.scorecardStepper : styles.toggle, disabled && styles.dim]}><Text style={[styles.value, { flex: 1 }, scorecardStyle && styles.scorecardStepperLabel]}>{label}</Text>
    <Text style={[styles.stepValue, scorecardStyle && styles.scorecardStepValue]} accessibilityLiveRegion="polite">{value}</Text>
    <AppleStepper label={label} small={small} disabled={disabled} minusDisabled={value <= min} plusDisabled={value >= max}
      onMinus={() => onChange(Math.max(min, value - step))} onPlus={() => onChange(Math.min(max, value + step))} /></View>;
}
function Small({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.small}><Text style={styles.smallText}>{label}</Text></Pressable>;
}
function TimeField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [h, m] = (value || "08:00").split(":").map(Number);
  const pick = (e: DateTimePickerEvent, d?: Date) => { if (e.type === "set" && d) onChange(`${pad(d.getHours())}:${pad(d.getMinutes())}`); };
  return <View style={[styles.toggle, { flex: 1 }]}><Text style={styles.value}>{label}</Text>
    {disabled ? <Text style={styles.value}>{value ? timeLabel(value) : "Not set"}</Text>
      // Empty: Apple's Add Time (owner 2026-12-16); it saves 8:00, then the native iOS time picker shows, with Clear.
      : !value ? <AddDateTime kind="time" label={label} onPress={() => onChange("08:00")} />
      : <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <DateTimePicker value={new Date(2000, 0, 1, h || 8, m || 0)} mode="time" display="compact" onChange={pick} themeVariant="dark" accentColor={colors.gold} accessibilityLabel={label} />
        <ClearDateTime label={label} onPress={() => onChange("")} /></View>}</View>;
}
function DateField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const base = value ? new Date(`${value}T12:00:00`) : new Date();
  const pick = (e: DateTimePickerEvent, d?: Date) => { if (e.type === "set" && d) onChange(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`); };
  return <View style={styles.toggle}><Text style={[styles.value, { flex: 1 }]}>{label}</Text>
    {disabled ? <Text style={styles.value}>{value || "Not set"}</Text>
      // Empty: Apple's Add Date (owner 2026-12-16); it saves today, then the native iOS date picker shows, with Clear.
      : !value ? <AddDateTime kind="date" label={label} onPress={() => { const d = new Date(); onChange(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`); }} />
      : <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <DateTimePicker value={base} mode="date" display="compact" onChange={pick} themeVariant="dark" accentColor={colors.gold} accessibilityLabel={label} />
        <ClearDateTime label={label} onPress={() => onChange("")} /></View>}</View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  teamCompetition: { gap: 22 },
  pickSection: { gap: 7 },
  pickHeadingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  // Box choices (owner 2026-12-31): the title lines up with the left edge of the boxes under it.
  pickHeadingFlush: { marginLeft: 0 },
  // The "i" pop-up (Format, Scoring, Tie breaker): each choice's name, then what it means.
  tieRow: { gap: 2 },
  tieName: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  tieWords: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: colors.cream },
  pickHeading: { fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 0.2, color: colors.boardInk, opacity: 0.7, marginLeft: 16, textTransform: "uppercase" },
  pickGroup: { borderRadius: radius.control, backgroundColor: withAlpha(colors.white, 0.07), overflow: "hidden" },
  pickRow: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 4 },
  pickDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.white, 0.14) },
  pickStepper: { paddingHorizontal: 16 },
  pickBoxes: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pickBoxThird: { width: "31%", minHeight: 64 },
  pickTextSmall: { fontSize: 14, lineHeight: 18, textAlign: "center" },
  pickStepperBox: { marginTop: 2 },
  pickBox: { width: "48.5%", flexGrow: 1, minHeight: 56, borderRadius: radius.control, backgroundColor: withAlpha(colors.white, 0.07), alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  pickPressed: { backgroundColor: withAlpha(colors.white, 0.06) },
  pickText: { fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  pickRowOn: { backgroundColor: colors.goldBright },
  pickTextOn: { fontFamily: fonts.semibold, color: colors.page },
  teamScoreModeNote: { fontFamily: fonts.regular, fontSize: 11, color: colors.wizardMuted },
  teamRoundDay: { gap: 6, marginTop: 6 },
  teamRoundDate: { paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.avatarGold, 0.35), fontFamily: fonts.semibold, fontSize: 16, color: colors.avatarGold },
  teamRound: { gap: 4, paddingVertical: 3, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.white, 0.12) },
  roundGlassToggle: { minHeight: 34, flexDirection: "row", alignItems: "center", gap: 8 },
  roundGlassSwitch: { marginHorizontal: 0, padding: 2, width: 88 },
  roundGlassSegments: { marginHorizontal: 0 },
  teamRoundHeader: { minHeight: 48, flexDirection: "row", alignItems: "center", borderRadius: radius.control, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.3), overflow: "hidden", paddingHorizontal: 12 },
  teamRoundHeading: { flex: 1, alignItems: "center", gap: 0 },
  teamRoundNumber: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  teamRoundCourse: { maxWidth: "100%", fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, textAlign: "center" },
  teamRoundChevron: { width: 20, textAlign: "right", fontSize: 24, lineHeight: 26, color: colors.avatarGold },
  // Tee Sheet / Comp: copied from the trip page's Home · Golf · Venue · Itinerary tabs (trips/[id].tsx tab / tabText / tabLine).
  sectionTabs: { flexDirection: "row", marginTop: 8 },
  sectionTab: { flex: 1, height: 31, alignItems: "center", justifyContent: "flex-start" },
  sectionTabText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 18, letterSpacing: 0.3, color: withAlpha(colors.white, 0.7) },
  sectionTabTextOn: { color: colors.cream, textShadowColor: withAlpha(colors.cream, 0.55), textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  sectionTabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  sectionTabLineOn: { backgroundColor: colors.avatarGold },
  // Right under the Tee Sheet / Comp tabs: no divider line (owner 2026-12-10).
  roundRowsUnderTabs: { borderTopWidth: 0, marginTop: 0 },
  scheduleAdd: { alignSelf: "flex-start", minHeight: 34, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.tripGold, justifyContent: "center" },
  scheduleAddText: { color: colors.page, fontFamily: fonts.semibold, fontSize: 14 },
  box: { gap: 8, padding: 14, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  boxTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  detailSection: { gap: 6, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  detailTitle: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.1, color: colors.gold },
  detailSectionBare: { borderBottomWidth: 0, paddingTop: 0 },
  tripFieldLabel: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, color: colors.goldBright, marginTop: 0 },
  tripFieldValue: { fontFamily: fonts.semibold, fontSize: 19, minHeight: 34, paddingTop: 0, paddingBottom: 0 },
  tripFieldRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  tripFieldRowTight: { marginTop: -4 },
  tripFieldInput: { flex: 1 },
  tripEditButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  tripDates: { flexDirection: "column", gap: 0, marginTop: 4 },
  tripDateBox: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  tripDateTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright, textAlign: "left" },
  tripDateValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright, textAlign: "right" },
  roundRows: { gap: 4, marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  item: { gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  /** A per-round box's small heading (owner 2026-12-16): a little room above it so it reads as the next slider's title. */
  denseLabel: { marginTop: 8, marginLeft: 14 },
  spacedLabel: { marginTop: 14, marginLeft: 2, fontSize: 12 },
  value: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardLink, paddingVertical: 6 },
  dim: { opacity: 0.45 },
  // A confirmed round's card with its Reopen Matches button under it.
  reopenWrap: { gap: 8 },
  line: { flexDirection: "row", alignItems: "center", minHeight: minTap, marginTop: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  lineValue: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardGold },
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  kv: { gap: 6, paddingVertical: 4 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: minTap },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, justifyContent: "center" },
  chipOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.page },
  input: { minHeight: 44, paddingHorizontal: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine, color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  step: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  scorecardStepper: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  scorecardStepperLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  scorecardStep: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  scorecardStepText: { fontFamily: fonts.bold, fontSize: 22, color: colors.gold },
  scorecardStepValue: { minWidth: 36, fontFamily: fonts.bold, fontSize: 22 },
  stepText: { fontFamily: fonts.bold, fontSize: 20, color: colors.goldBright },
  stepSmall: { width: 28, height: 28, borderRadius: 14 }, stepTextSmall: { fontSize: 15 },
  info: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  // The "i" centered in its circle: a line exactly the circle's inside height, no extra font padding.
  infoText: { width: 16, height: 16, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16, textAlign: "center", textAlignVertical: "center", includeFontPadding: false, color: colors.goldBright },
  roundSave: { marginTop: 6, minHeight: 36, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  roundSaveOff: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.boardBorder },
  roundSaveText: { fontFamily: fonts.bold, fontSize: 15, color: colors.page }, roundSaveTextOff: { color: colors.boardInk },
  stepValue: { minWidth: 34, textAlign: "center", fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  small: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, justifyContent: "center", alignSelf: "flex-start" },
  smallText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  // Team names two to a row; team slots; the add-a-player slide-up.
  nameGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  nameBox: { flexGrow: 1, flexBasis: "45%", gap: 6 },
  colorButton: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft },
  colorSwatch: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: colors.boardInk },
  colorButtonText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  colorBackdrop: { flex: 1, backgroundColor: withAlpha(colors.black, 0.65), justifyContent: "center", padding: gutter },
  colorPicker: { backgroundColor: colors.page, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorder, padding: 16, gap: 12 },
  colorPickerHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  colorPickerTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  colorChoice: { width: "31%", minHeight: 48, borderRadius: radius.control, alignItems: "center", justifyContent: "center", padding: 4 },
  colorChoiceText: { fontFamily: fonts.semibold, fontSize: 12, textAlign: "center" },
  teamBlock: { gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  slot: { minHeight: minTap, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft },
  slotEmpty: { borderStyle: "dashed" },
  slotAdd: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  slotRemove: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardLink },
  saveTeams: { minHeight: minTap, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardGold, alignItems: "center", justifyContent: "center", marginTop: 4 },
  saveTeamsText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.boardGold },
  sheet: { flex: 1, backgroundColor: colors.page, padding: gutter },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.onMaroon },
  // The Itinerary day header's look (TripItinerary dayHead/weekday), used as a section title.
  sectionHead: { alignItems: "center", marginTop: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "rgba(214,184,121,0.35)" },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  groupHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  groupTitle: { flexShrink: 1 },
  groupEdit: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
  boxGroup: { gap: 10 },
  // Picked round (owner 2026-12-06): a gold outline a bit thicker than the normal box line (lift.goldWidth 0.5).
  pickRing: { borderRadius: radius.close, borderWidth: 1.5, borderColor: "transparent", padding: 1 },
  pickRingOn: { borderColor: colors.goldBright },
  selectMatches: { minHeight: 46, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  selectMatchesOff: { borderColor: withAlpha(colors.cream, 0.2) },
  selectMatchesText: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  selectMatchesTextOff: { color: withAlpha(colors.cream, 0.35) },
  createBox: { minHeight: 46, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  createBoxText: { fontFamily: fonts.bold, fontSize: 15, color: colors.page },
  sheetRow: { minHeight: minTap, justifyContent: "center", paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft },
});/** Organizer Golf Schedule: search added courses, add a round, and open a saved round to edit it. */
export function ScheduleCompetition({ values, saveWith, basis, trip, readOnly, scoring, onReload, onCompSettings, saveProblem }: Props) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const view = tripSchedule(values, basis);
  const [editing, setEditing] = useState<ScheduleSlot | null>(null);
  const [adding, setAdding] = useState(false);
  const total = Number(values.playerTotal) || acceptedMembers(trip.members).length;
  const canAddRound = daysWithRoom(values, basis).length > 0;
  const matching = view.slots;
  // The round's Comp tab needs to know whether the trip really has a competition (owner 2026-12-16; it always said no).
  const types = values.localCompetitionType as { individual?: unknown; team?: unknown } | undefined;
  const competitive = !!(types && (types.individual || types.team));
  // Each saved group's player names for the round screen (owner 2026-12-31): the same tee sheet players see.
  const savedGroupNames = (key: string) => tripTeeSheet(values, basis, trip.members.filter((m) => m.invitationStatus === "accepted").map((m) => m.displayName), competitive).find((r) => r.key === key)?.groups.map((g) => g.players);
  return <>
    {/* Add a round like Play (owner 2026-12-16, project_specs.md "Trip rounds are added like Play rounds"): tap Search
        courses → the course search slides up → pick one → the round's settings pull up with it → Save. */}
    {!readOnly && saveWith && canAddRound &&
      <Pressable accessibilityRole="button" accessibilityLabel="Search courses to add a round" onPress={() => setAdding(true)}>
        <View pointerEvents="none"><SearchBar value="" onChange={() => {}} placeholder="Search courses" /></View>
      </Pressable>}
    {(adding || editing) && saveWith && <TripRoundScreen saveProblem={saveProblem} onCompSettings={onCompSettings} groupNames={editing ? savedGroupNames(editing.key) : undefined} rundownFor={(round: number) => rundownFor(trip, values, basis, round)} key={editing?.key ?? "new-round"} tripId={trip.trip.id} tripInfo={{ name: trip.trip.name, destination: trip.trip.destination ?? null, startDate: trip.trip.start_date, endDate: trip.trip.end_date }} slot={editing} values={values} basis={basis} writeMany={(patch) => saveWith(() => patch)} saveWith={saveWith}
      competitive={competitive} players={total} scoring={scoring ?? null} onClose={() => { setAdding(false); setEditing(null); }} onSaved={() => { setAdding(false); setEditing(null); onReload?.(); }} />}
    {!matching.length && <Text style={styles.muted}>No golf rounds scheduled yet. Search for a course to add one.</Text>}
    {/* Owner 2026-12-31: the rounds are one box with a row each, the same list as Trip Settings → Scorecards. Tap one to edit it. */}
    {matching.length > 0 && <View style={readOnly && styles.dim}>
      <ScheduleRoundList rounds={matching} info={(slot) => roundBoxInfo(values, slot.key)} disabled={readOnly} label={(slot) => `Edit round ${slot.number}, ${courseDisplayName(slot.course)}`}
        onPress={(key) => setEditing(matching.find((slot) => slot.key === key) ?? null)} />
    </View>}
  </>;
}

/**
 * One round's Tee Sheet (owner 2026-12-09; inside the round since 2026-12-10): its tee slots. "+ Add tee time" makes a
 * slot with no time yet ("Time TBD"); tap Set time to give it one. The slots decide the round's matches and points:
 * a slot holds 4 players = 2 singles matches or 1 two-player match (fourball, alt shot…); ×2 points with Nassau (front ½, back ½, overall 1).
 * Each change saves straight away, built on the latest saved settings.
 */
function RoundTeeSheet({ slot, values, write, saveWith, readOnly, scoring, total }: Pick<Props, "values" | "write" | "saveWith" | "readOnly" | "scoring"> & { slot: ScheduleSlot; total: number }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const formats = (values.compFormats as Record<string, RoundCompSettings> | undefined) ?? {};
  const compRounds = (values.compRounds as Record<string, boolean> | undefined) ?? {};
  const teamComp = !!(values.localCompetitionType as { team?: unknown } | undefined)?.team;
  const change = (edit: (times: string[]) => string[]) => saveWith
    ? saveWith((latest) => { const all = (latest.teeTimes as Record<string, string[]> | undefined) ?? {}; return { teeTimes: { ...all, [slot.key]: edit(all[slot.key] ?? []) } }; })
    : write("teeTimes", { ...(values.teeTimes as object ?? {}), [slot.key]: edit(slot.teeTimes) });
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : word.endsWith("ch") ? "es" : "s"}`;
  {
    const locks = locksOf(slot, values, scoring), locked = readOnly || locks.round;
    const fmt = formats[slot.key] ?? defaultRoundComp(total);
    const slots = slot.teeTimes.length;
    const inMatches = teamComp && compRounds[slot.key] !== false && fmt.matchType === "Match Play" && !isCountingScores(fmt);
    const need = playersForTeeSlots(fmt, slot.teeTimes);
    const matches = roundMatchCount(fmt, slot.teeTimes);
    return <View style={{ gap: 6 }}>
      <Text style={styles.label}>Tee times</Text>
      {slot.teeTimes.map((t, i) => {
        const fixed = locked || locks.tee(i);
        return <View key={i} style={styles.row}>
          {t ? <TimeField label={`Tee time ${i + 1}`} value={t} disabled={fixed} onChange={(v) => void change((list) => list.map((x, j) => j === i ? v : x))} />
            : <View style={[styles.toggle, { flex: 1 }]}><Text style={[styles.value, { flex: 1 }]}>{`Tee time ${i + 1}`}</Text><Text style={styles.muted}>Time TBD</Text>
              {!fixed && <Small label="Set time" onPress={() => { const before = slot.teeTimes.slice(0, i).filter(Boolean).at(-1); void change((list) => list.map((x, j) => j === i ? (before ? bump(before) : "08:00") : x)); }} />}</View>}
          {!fixed && t && <Small label="Clear" onPress={() => void change((list) => list.map((x, j) => j === i ? "" : x))} />}
          {!fixed && <Small label="Remove" onPress={() => void change((list) => list.filter((_, j) => j !== i))} />}
        </View>;
      })}
      {!locked && slots < 16 && <Small label="+ Add tee time" onPress={() => void change((list) => [...list, ""])} />}
      {!slots ? <Text style={styles.muted}>No tee times yet. Each one you add is a group of 4.</Text>
        : inMatches ? <Text style={styles.value}>{`${plural(slots, "tee time")} · ${fmt.format} = ${plural(matches, "match")} · ${plural(roundPointsAvailable(fmt, slot.teeTimes), "point")}${fmt.nassau ? " (Nassau)" : ""}`}</Text>
        : <Text style={styles.muted}>{`${plural(slots, "tee time")} · up to ${slots * 4} players`}</Text>}
      {need !== null && need > total && <Text style={styles.muted}>{`${need} players are needed for ${plural(slots, "tee time")}. The trip has ${total}.`}</Text>}
      {locks.reason && <Text style={styles.muted}>{locks.reason}</Text>}
      {!readOnly && locks.lockable && <RoundUnlock unlocked={locks.unlocked} round={slot.number}
        onChange={(open) => write("unlockedRounds", { ...(values.unlockedRounds as object ?? {}), [slot.key]: open })} />}
    </View>;
  }
}

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
