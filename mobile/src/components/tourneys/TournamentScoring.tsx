import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { RoundRecapFor } from "~/components/RoundRecap.tsx";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { Text } from "~/components/Text.tsx";
import { showToast } from "~/components/Toast.tsx";
import { currentRound, cutFrom, roundTeeSheet, submitted, type CodeTournament } from "@/lib/platform/codeTournaments";
import { toParText } from "@/lib/platform/roundScoring";
import { apiJson } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { recapIds } from "~/lib/roundRecap.ts";
import { colors, fonts, radius, withAlpha } from "~/lib/theme.ts";
import { emptyStats } from "~/lib/useRoundScoring.ts";
import { useTourneyScoring } from "~/lib/useTourneyScoring.ts";

const NO_STATS = emptyStats();

/**
 * Scoring a Tourney round on THE round sheet (owner 2026-12-30, Part 5b; one scorecard rule). It replaces the old
 * keypad screen. Two of the three scoring modes (docs/architecture/scoring-modes.md), as the round is set:
 *   - Individual (the round's attesting switch is off): my own card.
 *   - Attesting: my card with the player I keep score for beside mine; both rows green to submit.
 *   - Scorekeeper (once supabase/tournament_scorekeeper.sql is run): the first player of each tee sheet group keeps the
 *     whole group's card and submits for everyone; the others see their own row, read only.
 * Scores are saved on this phone first and resent until the server has them (useTourneyScoring / useScoreOutbox).
 * A Tourney stores a score per hole and nothing else, so the sheet shows with stats off.
 * Shown only to a signed-in player of a live tournament that has a round, who hasn't missed the cut.
 */
export function TournamentScoring({ tournament, reload }: { tournament: CodeTournament; reload: () => Promise<boolean> }) {
  const { session } = useAuth();
  const me = session?.user.id ?? null;
  // After-round recap (project_specs.md "After-round recap"): opens once my card is submitted. Kept up here: submitting
  // can move me on to the next round, which starts a new card below, and the recap must outlive that.
  const [recapRound, setRecapRound] = useState<string | null>(null);
  const recap = <RoundRecapFor roundId={recapRound} onClose={() => setRecapRound(null)} />;
  if (!me || tournament.status !== "live" || !tournament.players.some((p) => p.profileId === me) || !tournament.rounds.length) return null;
  const round = currentRound(tournament, me, new Date().toLocaleDateString("en-CA"));
  if (!tournament.rounds.some((r) => r.number === round)) return recap;
  if (cutFrom(tournament, me, round)) return <>{recap}<Text style={styles.text}>You missed the cut. Follow the rest of the tournament on the leaderboard.</Text></>;
  // A new round is a new card: nothing from the last round's sheet carries over.
  return <>{recap}<TourneyCard key={`${tournament.id}:${round}:${me}`} tournament={tournament} round={round} me={me} reload={reload} onSubmitted={setRecapRound} /></>;
}

