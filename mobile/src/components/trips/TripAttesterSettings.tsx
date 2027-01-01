import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { validateScoringAssignments, type ScoringAssignment } from "@/lib/platform/scoringAssignments";
import { tripScoringFromJson, type TripRoundScoring, type TripScoringGroup } from "@/lib/platform/tripScoring";
import { apiJson, apiRaw } from "~/lib/api.ts";
import { SCORING_MODES, modeFromOldSwitch, type ScoringMode } from "@/lib/platform/tripScorekeeping";
import { useTripScorekeeping } from "~/lib/useTripScorekeeping.ts";
import { colors as defaultColors, maroonMastersColors, fonts, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";


/** Organizers edit one complete assignment at a time; the server decides whether the round is still open. */
export function TripAttesterSettings({ tripId, profileId, rounds, scoring: initialScoring, onChanged }: { tripId: string; profileId: string; rounds: { roundNumber: number; playDate: string | null; courseName: string | null }[]; scoring: TripRoundScoring | null; onChanged: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [scoring, setScoring] = useState<TripRoundScoring | null>(initialScoring);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const openRound = async (round: number) => {
    if (busy) return;
    setBusy(true); setScoring(null); setMessage("");
    const result = await apiJson<{ scoring?: unknown }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/attesters/setup`, { method: "POST", expectedAccount: profileId,
      body: { expectedProfileId: profileId, round } });
    setBusy(false);
    if (!result.ok) { setMessage(result.error || "Couldn't load assignments. Try again."); return; }
    const saved = tripScoringFromJson(result.body.scoring);
    if (!saved || saved.roundNumber !== round) { setMessage("Couldn't confirm the round. Try again."); return; }
    setScoring(saved);
  };
  const startUnknown = scoring ? scoring.groups.some(group => group.startedAt === undefined) : false;
  const locked = scoring ? startUnknown || scoring.groups.some(group => group.lockedAt !== null || group.startedAt != null) || scoring.entries.length > 0 : false;
  return <View style={styles.list}>
    <Text style={styles.heading}>Attester assignments</Text>
    <Text style={styles.note}>Choose a round to set its assignments before play. The first setup uses accepted players and tee times. Review group changes to update the round if either changes.</Text>
    <View style={styles.choices}>{rounds.map(round => <Pressable key={round.roundNumber} accessibilityRole="button" disabled={busy} accessibilityState={{ selected: scoring?.roundNumber === round.roundNumber, disabled: busy }}
      onPress={() => void openRound(round.roundNumber)} style={[styles.choice, scoring?.roundNumber === round.roundNumber && styles.selected]}>
      <Text style={styles.choiceText}>{`Round ${round.roundNumber}${round.playDate ? ` - ${round.playDate}` : ""}`}</Text>
    </Pressable>)}</View>
    {rounds.length === 0 && <Text style={styles.note}>Add a golf round to set assignments.</Text>}
    {busy && <Text style={styles.note}>Loading assignments...</Text>}
    {!!message && <Text style={styles.note} accessibilityRole="alert">{message}</Text>}
    {startUnknown && <Text style={styles.note}>Could not confirm whether this round has started. Reload assignments before editing.</Text>}
    {scoring && <><AttestationSetting key={scoring.roundId} tripId={tripId} profileId={profileId} scoring={scoring} locked={locked} onSaved={saved => { setScoring(current => current?.roundId === saved.roundId ? saved : current); onChanged(); }} />
      <RegroupReview key={scoring.roundId} tripId={tripId} profileId={profileId} scoring={scoring} locked={locked} onSaved={saved => { setScoring(current => current?.roundId === saved.roundId ? saved : current); onChanged(); }} />
      {scoring.attestationRequired !== false && scoring.groups.map(group => <GroupAssignments key={`${group.id}:${group.players.map(p => p.attesterProfileId).join(",")}`} tripId={tripId} profileId={profileId} round={scoring.roundNumber} group={group} locked={locked} startUnknown={startUnknown} onSaved={saved => { setScoring(current => current?.roundId === saved.roundId ? saved : current); onChanged(); }} />)}
    </>}
  </View>;
}

function AttestationSetting({ tripId, profileId, scoring, locked, onSaved }: { tripId: string; profileId: string; scoring: TripRoundScoring; locked: boolean; onSaved: (value: TripRoundScoring) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const setRequired = async (required: boolean) => {
    if (busy || locked || scoring.attestationRequired === undefined || required === scoring.attestationRequired) return;
    setBusy(true); setMessage("");
    const result = await apiJson<{ scoring?: unknown }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/attesters/setting`, { method: "POST", expectedAccount: profileId,
      body: { expectedProfileId: profileId, round: scoring.roundNumber, required } });
    setBusy(false);
    if (!result.ok) { setMessage(result.error || "Couldn't change attestation. Try again."); return; }
    const saved = tripScoringFromJson(result.body.scoring);
    if (!saved || saved.roundId !== scoring.roundId || saved.attestationRequired !== required) { setMessage("Could not confirm the setting. Reload the round."); return; }
    setMessage("Attestation setting saved."); onSaved(saved);
  };
  const unavailable = scoring.attestationRequired === undefined;
  // The three ways to score (owner 2026-12-30, docs/architecture/scoring-modes.md), once supabase/golf_trip_scorekeeper.sql
  // is run. Until then: the old On / Off attesting switch below.
  const keeping = useTripScorekeeping(tripId, scoring.roundNumber);
  const mode: ScoringMode = keeping.keeping?.mode ?? modeFromOldSwitch(scoring.attestationRequired);
  const reloadRound = async () => {
    const reply = await apiRaw<{ ok?: boolean; scoring?: unknown }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring?round=${scoring.roundNumber}`);
    const saved = reply.status === 200 && reply.body?.ok ? tripScoringFromJson(reply.body.scoring) : null;
    if (saved && saved.roundId === scoring.roundId) onSaved(saved);
  };
  const post = async (body: object, done: string) => {
    if (busy) return;
    setBusy(true); setMessage("");
    const result = await apiJson<unknown>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/scorekeeping`, { method: "POST", expectedAccount: profileId, body });
    if (!result.ok) { setBusy(false); setMessage(result.error || "Couldn't save. Try again."); return; }
    await Promise.all([keeping.refresh(), reloadRound()]);
    setBusy(false); setMessage(done);
  };
  if (keeping.installed) {
    const keeperOf = (group: TripScoringGroup) => keeping.keeping?.groups.find(g => g.groupId === group.id)?.scorekeeperId ?? [...group.players].sort((a, b) => a.playOrder - b.playOrder)[0]?.profileId ?? null;
    return <View style={styles.box}>
      <Text style={styles.heading}>How This Round Is Scored</Text>
      <Text style={styles.note}>Choose before play. It locks once anyone starts the round.</Text>
      <View style={styles.choices} accessibilityRole="radiogroup">{SCORING_MODES.map(option => <Pressable key={option.id} accessibilityRole="radio" disabled={locked || busy}
        accessibilityState={{ checked: mode === option.id, disabled: locked || busy }}
        onPress={() => { if (mode !== option.id) void post({ action: "mode", round: scoring.roundNumber, mode: option.id }, "Saved."); }} style={[styles.choice, mode === option.id && styles.selected, (locked || busy) && styles.disabled]}>
        <Text style={styles.choiceText}>{option.label}</Text></Pressable>)}</View>
      <Text style={styles.note}>{SCORING_MODES.find(option => option.id === mode)?.note}</Text>
      {mode === "scorekeeper" && scoring.groups.map(group => {
        const keeper = keeperOf(group), submitted = group.players.some(player => player.submittedAt !== null);
        return <View key={group.id} style={styles.player}>
          <Text style={styles.label}>{`Group ${group.groupNumber} scorekeeper`}</Text>
          {/* Can change during play (a phone died): scores already saved stay. Not once the group's round is submitted. */}
          <View style={styles.choices} accessibilityRole="radiogroup">{[...group.players].sort((a, b) => a.playOrder - b.playOrder).map(player => <Pressable key={player.profileId} accessibilityRole="radio" disabled={busy || submitted}
            accessibilityState={{ checked: keeper === player.profileId, disabled: busy || submitted }}
            onPress={() => { if (keeper !== player.profileId) void post({ action: "keeper", groupId: group.id, profileId: player.profileId }, `${player.displayName} keeps score for Group ${group.groupNumber}.`); }}
            style={[styles.choice, keeper === player.profileId && styles.selected, (busy || submitted) && styles.disabled]}>
            <Text style={styles.choiceText}>{player.displayName}</Text></Pressable>)}</View>
        </View>;
      })}
      {mode === "scorekeeper" && scoring.groups.length === 0 && <Text style={styles.note}>Groups appear here once the round has its players. The first player in each group keeps score unless you pick someone else.</Text>}
      {!!message && <Text style={styles.note} accessibilityRole="alert">{message}</Text>}
    </View>;
  }
  return <View style={styles.box}>
    <Text style={styles.heading}>Attestation</Text>
    <Text style={styles.note}>Choose before play. With attestation on, another player checks each score; with it off, each player submits their own card.</Text>
    <View style={styles.choices}>{[true, false].map(required => <Pressable key={String(required)} accessibilityRole="button" disabled={locked || busy || unavailable}
      accessibilityState={{ selected: scoring.attestationRequired === required, disabled: locked || busy || unavailable }}
      onPress={() => void setRequired(required)} style={[styles.choice, scoring.attestationRequired === required && styles.selected, (locked || busy || unavailable) && styles.disabled]}>
      <Text style={styles.choiceText}>{required ? "On" : "Off"}</Text></Pressable>)}</View>
    {unavailable && <Text style={styles.note}>The attestation setting is not available for this round yet.</Text>}
    <Text style={styles.note}>{scoring.attestationRequired === false ? "Each player keeps their own score." : "Everyone records one other player's score. Assignments lock when anyone starts scoring."}</Text>
    {!!message && <Text style={styles.note} accessibilityRole="alert">{message}</Text>}
  </View>;
}

