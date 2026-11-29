import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { validateScoringAssignments, type ScoringAssignment } from "@/lib/platform/scoringAssignments";
import { tripScoringFromJson, type TripRoundScoring, type TripScoringGroup } from "@/lib/platform/tripScoring";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, radius } from "~/lib/theme.ts";
import { GoldBox } from "./GoldBox.tsx";

/** Organizers edit one complete assignment at a time; the server decides whether the round is still open. */
export function TripAttesterSettings({ tripId, profileId, rounds, scoring: initialScoring, onChanged }: { tripId: string; profileId: string; rounds: { roundNumber: number; playDate: string | null; courseName: string | null }[]; scoring: TripRoundScoring | null; onChanged: () => void }) {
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
    <Text style={styles.note}>Choose a round to set its assignments before play. The first setup uses the players who have accepted the trip; later changes to the roster are not automatically added to these groups.</Text>
    <View style={styles.choices}>{rounds.map(round => <Pressable key={round.roundNumber} accessibilityRole="button" disabled={busy} accessibilityState={{ selected: scoring?.roundNumber === round.roundNumber, disabled: busy }}
      onPress={() => void openRound(round.roundNumber)} style={[styles.choice, scoring?.roundNumber === round.roundNumber && styles.selected]}>
      <Text style={styles.choiceText}>{`Round ${round.roundNumber}${round.playDate ? ` - ${round.playDate}` : ""}`}</Text>
    </Pressable>)}</View>
    {rounds.length === 0 && <Text style={styles.note}>Add a golf round to set assignments.</Text>}
    {busy && <Text style={styles.note}>Loading assignments...</Text>}
    {!!message && <Text style={styles.note} accessibilityRole="alert">{message}</Text>}
    {startUnknown && <Text style={styles.note}>Could not confirm whether this round has started. Reload assignments before editing.</Text>}
    {scoring && <><Text style={styles.note}>Everyone records one other player's score. Assignments lock when anyone starts scoring.</Text>
      {scoring.groups.map(group => <GroupAssignments key={`${group.id}:${group.players.map(p => p.attesterProfileId).join(",")}`} tripId={tripId} profileId={profileId} round={scoring.roundNumber} group={group} locked={locked} startUnknown={startUnknown} onSaved={saved => { setScoring(current => current?.roundId === saved.roundId ? saved : current); onChanged(); }} />)}
    </>}
  </View>;
}

function GroupAssignments({ tripId, profileId, round, group, locked, startUnknown, onSaved }: { tripId: string; profileId: string; round: number; group: TripScoringGroup; locked: boolean; startUnknown: boolean; onSaved: (scoring: TripRoundScoring) => void }) {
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
  return <GoldBox style={styles.box}>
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
  </GoldBox>;
}

const styles = StyleSheet.create({
  list: { gap: 12 }, box: { padding: 14, gap: 10 }, heading: { color: colors.cream, fontFamily: fonts.bold, fontSize: 17 },
  note: { color: colors.boardInk, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 }, player: { gap: 6 },
  label: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 14 }, choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { borderWidth: 1, borderColor: colors.boardBorder, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 12 },
  selected: { borderColor: colors.goldBright }, choiceText: { color: colors.cream, fontFamily: fonts.regular },
  button: { minHeight: 44, borderWidth: 1, borderColor: colors.boardBorder, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" }, disabled: { opacity: 0.45 },
});
