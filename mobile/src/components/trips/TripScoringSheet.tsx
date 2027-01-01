import { useEffect, useRef, useState } from "react";
import { sideHoles, type SideKind } from "@/lib/platform/tripSideGames";
import { useSideDistances } from "~/lib/useSideDistances.ts";
import { SideDistanceBox } from "./TripSideGames.tsx";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useCourse3dFolder } from "~/lib/useCourse3dFolder.ts";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HoleCard } from "@/lib/platform/golfGps/shots/card";
import { holesNeededLabel, holesNeedingShots } from "@/lib/platform/golfGps/shots/complete";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { GpsHoleScreen } from "~/components/gps/GpsHoleScreen.tsx";
import { prefetchCourse3dList } from "~/components/gps/Hole3dView.tsx";
import { becomesManual, statsWithHole } from "~/lib/gpsCard.ts";
import { useGpsRound } from "~/lib/useGpsRound.ts";
import { Text } from "~/components/Text.tsx";
import { cardDone } from "@/lib/platform/roundScoring";
import { holeEditable, openCorrectionHoles, type TripCorrections } from "@/lib/platform/tripCorrections";
import { delayLabel, tripCardCheck, type HoleEntryInput, type TripRoundScoring } from "@/lib/platform/tripScoring";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { HoleGame } from "~/components/round/HoleGame.tsx";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { allowsDoubles, gameDef } from "@/lib/platform/roundGames";
import { holePickMissing } from "@/lib/platform/roundScoring";
import { isSideOnly, tripSideGamesOf, tripWolves, type TripGame } from "@/lib/platform/tripGames";
import { sideGamesOn as sidePicksOn } from "@/lib/platform/sideGames";
import { useTripGames } from "~/lib/useTripGames.ts";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { useTripCorrections } from "~/lib/useTripCorrections.ts";
import { usePressChoices } from "~/lib/usePressChoices.ts";
import { pressRun, type PressMatchSetup } from "@/lib/platform/tripPress";
import { ownStrokes } from "@/lib/platform/tripResults/holes";
import { useTripScoring } from "~/lib/useTripScoring.ts";
import { useTripScorekeeping } from "~/lib/useTripScorekeeping.ts";
import { scorekeeperRefusal, scorekeeperRows, scorekeeperSeat, scorekeeperSubmitFromJson } from "@/lib/platform/tripScorekeeping";
import { apiRaw } from "~/lib/api.ts";
import type { TripBallSide, TripSharedBall } from "@/lib/platform/sharedBall";
import { ballRefusal, ballRow, ballSubmitFromJson, sideName } from "@/lib/platform/sharedBall";
import { emptyStats } from "~/lib/useRoundScoring.ts";
import { SideKeeper } from "~/components/round/SideKeeper.tsx";
import { TripCorrectionsPanel } from "./TripCorrections.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { showToast } from "~/components/Toast.tsx";

const holeList = (holes: number[]) => holes.length === 1 ? `hole ${holes[0]}` : `holes ${holes.slice(0, -1).join(", ")} and ${holes.at(-1)}`;

/**
 * Player & Attest scoring in the app (project_specs.md Golf Trips part 2d slice 3): the same native tuck-in sheet as Play,
 * two across (my score and the player I attest). Every hole starts at par and saves on Submit Hole. Shown only to
 * a member seated in today's round with an attestee and once the organizer has confirmed the course's 18 pars.
 *   - Every change is saved on this phone first (per account, trip and round) and sent when there's a connection; a phone
 *     signed in to another account never sends them (useTripScoring / tripScoringTransport).
 *   - The status line: Saved locally · Pending sync / Synced / Verified / Conflict / Submitted. My score is checked against
 *     what my attester entered for me, hole by hole; the row I keep is checked against my attestee's own card. Each hole
 *     is green / red / grey on the hole chips and the Round Summary (owner 2026-12-30, lib/platform/holeStatus.ts).
 *   - Submit Round only once the card is complete, synced and BOTH rows are green on all 18 (my attester agrees with
 *     me, and my attestee's card agrees with the row I keep; a withdrawn attestee's row isn't needed); the server checks again.
 *   - Scorekeeper rounds (owner 2026-12-30, docs/architecture/scoring-modes.md): the group's scorekeeper sees every player
 *     in the group as a row beside theirs (score only for the others), and Submit Round submits for the whole group.
 *     Everyone else sees their own row, read only, with "{Name} is keeping score for your group."
 *   - Alternate Shot, Scramble, Chapman (owner 2026-12-30, lib/platform/sharedBall.ts): the same sheet with one row per
 *     side ("Cam / Drew"). One player enters it, their partners see it read only and can take over (SideKeeper).
 *   - Corrections (slice 4): after submitting I can ask to correct holes; once the organizer approves, only those holes
 *     of my card reopen, my attester enters them again (made for that request) and I resubmit. Locked holes never change.
 */