function TourneyCard({ tournament, round, me, reload, onSubmitted }: { tournament: CodeTournament; round: number; me: string; reload: () => Promise<boolean>; onSubmitted: (recapId: string) => void }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const scoring = useTourneyScoring(tournament, round, me, reload);
  // The server said no to a score: say so on the hole I am on (the notice box only shows on the Round Summary).
  useEffect(() => { if (scoring.problem) showToast(scoring.problem); }, [scoring.problem]);
  const { card } = scoring;
  const setup = tournament.rounds.find((r) => r.number === round)!;
  const par = setup.setup.course.par;
  const attesting = setup.attestationRequired !== false;
  const locked = submitted(tournament, me, round);
  const nameOf = (id: string | null) => tournament.players.find((p) => p.profileId === id)?.name ?? "Player";
  const myName = nameOf(me);
  const attestee = card.attesteeId;
  // Scorekeeper round: I keep my group's card / someone else keeps mine.
  const { seat, keeper } = scoring;
  const iKeep = !!seat?.iKeep && !!keeper, keptByOther = !!seat && !seat.iKeep;
  const first = (name: string) => name.trim().split(/\s+/)[0] || name;
  const groupOpen = iKeep && seat ? seat.players.filter((id) => !submitted(tournament, id, round)) : [];
  // My tee sheet group's starting hole (every second group starts on 10 by default; the organizer may set any hole).
  const startHole = seat?.hole ?? roundTeeSheet(tournament, round).groups.find((g) => g.players.includes(me))?.hole ?? 1;
  // My card is in, but my player's isn't: I can still fix the score I keep for them (they can't submit until we agree).
  const attesteeIn = !attestee || submitted(tournament, attestee, round);
  const sheetLocked = submitting || (locked && attesteeIn);

  async function submit() {
    setSubmitting(true); setMessage("");
    const reply = await apiJson<{ result?: { status?: string; missing?: { profileId: string; holes: number[] }[] } }>(`/api/app/code-tournaments/${encodeURIComponent(tournament.id)}`, { method: "POST", body: { action: iKeep ? "submitGroup" : "submit", round } });
    // Scorekeeper: the server names anyone still missing a hole, and nothing is submitted.
    if (reply.ok && iKeep && reply.body.result?.status !== "submitted") {
      const missing = reply.body.result?.missing ?? [];
      setMessage(missing.length ? `Every player needs a score on every hole. Missing: ${missing.map((m) => `${first(nameOf(m.profileId))} (hole ${m.holes.join(", ")})`).join("; ")}.` : "Couldn't submit the round. Try again.");
      setSubmitting(false);
      return;
    }
    if (reply.ok) {
      // The recap first: the reload can move me to the next round, which replaces this card.
      onSubmitted(recapIds.tourney(tournament.id, round));
      setOpen(false);
      await reload().catch(() => false);
    } else setMessage(reply.error || "Couldn't submit your card. Try again.");
    setSubmitting(false);
  }

  const played = card.mine.slice(0, par.length).flatMap((s, h) => (s === null ? [] : [{ s, p: par[h] }]));
  const toPar = played.reduce((sum, x) => sum + x.s - x.p, 0);
  const notice = (
    <View style={styles.notice}>
      {scoring.hasPending && <Text style={styles.noticeText} accessibilityLiveRegion="polite">{scoring.waitingToSend ?? "Waiting for score changes to be confirmed."}</Text>}
      {scoring.problem && <Text style={[styles.noticeText, styles.bad]} accessibilityRole="alert">{scoring.problem}</Text>}
      {keptByOther && seat && <Text style={styles.noticeText}>{first(seat.keeperName)} is keeping score for your group. Your scores show here as they go in.</Text>}
      {iKeep && seat && groupOpen.length > 0 && <Text style={styles.noticeText}>You're the scorekeeper. Submit Round submits for {seat.others.map((p) => first(p.name)).join(", ")} too.</Text>}
      {!locked && attesting && !card.attesterId && <Text style={styles.noticeText}>An attester is required to submit. Contact your organizer.</Text>}
      {locked && <Text style={styles.noticeText}>Your card has been submitted.</Text>}
      {!!message && <Text style={[styles.noticeText, styles.bad]} accessibilityRole="alert">{message}</Text>}
    </View>
  );
  return (
    <View style={styles.panel}>
      <Text style={styles.heading}>{`Round ${round} Scorecard`}</Text>
      <Text style={styles.text}>{locked ? "Your card has been submitted." : keptByOther && seat ? `${first(seat.keeperName)} is keeping score for your group.` : played.length ? `${toParText(toPar)} thru ${played.length}` : iKeep ? "You're keeping score for your group." : attesting && attestee ? `You keep score for ${nameOf(attestee)} too.` : "Enter your score hole by hole."}</Text>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.buttonText}>{locked || keptByOther ? "View Scorecard" : played.length ? "Keep Scoring" : "Open Scorecard"}</Text>
      </Pressable>
      {/* The round sheet as a full page over the tournament (this page scrolls, so the tuck-away sheet can't sit in it). */}
      <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setOpen(false)}>
        <ScoringSheet page={{ onBack: () => setOpen(false) }} open onOpenChange={() => {}} initialView={locked ? "card" : "scoring"}
          people={iKeep && seat && keeper ? [me, ...seat.players.filter((id) => id !== me)].map((id) => ({ key: id, name: nameOf(id), strokes: keeper.strokes[id] }))
            : [{ key: me, name: myName, strokes: card.mine }, ...(attestee ? [{ key: attestee, name: nameOf(attestee), strokes: card.kept }] : [])]}
          meKey={me} myName={myName} par={par} range={[0, par.length]} startHole={startHole} stats={false} myStats={NO_STATS} onMyStats={() => {}}
          onStrokes={(key, hole, strokes) => { if (iKeep) scoring.setFor(key, hole, strokes); else if (key === me) scoring.setStrokes(hole, strokes); else scoring.setKept(key, hole, strokes); }}
          // Submit Hole: my score, then the score I keep for my player (score only).
          onSubmitHole={(hole, entry) => {
            // Scorekeeper: every open card in the group, mine included, goes through the scorekeeper's own save.
            if (iKeep) { for (const id of entry.changed) if (groupOpen.includes(id)) scoring.setFor(id, hole, entry.strokes[id]); return; }
            if (entry.changed.includes(me)) scoring.setStrokes(hole, entry.strokes[me]);
            if (attestee && entry.changed.includes(attestee)) scoring.setKept(attestee, hole, entry.strokes[attestee]);
          }}
          rows={iKeep && keeper ? keeper.rows : { [me]: card.own, ...(card.attest && attestee ? { [attestee]: card.attest } : {}) }}
          canSubmit={(iKeep && keeper ? groupOpen.length > 0 && keeper.ready : !keptByOther && !locked && card.ready) && !scoring.hasPending && !scoring.problem} cardNotice={notice}
          onSubmit={() => void submit()} submitting={submitting}
          locked={keptByOther || submitting || (iKeep ? groupOpen.length === 0 : sheetLocked)}
          lockedPeople={iKeep && seat ? seat.players.filter((id) => !groupOpen.includes(id)) : locked ? [me] : undefined} submitted={locked}
          // Scores waiting on this phone: said on the hole too, not only on the Round Summary.
          holeExtra={() => (scoring.hasPending && scoring.waitingToSend ? <Text style={styles.waiting} accessibilityLiveRegion="polite">{scoring.waitingToSend}</Text> : null)}
          liveProfile={{ profileId: me, expectedKey: `tourney:${tournament.id}:${round}` }}
          onFinish={() => {}} holeAlert={() => false} game={null} gameFits={false} sideGames={undefined} inputs={[]} onPick={() => {}} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12, marginTop: 12, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.avatarGold },
  heading: { fontFamily: fonts.bold, fontSize: 20, color: colors.avatarGold },
  text: { fontFamily: fonts.regular, color: colors.cream, fontSize: 15 },
  button: { alignSelf: "stretch", height: 46, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.35), backgroundColor: withAlpha(colors.cream, 0.1) },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  pressed: { opacity: 0.75 },
  notice: { gap: 6 },
  noticeText: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  waiting: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink, padding: 12, textAlign: "center" },
  bad: { fontFamily: fonts.bold, color: colors.error },
});