type RegroupPreview = { version: string; groups: { preserved: boolean; startHole: number; players: { name: string; attester: string }[] }[]; removed: { number: number; startHole: number }[] };
function readRegroupPreview(value: unknown): RegroupPreview | null {
  if (!value || typeof value !== "object") return null;
  const v = value as RegroupPreview;
  if (typeof v.version !== "string" || !/^[0-9a-f]{64}$/.test(v.version) || !Array.isArray(v.groups) || !Array.isArray(v.removed)) return null;
  if (!v.groups.every(g => g && typeof g.preserved === "boolean" && Number.isInteger(g.startHole) && Array.isArray(g.players) && g.players.every(p => p && typeof p.name === "string" && typeof p.attester === "string"))) return null;
  if (!v.removed.every(g => g && Number.isInteger(g.number) && Number.isInteger(g.startHole))) return null;
  return v;
}
function RegroupReview({ tripId, profileId, scoring, locked, onSaved }: { tripId: string; profileId: string; scoring: TripRoundScoring; locked: boolean; onSaved: (scoring: TripRoundScoring) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [preview, setPreview] = useState<RegroupPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const run = async (action: "preview" | "apply") => {
    if (busy || locked || (action === "apply" && !preview)) return;
    setBusy(true); setMessage("");
    const result = await apiJson<{ preview?: unknown; scoring?: unknown }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/attesters/regroup`, { method: "POST", expectedAccount: profileId,
      body: { expectedProfileId: profileId, round: scoring.roundNumber, action, ...(action === "apply" ? { version: preview?.version } : {}) } });
    setBusy(false);
    if (!result.ok) { setPreview(null); setMessage(result.error || "Couldn't update groups. Try again."); return; }
    if (action === "preview") {
      const next = readRegroupPreview(result.body.preview);
      if (!next) { setMessage("Couldn't confirm the group plan. Try again."); return; }
      setPreview(next); return;
    }
    const saved = tripScoringFromJson(result.body.scoring);
    if (!saved || saved.roundId !== scoring.roundId) { setPreview(null); setMessage("Groups may have changed. Reload the round to confirm."); return; }
    setPreview(null); setMessage("Groups updated."); onSaved(saved);
  };
  return <View style={styles.box}>
    <Text style={styles.heading}>Update groups</Text>
    <Text style={styles.note}>Review the current accepted players and tee times. Unchanged groups keep their assignments and starting holes.</Text>
    <Pressable accessibilityRole="button" disabled={locked || busy} onPress={() => void run("preview")} style={[styles.button, (locked || busy) && styles.disabled]}><Text style={styles.label}>{busy ? "Loading..." : "Review group changes"}</Text></Pressable>
    {preview && <View style={styles.list}>
      {preview.groups.map((group, index) => <View key={index} style={styles.player}><Text style={styles.label}>{`Proposed group ${index + 1} - ${group.preserved ? "kept" : "new"}`}</Text>
        {group.players.map((player, i) => <Text key={i} style={styles.note}>{`${player.name} - scorer: ${player.attester}`}</Text>)}</View>)}
      {preview.removed.length > 0 && <Text style={styles.note}>{`Replaced groups: ${preview.removed.map(g => `${g.number} (starting hole ${g.startHole})`).join(", ")}. New groups start on hole 1.`}</Text>}
      <Pressable accessibilityRole="button" disabled={locked || busy} onPress={() => void run("apply")} style={[styles.button, (locked || busy) && styles.disabled]}><Text style={styles.label}>{busy ? "Saving..." : "Apply group changes"}</Text></Pressable>
    </View>}
    {!!message && <Text style={styles.note} accessibilityRole="alert">{message}</Text>}
  </View>;
}

function GroupAssignments({ tripId, profileId, round, group, locked, startUnknown, onSaved }: { tripId: string; profileId: string; round: number; group: TripScoringGroup; locked: boolean; startUnknown: boolean; onSaved: (scoring: TripRoundScoring) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [assignments, setAssignments] = useState<ScoringAssignment[]>(() => group.players.map(p => ({ playerId: p.profileId, attesterId: p.attesterProfileId ?? "" })));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const valid = validateScoringAssignments(group.players.map(p => p.profileId), assignments).ok;
  const save = async () => {
    if (!valid || busy || locked) return;
    setBusy(true); setMessage("");
    const result = await apiJson<{ scoring?: unknown }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/attesters`, { method: "POST", expectedAccount: profileId,
      body: { expectedProfileId: profileId, round, groupId: group.id, assignments } });
    setBusy(false);
    if (!result.ok) { setMessage(result.error || "Couldn't save assignments. Refresh and try again."); return; }
    const saved = tripScoringFromJson(result.body.scoring);
    if (!saved || saved.roundNumber !== round || !saved.groups.some(item => item.id === group.id)) { setMessage("Couldn't confirm the saved assignments. Refresh the round."); return; }
    setMessage("Assignments saved."); onSaved(saved);
  };
  return <View style={styles.box}>
    <Text style={styles.heading}>Group {group.groupNumber}</Text>
    {group.players.map(player => <View key={player.profileId} style={styles.player}>
      <Text style={styles.label}>{player.displayName}'s score is kept by</Text>
      <View style={styles.choices}>{group.players.filter(candidate => candidate.profileId !== player.profileId).map(candidate => {
        const selected = assignments.find(a => a.playerId === player.profileId)?.attesterId === candidate.profileId;
        return <Pressable key={candidate.profileId} accessibilityRole="button" accessibilityState={{ selected, disabled: locked || busy }} disabled={locked || busy}
          onPress={() => { setAssignments(current => current.map(a => a.playerId === player.profileId ? { ...a, attesterId: candidate.profileId } : a)); setMessage(""); }}
          style={[styles.choice, selected && styles.selected]}><Text style={styles.choiceText}>{candidate.displayName}</Text></Pressable>;
      })}</View>
    </View>)}
    {locked ? <Text style={styles.note}>{startUnknown ? "Assignments are locked until the round status can be confirmed." : "The round has started, so assignments are locked."}</Text> : !valid ? <Text style={styles.note}>Assign each player to a different scorer before saving.</Text> : null}
    <Pressable accessibilityRole="button" disabled={locked || busy || !valid} onPress={() => void save()} style={[styles.button, (locked || busy || !valid) && styles.disabled]}><Text style={styles.label}>{busy ? "Saving..." : "Save assignments"}</Text></Pressable>
    {!!message && <Text style={styles.note} accessibilityRole="alert">{message}</Text>}
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  list: { gap: 12 }, box: { gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  heading: { color: colors.cream, fontFamily: fonts.bold, fontSize: 17 },
  note: { color: colors.boardInk, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 }, player: { gap: 6 },
  label: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 14 }, choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { borderWidth: 1, borderColor: colors.boardBorder, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 12 },
  selected: { borderColor: colors.goldBright }, choiceText: { color: colors.cream, fontFamily: fonts.regular },
  button: { minHeight: 44, borderWidth: 1, borderColor: colors.boardBorder, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" }, disabled: { opacity: 0.45 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