export function TripScoringSheet({ tripId, profileId, initial, initialCorrections, onVisibilityChange, openAtStart = false, openSignal = 0, onSubmitted, match, statsOn = true, sideGames = [], press = [], withdrawn = [], ballRound = false, gps: gpsSetting = null, onBarChange }: { /** The scorecard bar came on screen / went away (submitted, or still waiting to show). */ onBarChange?: (showing: boolean) => void; tripId: string; profileId: string; initial: TripRoundScoring; initialCorrections?: TripCorrections | null; onVisibilityChange?: (open: boolean) => void;
  /** GPS Scoring covers this round (lib/platform/tripGpsRounds.ts): shots needed on every hole, and may I move a saved tee or pin. */ gps?: { required: boolean; mayMove: boolean } | null;
  /** A one-ball format (Alternate Shot, Scramble, Chapman): wait to hear who keeps each side's score before showing a card. */ ballRound?: boolean;
  /** This round asks for putts, fairways and greens (owner 2026-12-09: stats on / off per round). */ statsOn?: boolean;
  /** Profile ids of players who withdrew (WD): a withdrawn attestee's row never blocks my Submit Round. */ withdrawn?: string[];
  /** Longest Drive / Closest to the Pin on (Extras): their holes ask for my distance (owner 2026-12-16). */ sideGames?: SideKind[];
  /** Balata Press round (owner 2026-12-17): its matches, so a won hole asks Bank or Press. */ press?: PressMatchSetup[];
  /** The trip's board (everyone's scores), for Wolf's Who's Losing on the game picks. */ match?: GolfMatchPreview | null;
  /** Start round → Open scorecard: the sheet opens straight away. */
  openAtStart?: boolean;
  /** Home's My Day tapped on my live round: each new number opens the sheet (no remount, nothing resets). */
  openSignal?: number;
  /** After-round recap: the card went in (project_specs.md "After-round recap"). */ onSubmitted?: (roundId: string) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [sheetOpen, setSheetOpen] = useState(openAtStart);
  // Only a new tap opens it: coming back to a tab never reopens it by itself (owner 2026-12-20).
  const seenSignal = useRef(openSignal);
  useEffect(() => { if (openSignal !== seenSignal.current) { seenSignal.current = openSignal; setSheetOpen(true); } }, [openSignal]);
  useEffect(() => { if (openAtStart) setSheetOpen(true); }, [openAtStart]);
  useEffect(() => { onVisibilityChange?.(sheetOpen); return () => onVisibilityChange?.(false); }, [sheetOpen, onVisibilityChange]);
  // Each hole's yards from the round's tees (owner 2026-12-20: the trip scorecard showed "- YDS").
  const yardage = useRoundYards(initial.pars?.courseRef ?? null, initial.pars?.tee ?? null);
  // The GPS spot top left (owner 2026-12-29): this course's 3D holes, when it has them.
  const folder3d = useCourse3dFolder(initial.pars?.courseRef ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const score = useTripScoring(tripId, profileId, initial);
  // How this round is scored (Scorekeeper / Individual / Attesting) and my group's scorekeeper.
  const keeping = useTripScorekeeping(tripId, initial.roundNumber);
  const corr = useTripCorrections(tripId, profileId, initial.roundNumber, initialCorrections);
  // Trip games (owner 2026-12-02): this round's game picks are made here, where scores go in, like Play.
  const tripGames = useTripGames(tripId);
  const side = useSideDistances(tripId, sideGames.length > 0);
  const pressChoices = usePressChoices(tripId, initial.roundId, initial.roundNumber, initial.press, press.length > 0);
  // Holes the organizer changed on my card (Trip Settings → Scorecards): shown on the card (owner 2026-11-30).
  // Must stay ABOVE the early return below: a hook after it crashes the page once scores load ("Rendered more hooks").
  const [changedHoles, setChangedHoles] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    void apiRaw<{ edits?: { golferProfileId: string; hole: number }[] }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/organizer?round=${initial.roundNumber}`).then((r) => {
      if (live) setChangedHoles([...new Set((r.body?.edits ?? []).filter((e) => e.golferProfileId === profileId).map((e) => e.hole))].sort((a, b) => a - b));
    });
    return () => { live = false; };
  }, [tripId, profileId, initial.roundNumber, sheetOpen]);
  // GPS Scoring (owner 2026-12-30): my own shots, one hole at a time, over the 3D hole.
  const gps = useGpsRound(initial.roundId, gpsSetting && !ballRound ? initial.pars?.courseRef ?? null : null, undefined, { tripId, mayMove: gpsSetting?.mayMove === true });
  const [gpsHole, setGpsHole] = useState<number | null>(null);
  const [gpsOpen, setGpsOpen] = useState(false);
  useEffect(() => { if (gpsSetting) prefetchCourse3dList(); }, [gpsSetting]);
  const view = score.view;
  const pars = score.scoring.pars?.pars ?? [];
  // A Scorekeeper round has no attesting, whatever the old switch says.
  const attestationRequired = score.scoring.attestationRequired !== false && keeping.keeping?.mode !== "scorekeeper";
  // A shared ball: one row per side, never a card each.
  // Wait for a real answer (the server's, or the one kept on this phone), never the no-signal guess: the guess has no
  // sides, so it would show an ordinary card each.
  if (ballRound && !keeping.answered) return null;
  const ball = keeping.ball, ballSide = ball?.sides.find((s) => s.players.includes(profileId)) ?? null;
  if (!view || pars.length !== 18 || (attestationRequired && !view.seat.attesteeId && !ballSide)) return null;
  // A round with attesting off is Individual or Scorekeeper: wait to know which before showing a card (a player who
  // isn't the scorekeeper must never get an Individual card to type into).
  if (!attestationRequired && !keeping.loaded) return null;
  const { card, seat } = view;
  const gpsReady = gps.state.status === "ready" ? gps.state : null;
  const keeperSeat = scorekeeperSeat(score.scoring, keeping.keeping, profileId);
  // I keep everyone's score / someone else keeps mine / an ordinary round.
  const iKeep = keeperSeat?.iKeep === true, kept = keeperSeat !== null && !keeperSeat.iKeep;
  const firstOf = (name: string) => name.trim().split(/\s+/)[0] || name;
  const attesteeId = view.seat.attesteeId;
  const attesterName = score.scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === seat.attesterId)?.displayName ?? "your attester";
  const myStats: MyStats = { putts: card.putts, fairways: card.fairways, greens: card.greens, penalties: card.penalties };
  const ops = score.ops ?? [];
  const open = openCorrectionHoles(corr.corrections, profileId, attesteeId);
  const attesteeSubmitted = score.scoring.groups.flatMap((g) => g.players).some((p) => p.profileId === attesteeId && p.submittedAt !== null);
  const reopened = (open.own?.length ?? 0) > 0 || (open.attest?.length ?? 0) > 0;
  const conflicts = ops.filter((op) => op.status === "conflict");
  const rejected = ops.filter((op) => op.status === "rejected");
  // Holes of mine still on this phone (waiting to send, or changed on another phone): grey until the server has them.
  const waitingHoles = (kind: "own" | "attest") => ops.filter((op) => op.kind === kind && op.status !== "rejected").map((op) => op.entry.hole);
  const check = tripCardCheck(seat, card, { connected: score.connected && !score.problem, pending: ops.some((op) => op.status === "pending"), conflict: conflicts.length > 0,
    complete: cardDone({ range: [0, 18], par: pars, ...myStats, stats: statsOn }) }, attestationRequired,
    { pendingOwn: waitingHoles("own"), pendingAttest: waitingHoles("attest"), attesteeOut: !!attesteeId && withdrawn.includes(attesteeId) });
  // The scorekeeper's other rows: each player's saved score with what is still on this phone on top.
  const keeperRows = iKeep && keeperSeat ? scorekeeperRows(score.scoring, keeperSeat.others, ops, score.connected && !score.problem) : null;
  const rows = { [profileId]: check.own, ...(check.attest && attesteeId ? { [attesteeId]: check.attest } : {}), ...(keeperRows?.rows ?? {}) };

  const ownEntry = (hole: number, stats: MyStats = myStats): HoleEntryInput => ({ hole: hole + 1, strokes: card.holes[hole], putts: stats.putts[hole], fairway: pars[hole] === 3 ? null : stats.fairways[hole], green: stats.greens[hole], penaltyFairway: stats.penalties[hole]?.fairway ?? false, penaltyGreen: stats.penalties[hole]?.green ?? false });
  const send = async (kind: "own" | "attest", entry: HoleEntryInput) => {
    if (kind === "attest" && !attestationRequired) return;
    // Only holes that may change: everything before submitting; after that, only a correction's approved holes.
    const editable = kind === "own" ? holeEditable(open.own, seat.submitted, entry.hole) : holeEditable(open.attest, attesteeSubmitted, entry.hole);
    if (!editable) { showToast(kind === "own" ? "Hole locked. Your card is submitted. Request a correction to change a hole." : "Hole locked. That card is submitted, so this hole can't change."); return; }
    // Re-attesting a reopened golfer: only an entry made now, for their approved correction, carries its id.
    const madeFor = kind === "attest" && open.attestRequestId && open.attest?.includes(entry.hole) ? open.attestRequestId : undefined;
    setMessage(null);
    try { await score.edit(kind, entry, madeFor); } catch { showToast("Couldn't save. Try again when your phone can save scores."); }
  };
  const statsChanged = (next: MyStats) => {
    const index = next.putts.findIndex((_, i) => next.putts[i] !== myStats.putts[i] || next.fairways[i] !== myStats.fairways[i] || next.greens[i] !== myStats.greens[i] || JSON.stringify(next.penalties[i]) !== JSON.stringify(myStats.penalties[i]));
    if (index >= 0) void send("own", ownEntry(index, next));
  };
  /** Scorekeeper: submit the round for the whole group, once everything on this phone has reached the server. */
  const submitGroup = async () => {
    if (!keeperSeat) return;
    setSubmitting(true);
    const fail = (text: string) => { setSubmitting(false); setMessage(text); showToast(`Couldn't submit. ${text}`); };
    if (!(await score.flush())) { fail("Scores are still being saved. Try again in a moment."); return; }
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/scorekeeping`, { method: "POST", body: { action: "submit", groupId: keeperSeat.groupId, expectedProfileId: profileId } });
    if (reply.status < 200 || reply.status >= 300 || !reply.body?.ok) { fail(reply.body?.error || "Try again when you're online."); return; }
    const result = scorekeeperSubmitFromJson(reply.body);
    if (!result) { fail("Couldn't confirm the round went in. Refresh and check."); return; }
    await score.refresh();
    if (result.status === "rejected") { fail(scorekeeperRefusal(result, (id) => firstOf(keeperSeat.others.find((p) => p.profileId === id)?.displayName ?? (id === profileId ? "You" : "Player")))); return; }
    setSubmitting(false); setMessage("");
    setSheetOpen(false); onSubmitted?.(score.scoring.roundId);
  };
  const submit = async () => {
    if (iKeep) { await submitGroup(); return; }
    setSubmitting(true);
    // The last shots go in first: a round that requires GPS is checked on the server too.
    if (gpsReady) {
      const missing = gpsSetting?.required ? holesNeedingShots(gpsReady.holes, pars.map((_, i) => i + 1)) : [];
      if (missing.length) { const text = `This round needs GPS shots. ${holesNeededLabel(missing)}.`; setSubmitting(false); setMessage(text); showToast(text); return; }
      if (await gps.flush() > 0 && gpsSetting?.required) { const text = "Your shots are still being saved. Try again in a moment."; setSubmitting(false); setMessage(text); showToast(text); return; }
    }
    const result = await score.submit(open.own ?? [], statsOn);
    await corr.refresh();
    setSubmitting(false);
    setMessage(result.message);
    if (!result.ok) showToast(`Couldn't submit. ${result.message}`);
    else { setSheetOpen(false); onSubmitted?.(score.scoring.roundId); }
  };

  const cardNotice = <View style={styles.notice}>
    {ballRound && keeping.installed && !ball && <Text style={styles.text}>This round is one ball a side, but its matchups aren't set. Ask the organizer to set them in Trip Settings so your side shares one score.</Text>}
    {kept && keeperSeat && <Text style={styles.text}>{firstOf(keeperSeat.keeperName)} is keeping score for your group. Your scores show here as they go in.</Text>}
    {iKeep && keeperSeat && !seat.submitted && <Text style={styles.text}>You're the scorekeeper. Submit Round submits for {keeperSeat.others.map((p) => firstOf(p.displayName)).join(", ")} too.</Text>}
    {score.scoring.delay && <Text style={[styles.status, styles.bad]} accessibilityLiveRegion="polite">{`Play suspended: ${delayLabel(score.scoring.delay)}. Scores can still go in.`}</Text>}
    {changedHoles.length > 0 && <Text style={styles.text}>Changed by the organizer: hole{changedHoles.length > 1 ? "s" : ""} {changedHoles.join(", ")}.</Text>}
    <Text style={[styles.status, check.status === "Verified" || check.status === "Submitted" ? styles.good : check.status === "Conflict" ? styles.bad : null]} accessibilityLiveRegion="polite">
      {score.problem || check.status}
    </Text>
    {/* Who to talk to (the Round Summary's lines under the card say which holes; owner 2026-12-30: both rows must match). */}
    {attestationRequired && !seat.submitted && check.own.mismatch.length > 0 && <Text style={[styles.text, styles.bad]}>Your score on {holeList(check.own.mismatch)} doesn't match what {attesterName} has for you. Check with them and fix whichever is wrong.</Text>}
    {attestationRequired && !seat.submitted && check.mine.waiting.length > 0 && <Text style={styles.text}>Waiting for {attesterName} to enter {holeList(check.mine.waiting)} for you.</Text>}
    {!seat.submitted && check.attest && check.attest.mismatch.length > 0 && <Text style={[styles.text, styles.bad]}>Your score for {seat.attesteeName ?? "your player"} on {holeList(check.attest.mismatch)} doesn't match their card. Check with them and fix whichever is wrong.</Text>}
    {!seat.submitted && check.attest && check.theirs.waiting.length > 0 && <Text style={styles.text}>Waiting for {seat.attesteeName ?? "your player"} to enter {holeList(check.theirs.waiting)}.</Text>}
    {rejected.length > 0 && <Text style={[styles.text, styles.bad]}>A score was refused because the card is locked. It wasn't saved.</Text>}
    {conflicts.map((op) => <View key={op.key} style={styles.conflict}>
      <Text style={styles.text}>Hole {op.entry.hole} · {op.kind === "own" ? "Your score" : op.kind === "keeper" ? firstOf(keeperSeat?.others.find((p) => p.profileId === op.scoredProfileId)?.displayName ?? "A player") : seat.attesteeName} was changed on another phone.</Text>
      <Text style={styles.text}>Mine: {op.entry.strokes ?? "—"} · Saved: {op.server?.entry.strokes ?? "—"}</Text>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => void score.resolve(op.key, "mine")}><Text style={styles.action}>Keep mine</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => void score.resolve(op.key, "saved")}><Text style={styles.action}>Use saved</Text></Pressable>
      </View>
    </View>)}
    {open.own && open.own.length > 0 && <Text style={styles.text}>Correction approved: you can change {holeList(open.own)}; the rest of your card stays locked.</Text>}
    {attestationRequired && open.attest && open.attest.length > 0 && <Text style={styles.text}>{seat.attesteeName ?? "Your player"}'s correction was approved: enter {holeList(open.attest)} again for them.</Text>}
    {message && <Text style={styles.text}>{message}</Text>}
    {corr.corrections && <TripCorrectionsPanel corrections={corr.corrections} profileId={profileId} groupId={seat.groupId} submitted={seat.submitted}
      act={async (body) => { const result = await corr.act(body); await score.refresh(); return result; }} />}
  </View>;

  // My games this round that have something to tap on a hole (Wolf partner, Vegas pairs, Daytona, BBB, 3-putts, doubles).
  // A tap never locks the card while it saves (owner 2026-12-20): saves queue on the phone and send in order.
  // Scorekeeper: which cards are still open. A correction reopens one player's card after the round went in; the
  // scorekeeper is the one who fixes it and submits again, so their sheet opens for that player alone.
  const myCardOpen = !seat.submitted || reopened;
  const openOthers = iKeep && keeperSeat ? keeperSeat.others.filter((p) => !p.submitted) : [];
  const lockedPeople = iKeep && keeperSeat ? [...(myCardOpen ? [] : [profileId]), ...keeperSeat.others.filter((p) => p.submitted).map((p) => p.profileId)] : undefined;
  // A refused scorekeeper score (that card went in, or the scorecard was handed to someone else) is only reported; it
  // never locks the sheet. Anything else refused does, as before.
  const blocking = rejected.filter((op) => op.kind !== "keeper");
  // Someone else keeps my score: my card is read only.
  const sheetLocked = kept || (iKeep ? !myCardOpen && openOthers.length === 0 : !myCardOpen) || submitting || Boolean(score.problem) || conflicts.length > 0 || blocking.length > 0;
  // The group can be submitted when every OPEN card is whole and saved: mine (unless it is already in), and every
  // other player's who hasn't withdrawn.
  const groupReady = iKeep && keeperSeat && keeperRows
    ? (myCardOpen ? check.ready || (reopened && check.verified && check.own.done) : check.verified) && (myCardOpen || openOthers.length > 0)
      && openOthers.filter((p) => !withdrawn.includes(p.profileId)).every((p) => keeperRows.rows[p.profileId].done)
    : false;
  const mainPicks = (g: TripGame) => Boolean((gameDef(g.config.id).holeInput && !(g.config.id === "snake" && g.config.snakeTrack === "stats"))
    || (g.config.id === "vegas" && g.config.vegasTeams === "hole") || (g.config.doubles && allowsDoubles(g.config.id)));
  const hasPicks = (g: TripGame) => mainPicks(g) || !!g.config.sideGames;
  // A side-games-only card shows just on its holes (greenie par 3s, drive / pin holes).
  const onHole = (g: TripGame, hole: number) => mainPicks(g) || sidePicksOn(tripSideGamesOf(g, pars), hole, pars).length > 0;
  const myGames = tripGames.games.filter((g) => g.round === initial.roundNumber && g.started !== false && g.players.includes(seat.myName) && hasPicks(g));
  const sideBoxes = (hole: number) => sideGames.filter((kind) => sideHoles(kind, pars).includes(hole + 1)).map((kind) => (
    <SideDistanceBox key={kind} kind={kind} locked={seat.submitted && !reopened}
      value={side.distances.find((d) => d.round === initial.roundNumber && d.hole === hole + 1 && d.kind === kind && d.profileId === profileId)?.distance ?? null}
      onSave={(distance) => side.save(initial.roundNumber, hole + 1, kind, profileId, distance)} />
  ));
  // Balata Press (owner 2026-12-17): matches with someone from my group. A won hole asks Bank or Press; anyone scoring
  // the group can choose, and the choice stays on that hole (tap again to change it).
  const myGroup = score.scoring.groups.find((g) => g.players.some((p) => p.profileId === profileId));
  const nameOf = (id: string) => score.scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === id)?.displayName.split(/\s+/)[0] ?? "Player";
  const pressBoxes = (hole: number) => press.filter((m) => myGroup && [...m.a, ...m.b].some((id) => myGroup.players.some((p) => p.profileId === id))).flatMap((m) => {
    const ids = [...m.a, ...m.b];
    const gross = Object.fromEntries(ids.map((id) => [id, ownStrokes(score.scoring, id, 18)]));
    const decisions = pressChoices.choices.filter((c) => c.matchKey === m.key);
    const run = pressRun({ a: m.a, b: m.b, gross, strokes: m.strokes, startHole: m.startHole, decisions });
    const at = run.order.indexOf(hole + 1);
    const played = run.result.holes[at];
    const asking = run.awaiting?.hole === hole + 1 ? run.awaiting : null;
    // A hole already decided: its winner and choice, from the scored match.
    const winner = asking ? asking.winner : played?.winner === "a" ? 0 : played?.winner === "b" ? 1 : null;
    if (winner === null || (!asking && (at === run.order.length - 1 || !decisions.some((c) => c.hole === hole + 1)))) return [];
    const margin = asking ? asking.margin : played!.margin;
    const chosen = asking ? undefined : played!.pressed;
    const scores = asking ? asking.scores : ids.map((id) => gross[id][hole] as number);
    const side = (winner === 0 ? m.a : m.b).map(nameOf).join(" & ");
    return [<View key={`press:${m.key}`} style={styles.game}>
      <Text style={styles.gameName}>Balata Press</Text>
      <Text style={styles.text}>{side} won by {margin}</Text>
      <View style={styles.pressRow}>
        {([[false, "Bank 1"], [true, `Press ${margin}`]] as const).map(([pressIt, label]) => (
          <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: chosen === pressIt, disabled: sheetLocked }} disabled={sheetLocked}
            onPress={() => void pressChoices.choose(m.key, hole + 1, pressIt, scores)}
            style={({ pressed }) => [styles.pressChoice, chosen === pressIt && styles.pressChoiceOn, pressed && { opacity: 0.8 }]}>
            <Text style={[styles.pressChoiceText, chosen === pressIt && styles.pressChoiceTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {pressChoices.error && <Text style={[styles.text, styles.bad]}>{pressChoices.error}</Text>}
    </View>];
  });
  const pressWaiting = press.flatMap((m) => {
    const ids = [...m.a, ...m.b];
    const run = pressRun({ a: m.a, b: m.b, gross: Object.fromEntries(ids.map((id) => [id, ownStrokes(score.scoring, id, 18)])), strokes: m.strokes, startHole: m.startHole, decisions: pressChoices.choices.filter((c) => c.matchKey === m.key) });
    return run.awaiting && myGroup && ids.some((id) => myGroup.players.some((p) => p.profileId === id)) ? [run.awaiting.hole] : [];
  });
  const holeExtra = (hole: number) => [...pressBoxes(hole), ...sideBoxes(hole), ...myGames.filter((g) => onHole(g, hole)).map((g) => (
    <View key={g.key} style={styles.game}>
      <Text style={styles.gameName}>{isSideOnly(g) ? "Side Games" : gameDef(g.config.id).name}</Text>
      <HoleGame wolf={match ? tripWolves(match, g)[hole] : undefined} game={isSideOnly(g) ? null : g.config} gameFits sideGames={tripSideGamesOf(g, pars)} hole={hole} range={[0, 18]} par={pars}
        photos={g.players.map((n) => match?.leaderboard.find((r) => r.golfer.name === n)?.golfer.avatarUrl)}
        names={g.players.map((n) => n.split(/\s+/)[0])} input={g.inputs[hole] ?? {}} onChange={(next) => tripGames.pick(g.key, hole, next)} locked={sheetLocked} />
    </View>
  ))];

  /** Scorekeeper: another player's score on a hole (strokes only). Saved on this phone first, like every trip score. */
  const keep = (playerId: string, hole: number, strokes: number | null) => {
    if (keeperSeat?.others.find((p) => p.profileId === playerId)?.submitted) { showToast("Hole locked. That card is submitted."); return; }
    setMessage(null);
    void score.edit("keeper", { hole: hole + 1, strokes }, undefined, playerId).catch(() => showToast("Couldn't save. Try again when your phone can save scores."));
  };
  const others = iKeep && keeperSeat && keeperRows ? keeperSeat.others.map((p) => ({ key: p.profileId, name: p.displayName, strokes: keeperRows.strokes[p.profileId] })) : [];
  if (ball && ballSide) return ballSheet(ball, ballSide);
  const mayPlot = gpsReady !== null && !sheetLocked && !kept;
  const gpsSaved = (hole: number) => gpsReady?.holes.find((h) => h.hole === hole + 1);
  const openGps = (hole: number) => {
    setGpsHole(hole); setGpsOpen(true);
    // Said once per trip on this phone: anyone with the watch link sees these shots.
    const key = `balata-gps-live-note:${tripId}`;
    void AsyncStorage.getItem(key).then((seen) => { if (!seen) { showToast("Your shots show on Balata Live."); void AsyncStorage.setItem(key, "1"); } }).catch(() => {});
  };
  const submitGpsHole = (shots: HoleShots, hole: HoleCard) => {
    if (gpsHole === null) return;
    gps.submitHole(shots);
    void send("own", { ...ownEntry(gpsHole, statsOn ? statsWithHole(myStats, gpsHole, hole) : myStats), strokes: hole.strokes });
    // The next hole without a score, in my group's playing order.
    const start = (myGroup?.startHole ?? 1) - 1, order = pars.map((_, i) => (start + i) % pars.length);
    const next = order.slice(order.indexOf(gpsHole) + 1).find((h) => card.holes[h] == null);
    if (next === undefined) setGpsOpen(false); else setGpsHole(next);
  };
  // Submitted = gone (owner 2026-12-31): Start Round brings the scorecard, Submit Round takes it away. Submit only goes
  // through once my row and the row I keep are both green, so nothing is left to do here; a wrong hole is the
  // organizer's to fix in Trip Settings. A scorekeeper keeps it until every card in the group is in, and a card the
  // organizer reopened brings it back for those holes.
  if (!myCardOpen && openOthers.length === 0) return null;
  return <><BarShowing onChange={onBarChange} /><ScoringSheet liveProfile={{ profileId, expectedKey: `trip:${tripId}:${initial.roundNumber}` }} open={sheetOpen} onOpenChange={setSheetOpen} referencePar
    canSubmit={kept ? false : iKeep ? groupReady : check.ready} lockedPeople={lockedPeople}
    people={[{ key: profileId, name: seat.myName, strokes: card.holes }, ...(attestationRequired && attesteeId ? [{ key: attesteeId, name: seat.attesteeName || "Player", strokes: card.opponentHoles }] : []), ...others]}
    meKey={profileId} par={pars} range={[0, 18]} stats={kept ? false : statsOn} myStats={myStats} onMyStats={statsChanged}
    onStrokes={(key, hole, strokes) => { if (key === profileId && becomesManual(gpsSaved(hole), strokes)) gps.markManual(hole + 1); if (key === profileId) void send("own", { ...ownEntry(hole), strokes }); else if (iKeep) keep(key, hole, strokes); else void send("attest", { hole: hole + 1, strokes }); }}
    // Submit Hole (owner 2026-12-29): my score and my stats go in as ONE entry, then the player I mark.
    onSubmitHole={(hole, entry) => {
      if (entry.changed.includes(profileId) && becomesManual(gpsSaved(hole), entry.strokes[profileId])) gps.markManual(hole + 1);
      if (entry.changed.includes(profileId) || entry.statsChanged) void send("own", { ...ownEntry(hole, entry.stats), strokes: entry.strokes[profileId] });
      if (attesteeId && entry.changed.includes(attesteeId)) void send("attest", { hole: hole + 1, strokes: entry.strokes[attesteeId] });
      // Scorekeeper: everyone else in the group, score only.
      for (const other of others) if (entry.changed.includes(other.key)) keep(other.key, hole, entry.strokes[other.key]);
    }}
    submitted={seat.submitted}
    gps={mayPlot ? { kind: "scoring", required: gpsSetting?.required === true, available: (hole) => gpsReady!.course.holes.some((h) => h.number === hole + 1),
      scored: (hole) => { const shots = gpsSaved(hole); return !!shots && shots.ending !== null && !shots.manual; }, onOpen: openGps } : folder3d ? { kind: "view", available: () => true, onOpen: (hole) => router.push({ pathname: "/courses/scout", params: { folder: folder3d, hole: String(hole + 1) } }) } : undefined}
    onFinish={() => {}} holeAlert={(h) => card.holes[h] != null && (myGames.some((g) => holePickMissing(g.config, g.inputs[h])) || pressWaiting.includes(h + 1))} holeExtra={holeExtra}
    game={null} gameFits={false} sideGames={undefined} inputs={[]} onPick={() => {}}
    onSubmit={() => void submit()} submitting={submitting} cardNotice={cardNotice} rows={rows}
    // My group's starting hole (1, 10 or a shotgun hole): the sheet plays in that order (owner 2026-12-30).
    startHole={myGroup?.startHole ?? 1}
    locked={sheetLocked} yardage={yardage} />
    {gpsHole !== null && mayPlot && <GpsHoleScreen visible={gpsOpen} hole={gpsHole + 1} par={pars[gpsHole]} gps={gps}
      partnerName={attestationRequired && attesteeId ? firstOf(seat.attesteeName || "Player") : undefined} partnerStrokes={attesteeId ? card.opponentHoles[gpsHole] : undefined}
      onPartnerStrokes={attestationRequired && attesteeId ? (strokes) => void send("attest", { hole: gpsHole + 1, strokes }) : undefined}
      onSubmitHole={submitGpsHole} onManualScore={gpsSetting?.required ? undefined : () => setGpsOpen(false)} onClose={() => setGpsOpen(false)} />}
  </>;

  /** Alternate Shot, Scramble, Chapman: the same sheet, one row per side. `side` is mine. */
  function ballSheet(round: TripSharedBall, side: TripBallSide) {
    const group = score.scoring.groups.find((g) => g.id === side.groupId);
    const playerOf = (id: string) => group?.players.find((p) => p.profileId === id);
    const nameOfSide = (s: TripBallSide) => sideName(s.players.map((id) => playerOf(id)?.displayName ?? "Player"));
    const here = round.sides.filter((s) => s.groupId === side.groupId);
    const mine = side.editorId === profileId, scorekeeper = round.mode === "scorekeeper";
    const kept = mine ? here.find((s) => s.id === side.keepsId) ?? null : null;
    const queued = score.ops ?? [], connected = score.connected && !score.problem;
    const out = (s: TripBallSide) => s.players.some((id) => withdrawn.includes(id));
    // My side or the side keeping my score has a withdrawn player: my row is no longer checked against their copy.
    const stopped = out(side) || here.some((s) => s.id === side.keptById && out(s));
    // My side, then (Attesting) the side I keep, or (Scorekeeper) every other side in the group.
    const shown = [{ side, copy: false }, ...(kept ? [{ side: kept, copy: true }] : []), ...(scorekeeper && mine ? here.filter((s) => s !== side).map((s) => ({ side: s, copy: false })) : [])];
    const lines = shown.map(({ side: s, copy }) => ({ side: s, copy, name: nameOfSide(s),
      // My own side is checked against the side that keeps it; the side I keep, against their own score.
      ...ballRow(score.scoring.entries, s, queued, connected, copy ? { by: side.id, against: s.id } : s === side && s.keptById && !stopped ? { by: s.id, against: s.keptById } : null) }));
    // The rows Submit Round waits for. A side with a withdrawn player has stopped: its card closes as it stands, the
    // copy kept of it isn't asked for, and it no longer keeps anyone's (the server's rule, golf_trip_shared_ball_fixes.sql).
    const needed = lines.filter((l) => !out(l.side) && !(l.copy && out(side)));
    const submitted = !!playerOf(profileId)?.submittedAt;
    // Submitted = gone (owner 2026-12-31), the same as an ordinary card.
    if (submitted) return null;
    const conflicts = queued.filter((op) => op.kind === "ball" && op.status === "conflict"), refused = queued.filter((op) => op.kind === "ball" && op.status === "rejected");
    const url = `/api/app/golf-trips/${encodeURIComponent(tripId)}/scorekeeping`;
    const enter = (key: string, hole: number, strokes: number | null) => {
      const line = lines.find((l) => l.side.id === key);
      if (!line) return;
      setMessage(null);
      void score.edit("ball", { hole: hole + 1, strokes }, undefined, key, line.copy ? side.id : undefined).catch(() => showToast("Couldn't save. Try again when your phone can save scores."));
    };
    const handTo = async (playerId: string) => {
      // Everything typed here goes in first: once a partner has the score, this phone's can't.
      if (mine && !(await score.flush())) { showToast("Scores are still being saved. Try again in a moment."); return; }
      const reply = await apiRaw<{ ok?: boolean; error?: string }>(url, { method: "POST", body: { action: "ball-editor", round: initial.roundNumber, groupId: side.groupId, sideId: side.id, profileId: playerId } });
      if (reply.status !== 200 || !reply.body?.ok) showToast(reply.body?.error || "Couldn't hand over. Try again when you're online.");
      await Promise.all([keeping.refresh(), score.refresh()]);
    };
    const send = async () => {
      setSubmitting(true);
      const fail = (text: string) => { setSubmitting(false); setMessage(text); showToast(`Couldn't submit. ${text}`); };
      if (!(await score.flush())) { fail("Scores are still being saved. Try again in a moment."); return; }
      const reply = await apiRaw<{ ok?: boolean; error?: string }>(url, { method: "POST", body: { action: "ball-submit", round: initial.roundNumber, groupId: side.groupId, sideId: side.id } });
      if (reply.status !== 200 || !reply.body?.ok) { fail(reply.body?.error || "Try again when you're online."); return; }
      const result = ballSubmitFromJson(reply.body);
      if (!result) { fail("Couldn't confirm the round went in. Refresh and check."); return; }
      await score.refresh();
      if (result.status === "rejected") { const other = here.find((s) => s.id === (result.reason === "mismatch" ? side.keptById : side.keepsId)); fail(ballRefusal(result, other ? nameOfSide(other) : "the other side")); return; }
      setSubmitting(false); setMessage("");
      setSheetOpen(false); onSubmitted?.(score.scoring.roundId);
    };
    const keeper = scorekeeper && !side.players.includes(side.editorId)
      ? <Text style={styles.text}>{`${(playerOf(side.editorId)?.displayName ?? "Your scorekeeper").split(/\s+/)[0]} is keeping score for your group.`}</Text>
      : <SideKeeper players={side.players.map((id) => ({ id, name: playerOf(id)?.displayName ?? "Player" }))} editorId={side.editorId} me={profileId} canChange={!submitted && !submitting && !scorekeeper} onPick={(id) => void handTo(id)} />;
    const notice = <View style={styles.notice}>
      {keeper}
      {score.scoring.delay && <Text style={[styles.status, styles.bad]} accessibilityLiveRegion="polite">{`Play suspended: ${delayLabel(score.scoring.delay)}. Scores can still go in.`}</Text>}
      {changedHoles.length > 0 && <Text style={styles.text}>Changed by the organizer: hole{changedHoles.length > 1 ? "s" : ""} {changedHoles.join(", ")}.</Text>}
      <Text style={[styles.status, submitted ? styles.good : null]} accessibilityLiveRegion="polite">{score.problem || (submitted ? "Submitted" : queued.length ? "Saved on this phone. Sending." : connected ? "Synced" : "Connecting")}</Text>
      {submitted && <Text style={styles.text}>If a hole is wrong, the organizer can fix it in Trip Settings.</Text>}
      {refused.length > 0 && <Text style={[styles.text, styles.bad]}>{`${holeList(refused.map((op) => op.entry.hole).sort((a, b) => a - b)).replace(/^h/, "H")} didn't go in: someone else is keeping that score now, or the card is submitted.`}</Text>}
      {conflicts.map((op) => <View key={op.key} style={styles.conflict}>
        <Text style={styles.text}>Hole {op.entry.hole} · {lines.find((l) => l.side.id === op.scoredProfileId)?.name ?? "A side"} was changed on another phone.</Text>
        <Text style={styles.text}>Mine: {op.entry.strokes ?? "—"} · Saved: {op.server?.entry.strokes ?? "—"}</Text>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => void score.resolve(op.key, "mine")}><Text style={styles.action}>Keep mine</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => void score.resolve(op.key, "saved")}><Text style={styles.action}>Use saved</Text></Pressable>
        </View>
      </View>)}
      {message && <Text style={styles.text}>{message}</Text>}
    </View>;
    return <><BarShowing onChange={onBarChange} /><ScoringSheet liveProfile={{ profileId, expectedKey: `trip:${tripId}:${initial.roundNumber}` }} open={sheetOpen} onOpenChange={setSheetOpen} referencePar
      people={lines.map((l) => ({ key: l.side.id, name: l.name, strokes: l.strokes }))} meKey={side.id} rows={mine ? Object.fromEntries(lines.map((l) => [l.side.id, l.status])) : undefined}
      par={pars} range={[0, 18]} stats={false} myStats={emptyStats()} onMyStats={() => {}} onStrokes={enter} submitted={submitted}
      gps={folder3d ? { kind: "view", available: () => true, onOpen: (hole) => router.push({ pathname: "/courses/scout", params: { folder: folder3d, hole: String(hole + 1) } }) } : undefined}
      onFinish={() => {}} holeAlert={(h) => lines[0].strokes[h] != null && myGames.some((g) => holePickMissing(g.config, g.inputs[h]))}
      holeExtra={(hole) => <View><View style={styles.side}>{keeper}</View>{holeExtra(hole)}</View>}
      game={null} gameFits={false} sideGames={undefined} inputs={[]} onPick={() => {}}
      canSubmit={mine && needed.every((l) => l.status.done)} mustScore={needed.length < lines.length ? needed.map((l) => l.side.id) : undefined} onSubmit={() => void send()} submitting={submitting} cardNotice={notice}
      startHole={group?.startHole ?? 1} locked={!mine || submitted || submitting || Boolean(score.problem) || conflicts.length > 0} yardage={yardage} /></>;
  }
}

/** Tells the trip page while the scorecard bar is really on screen, so room is held at the bottom only then (owner 2026-12-31). */
function BarShowing({ onChange }: { onChange?: (showing: boolean) => void }) {
  useEffect(() => { onChange?.(true); return () => onChange?.(false); }, [onChange]);
  return null;
}

/** The course's yards per hole for one tee (null until loaded, or when the course has none). */
export function useRoundYards(ref: string | null, tee: string | null): (number | null)[] | null {
  const [yards, setYards] = useState<(number | null)[] | null>(null);
  useEffect(() => {
    if (!ref || !tee) { setYards(null); return; }
    let live = true;
    void apiRaw<{ course?: { scorecard?: { number: number; yards?: Record<string, number> }[] } }>(`/api/courses/${encodeURIComponent(ref)}`).then((r) => {
      const holes = [...(r.body?.course?.scorecard ?? [])].sort((x, y) => x.number - y.number);
      const name = Object.keys(holes[0]?.yards ?? {}).find((n) => n.toLowerCase() === tee.toLowerCase());
      const list = name && holes.length === 18 ? holes.map((h) => h.yards?.[name] ?? null) : null;
      if (live) setYards(list?.some((y) => y !== null) ? list : null);
    });
    return () => { live = false; };
  }, [ref, tee]);
  return yards;
}

/** Why the scoring sheet isn't showing for today's round (or null when it is / there's no round today). */
export function tripScoringNote(scoring: TripRoundScoring | null, profileId: string): string | null {
  if (!scoring) return null;
  const me = scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === profileId);
  if (!me) return null;
  if ((scoring.pars?.pars?.length ?? 0) !== 18) return "Scoring opens once the organizer picks this round's course in Trip Settings.";
  if (scoring.attestationRequired !== false && !scoring.groups.flatMap((g) => g.players).some((p) => p.attesterProfileId === profileId)) return "You're not keeping anyone's score in today's group yet. The organizer sets attesters in Trip Settings.";
  return null;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  notice: { gap: 10 },
  side: { paddingHorizontal: 14 },
  game: { gap: 6 },
  pressRow: { flexDirection: "row", gap: 10 },
  pressChoice: { flex: 1, minHeight: 44, borderRadius: radius.control, borderWidth: 1, borderColor: colors.sheetInk, alignItems: "center", justifyContent: "center" },
  pressChoiceOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  pressChoiceText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.sheetInk },
  pressChoiceTextOn: { color: colors.ink },
  gameName: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: colors.sheetInk, textTransform: "uppercase" },
  conflict: { gap: 4 },
  status: { fontFamily: fonts.bold, fontSize: 16, color: colors.sheetInk },
  good: { color: colors.money.up },
  bad: { color: colors.error },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.sheetInk },
  actions: { flexDirection: "row", gap: 20 },
  action: { color: colors.raised, fontFamily: fonts.semibold, paddingVertical: 10 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
