import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppleStepper } from "~/components/AppleStepper.tsx";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { holeRange, holeYardsFor, playOrder, roundStats, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import type { PlayerRound, ShotResult } from "@/lib/platform/playerRounds";
import { wolvesFor, type HoleInput } from "@/lib/platform/roundGames";
import { orderPeople, picksByHole, roundGameView, roundPeople, type BoardPerson, snakeStatsInputs } from "@/lib/platform/roundBoard";
import { playBallSides, sideStrokes, withSideHoles, type PlaySide } from "@/lib/platform/playSharedBall";
import { sideName } from "@/lib/platform/sharedBall";
import { submitCard, holePickMissing } from "@/lib/platform/roundScoring";
import { gameMatchOutcome, gameRecap, playGamesRecap, playMatchRecap, sideGamesRecap } from "@/lib/platform/roundRecap";
import { firstName } from "@/lib/platform/roundSetupForm";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { Button } from "~/components/Button.tsx";
import { Card } from "~/components/Card.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { Leaderboard } from "~/components/round/Leaderboard.tsx";
import { LiveRecap, RoundRecapFor, type RecapExtra } from "~/components/RoundRecap.tsx";
import { recapIds } from "~/lib/roundRecap.ts";
import { SideKeeper } from "~/components/round/SideKeeper.tsx";
import { RoundSettings } from "~/components/round/RoundSettings.tsx";
import { LiveRoundSheet } from "~/components/friends/LiveRoundSheet.tsx";
import { PLAY_PEEK, ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { StartRoundPage } from "~/components/round/StartRoundPage.tsx";
import { playStartRoundData } from "~/lib/startRoundData.ts";
import { attestCheck, attestPartner, attestRows } from "@/lib/platform/playAttest";
import { TUCKED_HEIGHT } from "~/components/round/TuckSheet.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { readPhoneRound, saveBuiltPars, savePhoneRound, type PhoneRound } from "~/lib/roundStore.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useLiveRound } from "~/lib/useLiveRound.ts";
import { emptyStats, readMyStats, saveMyStats, useRoundScoring, type MyStats } from "~/lib/useRoundScoring.ts";
import type { HoleCard } from "@/lib/platform/golfGps/shots/card";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { GpsHoleScreen } from "~/components/gps/GpsHoleScreen.tsx";
import { prefetchCourse3dList } from "~/components/gps/Hole3dView.tsx";
import { becomesManual, statsWithHole } from "~/lib/gpsCard.ts";
import { useGpsRound } from "~/lib/useGpsRound.ts";
import { useCourse3dFolder } from "~/lib/useCourse3dFolder.ts";
import { useLiveStats } from "~/lib/useLiveStats.ts";

type Saved = { round: PlayerRound; members: { name: string; saved: boolean }[] };
const SUBMIT_ERRORS: Partial<Record<string, string>> = {
  not_installed: "Rounds can't be saved yet: the rounds database hasn't been set up. Your scores are kept in the round.",
};

/**
 * A round (website PlayRound's round screen; project_specs.md "Expo app Step 0 + Step 1", parts 1c/3a–3b): the course,
 * the live leaderboard with money, tap-a-name scorecards, and — for the scorekeeper — the Scoring sheet and Submit &
 * Save. A round with friends refreshes every few seconds; id "phone" = the round kept only on this phone.
 */
/** "C. Latto": first initial, last name (one name stays as it is); undefined when there's no name. */
function initialLast(name?: string | null): string | undefined {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!parts.length) return undefined;
  return parts.length > 1 ? `${parts[0][0]}. ${parts[parts.length - 1]}` : parts[0];
}

/** "Cade Barone" → "Cade B." (the Card, where space is tight; owner 2026-11-30). */
function firstInitial(name?: string | null): string | undefined {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!parts.length) return undefined;
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
}

export default function RoundScreen() {
  useLightStatusBar();
  const { id } = useLocalSearchParams<{ id: string }>();
  return id === "phone" ? <PhoneRoundScreen /> : <SharedRoundScreen id={id} />;
}

/** Who can ever score a round: the host, or everyone in an Everyone round (canScore adds: not ended, not yet submitted). */
const canEverScore = (round: SharedRound, me: string) => round.host === me || round.setup.scoring === "everyone";

/** Finish Round → Submit Without Stats (owner 2026-12-09): the card goes in with no stats. */
const noStats = (setup: PersonalRoundSetup): PersonalRoundSetup => ({ ...setup, stats: false, playerStats: undefined, statsTracked: undefined });

/** Submit & Save (website submitCard): my card, and the server saves every joined player's too. */
async function submitRound(setup: PersonalRoundSetup, strokes: (number | null)[], stats: MyStats, startedAt: string): Promise<{ ok: true; saved: Saved } | { ok: false; message: string }> {
  const card = submitCard({ par: setup.course.par, holes: setup.holes, strokes, ...stats, stats: roundStats(setup) });
  const reply = await apiJson<{ round?: PlayerRound; members?: Saved["members"] }>("/api/rounds/personal", { method: "POST", body: { setup, card, startedAt }, messages: SUBMIT_ERRORS });
  if (reply.ok && reply.body.round) return { ok: true, saved: { round: reply.body.round, members: reply.body.members ?? [] } };
  // attest_mismatch (owner 2026-12-07): the server says which holes don't match the partner's card.
  return { ok: false, message: !reply.ok && reply.code === null ? "No connection. Your scores are kept; try again when you're back online." : !reply.ok && (reply.code === "not_installed" || reply.code === "attest_mismatch") ? reply.error : "Couldn't save the round. Your scores are kept; try again." };
}

/** A round with friends (exported for the Play simulator's pretend round, project_specs.md Phase 3). */
export function SharedRoundScreen({ id, localKey }: { id: string;
  /** Name for what this phone keeps about the round (my stats). Default: the round id. The two-player
   *  simulator gives each pretend player their own, since both play on one phone. */
  localKey?: string }) {
  const local = localKey ?? id;
  const { state } = useLiveRound(id);
  const round = state.status === "ready" ? state.round : null;
  const me = state.status === "ready" ? state.me : null;
  // Scramble, Alternate Shot, Chapman: a side plays one ball, so one player enters its score (owner 2026-12-30).
  const sides = useMemo(() => (round ? playBallSides(round) : null), [round]);
  const mySide = sides?.find((s) => s.players.some((p) => p.id === me)) ?? null;
  const scoring = useRoundScoring(id, round, me, mySide?.id ?? me);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);
  const [myStats, setMyStats] = useState<MyStats>(emptyStats);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [actionProblem, setActionProblem] = useState<string | null>(null);
  // GPS scoring: mounted once per round, never per hole (each mount downloads from the server), and only for someone
  // who can ever score this round (canEverScore, below with canScore). It stays on after I submit or the round ends, so
  // shots still waiting to send are not dropped; the GPS buttons and screen follow canScore. Holes are 0-based here.
  // Owner 2026-12-29: only when the round has GPS Scoring turned on (round setup, beside Stats).
  const gpsCourse = state.status === "ready" && !sides && state.round.setup.gpsScoring === true && canEverScore(state.round, state.me) ? state.round.setup.course.ref : null;
  const gps = useGpsRound(id, gpsCourse, local);
  // The plain GPS button (the course's 3D holes), for when GPS Scoring isn't taking the top-left spot.
  const folder3d = useCourse3dFolder(state.status === "ready" ? state.round.setup.course.ref : null);
  // Which courses have 3D holes: asked now, so it is known before a hole's GPS screen opens (fire and forget).
  useEffect(() => { if (gpsCourse) prefetchCourse3dList(); }, [gpsCourse]);
  const [gpsHole, setGpsHole] = useState<number | null>(null);
  const [gpsOpen, setGpsOpen] = useState(false);
  // After-round recap: the scorekeeper's from the submit (with the match as it stood); everyone else's when the round ends.
  const [recap, setRecap] = useState<{ saved: PlayerRound; extra: RecapExtra } | null>(null);
  const endedForMe = state.status === "ready" && state.round.status === "ended" && state.round.host !== state.me;
  const othersExtra = useMemo<RecapExtra | undefined>(() => (endedForMe && state.status === "ready" ? { match: playMatchRecap(state.round, state.me), games: playGamesRecap(state.round, state.me) } : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [endedForMe]);
  useEffect(() => { readMyStats(local).then(setMyStats); }, [local]);
  // Friends watching see my stats as I enter them (owner 2026-12-20).
  const sendsStats = !!round && !!me && !sides && round.status === "live" && !saved && canEverScore(round, me) && !round.players.find((p) => p.profileId === me)?.submittedAt;
  useLiveStats(id, round, me, myStats, sendsStats ? roundStats(round.setup) : null);
  const changeStats = useCallback((next: MyStats) => { setMyStats(next); void saveMyStats(local, next); }, [local]);
  // You're Scoring For: shown once per round on this phone (the host already saw it on Round Setup).
  const [seenScoringFor, setSeenScoringFor] = useState<boolean | null>(null);
  // Per round and player (the two-player simulator shows both players on one phone).
  useEffect(() => { if (!me) return; AsyncStorage.getItem(`balata-start-round:${id}:${me}`).then((v) => setSeenScoringFor(v === "1")).catch(() => setSeenScoringFor(true)); }, [id, me]);

  if (state.status === "loading") return <Shell><View style={styles.center}><ActivityIndicator color={colors.goldBright} /><Text style={styles.note}>Loading The Round…</Text></View></Shell>;
  if (state.status === "gone" || state.status === "error") {
    return (
      <Shell>
        <Card tone="dark">
          <Text style={styles.error} accessibilityRole="alert">{state.status === "gone" ? "This round was deleted by the scorekeeper, or you're no longer in it." : state.message}</Text>
          <Button label="Back To Play" variant="secondaryOnDark" onPress={() => router.dismissTo("/")} style={styles.gap} />
        </Card>
      </Shell>
    );
  }

  const { setup } = state.round;
  const isHost = state.round.host === state.me;
  const meKey = state.me;
  const ended = state.round.status === "ended";
  // Everyone on the leaderboard as first initial, last name ("C. Latto", "C. Barone"), me included (owner 2026-11-30).
  const fullNames = new Map<string, string>([...state.round.players.map((p) => [p.profileId, p.name] as const), ...(setup.guests ?? []).map((g) => [g.id, g.name] as const)]);
  const people = orderPeople(roundPeople(state.round, state.me, scoring.strokesOf, scoring.guestRow), setup.playerOrder)
    .map((p) => ({ ...p, name: initialLast(fullNames.get(p.key)) ?? (p.key === state.me ? "You" : p.name) }));
  const cardPeople = people.map((p) => ({ ...p, name: firstInitial(fullNames.get(p.key)) ?? p.name }));
  // Snake From Stats (owner 2026-12-01): each hole's 3-putts come from the players' putts.
  const inputs = snakeStatsInputs(scoring.inputs, setup.game, people, (key, h) => state.round.holes.find((x) => x.profileId === key && x.hole === h + 1)?.putts);
  const view = roundGameView(setup, people, inputs);
  const range = holeRange(setup.holes);
  const hostName = firstName(state.round.players.find((p) => p.profileId === state.round.host)?.name ?? "The host");
  const others = people.filter((p) => p.key !== state.me).map((p) => p.key);
  // Everyone round (owner 2026-11-30): each player scores and submits only their own card; the host also scores guests
  // (never other players' cards), makes the game picks, and can Finish round. The round ends with the last card.
  const everyone = setup.scoring === "everyone";
  const iSubmitted = !!state.round.players.find((p) => p.profileId === state.me)?.submittedAt;
  const canScore = !ended && !saved && !iSubmitted && canEverScore(state.round, state.me);
  const guestKeys = (setup.guests ?? []).map((g) => g.id);
  // Attesting: in my pair I also keep my partner's score (a second column, "attest:<id>"); both cards must match to submit.
  // A shared ball: it's side against side, and only the player keeping my side's score does it.
  const actor = mySide?.id ?? state.me;
  const nameOfSide = (s: PlaySide) => sideName(s.players.map((p) => fullNames.get(p.id) ?? p.name));
  const strokesOfSide = (s: PlaySide) => sideStrokes(s, (key) => (guestKeys.includes(key) ? scoring.guestRow(key) : scoring.strokesOf(key)));
  const iKeep = sides?.filter((s) => s.editorId === state.me) ?? [];
  const partner = everyone && (!sides || (mySide && iKeep.includes(mySide))) ? attestPartner(setup, actor) : null;
  const partnerSide = sides?.find((s) => s.id === partner);
  const partnerName = partnerSide ? nameOfSide(partnerSide) : partner ? fullNames.get(partner) ?? "Your partner" : "";
  const roundHoles = sides ? withSideHoles(state.round, sides).holes : state.round.holes;
  const attestKey = partner ? `attest:${partner}` : null;
  // My copy of my partner's score: what I entered (kept on this phone until the round has it), else the round's copy.
  const copyStrokes = partner ? scoring.attestRow(partner) : Array.from({ length: 18 }, () => null as number | null);
  const mergedAttest = [...(state.round.attestHoles ?? []).filter((a) => a.attesterId !== actor),
    ...(partner ? copyStrokes.map((strokes, h) => ({ attesterId: actor, playerId: partner, hole: h + 1, strokes })) : [])];
  const mineNow = mySide ? strokesOfSide(mySide) : scoring.strokesOf(state.me);
  const attest = partner ? attestCheck({ setup, holes: roundHoles, attestHoles: mergedAttest }, actor, mineNow) : null;
  // The same check hole by hole, for the round sheet's colours (owner 2026-12-30): green = both phones agree, red = they
  // differ, grey = not finished. A number of mine the server doesn't have yet is grey, never green.
  const allHoles = Array.from({ length: 18 }, (_, h) => h);
  const attestStatusRows = partner && attestKey
    ? attestRows({ setup, holes: roundHoles, attestHoles: mergedAttest }, actor, mineNow, { own: scoring.unsent("p", state.me), attest: scoring.unsent("a", partner) }) : null;
  const statusRows = attestStatusRows && attestKey ? { [state.me]: attestStatusRows.own, [attestKey]: attestStatusRows.attest } : undefined;
  const firstOf = (name: string) => name.includes(" / ") ? name : name.trim().split(/\s+/)[0] || name;
  // Kept on this phone and sent like any score (owner 2026-12-30): no signal never loses it.
  const setCopy = (hole: number, strokes: number | null) => { if (partner) scoring.setAttest(partner, hole, strokes); };
  const attestLines = attest ? attest.mismatched.map((hole) => {
    const h = hole - 1;
    const mine = mineNow[h], theirCopy = state.round.attestHoles?.find((a) => a.attesterId === partner && a.playerId === actor && a.hole === hole)?.strokes;
    const theirs = roundHoles.find((x) => x.profileId === partner && x.hole === hole)?.strokes, myCopy = copyStrokes[h];
    const parts = [mine !== theirCopy ? `You ${mine} · ${firstOf(partnerName)} has you at ${theirCopy}` : null,
      theirs !== myCopy ? `${firstOf(partnerName)} ${theirs} · you have ${myCopy}` : null].filter(Boolean);
    return `Hole ${hole}: ${parts.join(" · ")}`;
  }) : [];
  const attestBlocked = !!attest && (attest.missing.length > 0 || attest.mismatched.length > 0);
  // A shared ball: one box per side. Mine first, then any side I keep (a scorekeeper keeps them all).
  const sideRow = (s: PlaySide) => ({ key: s.rowId, name: nameOfSide(s), handicap: null, strokes: strokesOfSide(s) });
  const sideRows = sides && mySide ? [mySide, ...iKeep.filter((s) => s !== mySide)].map(sideRow) : null;
  const canEnter = (key: string) => !sides || iKeep.some((s) => s.rowId === key);
  // Only looking on: nothing to tap, unless I'm the host and the side games' taps are mine to make.
  const lookingOn = !!sides && !iKeep.length && !(isHost && setup.sideGames);
  const handTo = async (side: PlaySide, to: string) => {
    if (scoring.hasPending) { showToast("Scores are still being saved. Try again in a moment."); return; }
    const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(id)}`, { method: "POST", body: { action: "handOver", side: side.id, to } });
    showToast(reply.ok ? "Done. The scorecard switches in a few seconds." : reply.error || "Couldn't hand over. Try again when you're online.");
  };
  const basePeople = sideRows ?? (!everyone ? people : people.filter((p) => p.key === state.me || (isHost && guestKeys.includes(p.key))));
  const sheetPeople = partner && attestKey ? [...basePeople, { key: attestKey, name: partnerName, handicap: null, strokes: copyStrokes }] : basePeople;
  // GPS scoring on my own card: the button on the sheet, the hole screen, and Submit Hole filling the card.
  const gpsReady = gps.state.status === "ready" ? gps.state : null;
  const gpsSaved = (h: number) => gpsReady?.holes.find((x) => x.hole === h + 1);
  // The scorecard's top-left spot: GPS Scoring when it's on and the course is ready, else GPS (3D holes), else nothing.
  const gpsSheet = gpsReady ? {
    // GPS Scoring on in Play = shots are how I score: Plot Shots instead of the stat rows (owner 2026-12-31).
    kind: "scoring" as const, required: true,
    available: (h: number) => h >= range[0] && h < range[1] && gpsReady.course.holes.some((x) => x.number === h + 1),
    scored: (h: number) => { const shots = gpsSaved(h); return !!shots && shots.ending !== null && !shots.manual; },
    onOpen: (h: number) => { setGpsHole(h); setGpsOpen(true); },
  } : folder3d ? {
    kind: "view" as const,
    available: (h: number) => h >= range[0] && h < range[1],
    onOpen: (h: number) => router.push({ pathname: "/courses/scout", params: { folder: folder3d, hole: String(h + 1) } }),
  } : undefined;
  const submitGpsHole = (shots: HoleShots, card: HoleCard) => {
    if (gpsHole === null) return;
    const h = gpsHole;
    scoring.setStrokes(state.me, h, card.strokes);
    // Kept on this phone for Submit & Save and sent to the round, as the card's own stat taps are (useLiveStats).
    changeStats(statsWithHole(myStats, h, card));
    gps.submitHole(shots);
    const order = playOrder(range, setup.startHole);
    const mine = scoring.strokesOf(state.me);
    const next = order.slice(order.indexOf(h) + 1).find((x) => mine[x] == null);
    if (next === undefined) setGpsOpen(false); else setGpsHole(next);
  };
  const waitingOn = state.round.players.filter((p) => p.status === "joined" && !p.submittedAt && p.profileId !== state.me).map((p) => firstName(p.name));
  // The first time I open a round I didn't start here (a friend's): the Start Round page, then the round (owner 2026-12-07).
  if (seenScoringFor === false && !ended && !iSubmitted) {
    return <StartRoundPage onStart={() => { setSeenScoringFor(true); void AsyncStorage.setItem(`balata-start-round:${id}:${state.me}`, "1").catch(() => {}); }}
      data={playStartRoundData({ setup, me: { id: state.me, name: fullNames.get(state.me) ?? "You", photo: state.photos?.[state.me], host: isHost },
        partner: partner ? { id: partner, name: partnerName, photo: state.photos?.[partner], host: partner === state.round.host } : null,
        host: { id: state.round.host, name: fullNames.get(state.round.host) ?? "Host" }, photos: state.photos ?? undefined })} />;
  }
  // What Finish really does (lib/platform/sharedRoundSave.ts): a card with every hole in is saved; one with a hole
  // missing, or an attest pair that doesn't match, is not.
  const finishRound = () => Alert.alert("Finish Round?", "Cards with every hole scored are saved. A card with a hole missing, or scores that don't match its attester's, is not saved.", [
    { text: "Cancel", style: "cancel" },
    { text: "Finish", onPress: () => void hostAction({ action: "finish" }) },
  ]);

  async function submit(withoutStats = false) {
    setSubmitting(true);
    setSaveError(null);
    // Best effort: the server copies my shots into the saved round, so send the holes still waiting first.
    const unsent = await gps.flush();
    // My own tee on my card (tees per player); the host's is setup.tee.
    const mine = isHost ? setup : { ...setup, tee: setup.players?.find((p) => p.profileId === meKey)?.tee ?? setup.tee };
    const result = await submitRound(withoutStats || sides ? noStats(mine) : mine, mineNow, myStats, id);
    setSubmitting(false);
    if (!result.ok) { setSaveError(result.message); return; }
    void saveMyStats(local, null);
    // Everything reached the server: forget this round's GPS copy. Anything unsent stays so its retry can finish.
    if (unsent === 0) gps.clear();
    setSheetOpen(false);
    setSaved(result.saved);
    const me = people.findIndex((p) => p.key === meKey);
    const strokes = people.map((p) => p.strokes);
    const game = view.gameFits && setup.game ? gameRecap(setup.game, view.gamePlayers, view.gameCourse, view.range, strokes, inputs, me) : null;
    const side = sideGamesRecap(setup.sideGames, view.sideMoney, view.par, view.range, inputs, me);
    setRecap({ saved: result.saved.round, extra: { match: view.gameFits ? gameMatchOutcome(setup.game, view.gamePlayers, view.gameCourse, view.range, strokes, me) : null, games: [game, side].filter((g) => g !== null) } });
  }
  /** A Round settings change (remove, invite, setup, delete, leave). Leave works without the drop-out SQL (leaves this phone). */
  async function hostAction(body: { action: string } & Record<string, unknown>): Promise<boolean> {
    const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(id)}`, { method: "POST", body });
    if (reply.ok || (body.action === "leave" && reply.code === "not_installed")) { setActionProblem(null); return true; }
    setActionProblem(body.action === "delete" && reply.code === "not_installed" ? "Deleting rounds isn't set up in this database yet." : reply.error || "That didn't work. Try again.");
    return false;
  }
  const exit = (clear: boolean) => { setSettingsOpen(false); if (clear) void saveMyStats(local, null); router.dismissTo("/"); };
  const changePar = setup.course.custom && !ended ? (hole: number, value: number) => {
    const next = { ...setup, course: { ...setup.course, par: setup.course.par.map((p, h) => h === hole ? value : p) } };
    void saveBuiltPars(next.course.ref, next.course.par);
    void apiJson(`/api/rounds/shared/${encodeURIComponent(id)}`, { method: "POST", body: { action: "setup", setup: next } });
  } : undefined;

  // Live recap (owner 2026-11-30): my holes so far, with my stats when I'm keeping them, and the game so far.
  const meIndex = people.findIndex((p) => p.key === meKey);
  const myStrokes = meIndex >= 0 ? people[meIndex].strokes : [];
  const withStats = !!setup.stats && !sides;
  const liveHoles = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i).flatMap((h) => myStrokes[h] == null ? [] : [{
    number: h + 1, par: view.par[h], strokes: myStrokes[h] as number,
    putts: withStats ? myStats.putts[h] ?? null : null, fairway: withStats ? myStats.fairways[h] ?? null : null, green: withStats ? myStats.greens[h] ?? null : null,
    ...(withStats && myStats.penalties[h] ? { penalties: myStats.penalties[h]! } : {}),
  }]);
  const liveStrokes = people.map((p) => p.strokes);
  // Wolf with Who's Losing (owner 2026-11-30): the Wolf on each hole, so the sheet names the right one on the last holes.
  const wolves = setup.game?.id === "wolf" && view.gameFits ? wolvesFor(setup.game, view.gamePlayers, view.gameCourse, view.range, liveStrokes, inputs) : undefined;
  const liveGame = view.gameFits && setup.game && meIndex >= 0 ? gameRecap(setup.game, view.gamePlayers, view.gameCourse, view.range, liveStrokes, inputs, meIndex) : null;
  const liveSide = sideGamesRecap(setup.sideGames, view.sideMoney, view.par, view.range, inputs, meIndex);
  const liveMatch = view.gameFits && meIndex >= 0 ? gameMatchOutcome(setup.game, view.gamePlayers, view.gameCourse, view.range, liveStrokes, meIndex) : null;

  return (
    <>
      <RoundBody setup={setup} people={people} inputs={inputs} subtitle="" ended={ended} photos={state.photos}
        live={<LiveRecap holes={liveHoles} seed={id} games={[liveGame, liveSide].filter((g) => g !== null)} match={liveMatch} />}
        problem={actionProblem ?? scoring.problem ?? state.problem} onSettings={() => setSettingsOpen(true)}
        footer={everyone && (saved || iSubmitted) ? (
            <>
              {saved ? <SavedPanel saved={saved} /> : <Text style={styles.note}>Card submitted.</Text>}
              {!ended && waitingOn.length > 0 && <Text style={styles.note}>{`Waiting on ${waitingOn.join(", ")}`}</Text>}
              {isHost && !ended && <Button label="Finish Round" variant="secondaryOnDark" onPress={finishRound} style={styles.gap} />}
            </>
          )
          : saved ? <SavedPanel saved={saved} />
          : isHost || (everyone && !ended) ? (
            <>
              {saveError && <Text style={styles.error} accessibilityRole="alert">{saveError}</Text>}
              {submitting && <Text style={styles.note}>Saving Your Round…</Text>}
            </>
          )
          : ended ? <><Text style={styles.note}>Round finished. When the host scored every hole, it&apos;s saved to your Profile → Rounds.</Text><Button label="See My Rounds" onPress={() => router.navigate("/profile")} style={styles.gap} /></>
          : (
            <>
              <Text style={styles.note}>{hostName} is keeping score. When they submit, this round is saved to your profile.</Text>
              <Button label="Open live sheet" onPress={() => setLiveOpen(true)} style={styles.gap} />
              {setup.playerStats && !sides && <FriendStats round={state.round} me={state.me} send={scoring.sendStats} />}
            </>
          )} />
      {liveOpen && <LiveRoundSheet profileId={state.me} expectedKey={`play:${state.round.id}`} onClose={() => setLiveOpen(false)} />}
      <RoundSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} round={state.round} me={state.me} inviteCode={state.inviteCode} ordered={people}
        inputs={scoring.inputs} gameFits={view.gameFits} onAction={hostAction} onExit={exit} problem={actionProblem} />
      {canScore && (
        <>
          <ScoringSheet rows={statusRows} liveProfile={{ profileId: state.me, expectedKey: `play:${state.round.id}` }} open={sheetOpen} onOpenChange={setSheetOpen} people={sheetPeople} cardPeople={sides ? sides.map(sideRow) : cardPeople} gamePeople={people} photoOf={(key) => state.photos?.[key]} wolves={wolves} mustScore={everyone && !sides ? [state.me, ...guestKeys, ...(attestKey ? [attestKey] : [])] : undefined} meKey={mySide?.rowId ?? state.me} par={view.par} yardage={holeYardsFor(setup, state.me)} range={range} stats={sides ? false : roundStats(setup)} startHole={setup.startHole}
            holeExtra={mySide && everyone ? () => <SideKeeper players={mySide.players.filter((p) => !p.guest && p.joined)} editorId={mySide.editorId} me={state.me} canChange={!submitting} onPick={(to) => void handTo(mySide, to)} /> : undefined}
            lockedPeople={sideRows?.filter((r) => !canEnter(r.key)).map((r) => r.key)}
            myName={state.round.players.find((p) => p.profileId === state.me)?.name} parDefault
            myStats={myStats} onMyStats={changeStats} onStrokes={(key, hole, strokes) => {
              if (key === attestKey) { setCopy(hole, strokes); return; }
              if (!canEnter(key)) return;
              // Changing a GPS-scored hole's score on the card: the dots are kept, the hole counts as typed.
              if (key === state.me && becomesManual(gpsSaved(hole), strokes)) gps.markManual(hole + 1);
              scoring.setStrokes(key, hole, strokes);
            }} onFinish={() => {}} gps={gpsSheet}
            holeAlert={(h) => (isHost && view.gameFits && holePickMissing(setup.game, scoring.inputs[h]) && people.every((p) => p.strokes[h] != null)) || !!attest?.mismatched.includes(h + 1)}
            game={isHost ? setup.game ?? null : null} gameFits={isHost && view.gameFits} sideGames={isHost ? setup.sideGames : undefined} inputs={scoring.inputs} onPick={scoring.setPick}
            onParChange={isHost ? changePar : undefined} onSubmit={(opts) => void submit(!!opts?.withoutStats)} submitting={submitting} locked={ended || lookingOn} canSubmit={(!mySide || iKeep.includes(mySide)) && !scoring.hasPending && !scoring.problem && !state.problem && !attestBlocked}
            cardNotice={scoring.hasPending ? <Text style={styles.note}>{scoring.waitingToSend ?? "Waiting for score changes to be confirmed."}</Text>
              : attest && attestLines.length ? <View>{[`Your card and ${firstOf(partnerName)}'s don't match yet.`, ...attestLines].map((line) => <Text key={line} style={styles.attestMismatch}>{line}</Text>)}</View>
              : attest && attest.missing.length ? <Text style={styles.note}>{`Waiting until you and ${firstOf(partnerName)} both have every score in.`}</Text>
              : attest ? <Text style={styles.note}>{`Your card and ${firstOf(partnerName)}'s match on every hole.`}</Text> : undefined} />
          {gpsHole !== null && (
            <GpsHoleScreen visible={gpsOpen} hole={gpsHole + 1} par={view.par[gpsHole]} gps={gps}
              partnerName={partner ? firstOf(partnerName) : undefined} partnerStrokes={partner ? copyStrokes[gpsHole] : undefined}
              onPartnerStrokes={partner ? (strokes) => setCopy(gpsHole, strokes) : undefined}
              onSubmitHole={submitGpsHole} onClose={() => setGpsOpen(false)} />
          )}
        </>
      )}
      {recap ? <RoundRecapFor roundId={null} saved={recap.saved} extra={recap.extra} />
        : <RoundRecapFor roundId={endedForMe ? recapIds.personal(state.me, id) : null} extra={othersExtra} onlyIfUnseen />}
    </>
  );
}

/** Building blocks → Play simulator: the round to start on (kept in memory only, never on this phone's real round). */
export type PhoneRoundSim = { round: PhoneRound; stats: MyStats; onDone: () => void };

/**
 * The round kept only on this phone (rounds with friends not set up in the database): just me, scored on the phone.
 * `sim` (Play simulator): starts on that round and keeps everything in memory, so the phone's real round is never touched.
 */
export function PhoneRoundScreen({ sim }: { sim?: PhoneRoundSim } = {}) {
  const [round, setRound] = useState<PhoneRound | null | undefined>(sim?.round);
  const roundRef = useRef<PhoneRound | null>(sim?.round ?? null);
  const [myStats, setMyStats] = useState<MyStats>(() => sim?.stats ?? emptyStats());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  useEffect(() => { if (sim) return; readPhoneRound().then(value => { roundRef.current = value; setRound(value); }); readMyStats("phone").then(setMyStats); }, [sim]);
  const [myName, setMyName] = useState<string | undefined>(undefined);
  useEffect(() => { apiGet<{ name?: string | null }>("/api/app/profile?view=settings").then((r) => { if (r.ok && r.data.name) setMyName(r.data.name); }); }, []);
  const strokes = useMemo(() => round?.strokes ?? Array.from({ length: 18 }, () => null as number | null), [round]);
  const people = useMemo<BoardPerson[]>(() => round ? [{ key: "me", name: initialLast(myName) ?? "You", handicap: round.setup.myHandicap ?? null, strokes }] : [], [round, strokes, myName]);
  const recap = saved ? <RoundRecapFor roundId={null} saved={saved.round} onClose={sim?.onDone} /> : null;

  if (round === undefined) return <Shell><ActivityIndicator color={colors.goldBright} /></Shell>;
  if (!round && !saved) {
    return (
      <Shell>
        <Card tone="dark">
          <Text style={styles.error}>There&apos;s no round on this phone.</Text>
          <Button label="Back To Play" variant="secondaryOnDark" onPress={() => router.dismissTo("/")} style={styles.gap} />
        </Card>
      </Shell>
    );
  }
  if (!round) return <Shell><ScrollView contentContainerStyle={styles.content}>{saved && <SavedPanel saved={saved} />}</ScrollView>{recap}</Shell>;

  const update = (next: PhoneRound) => { roundRef.current = next; setRound(next); if (sim) return; void savePhoneRound(next).then(() => setSaveError(null)).catch(() => setSaveError("Could not save the latest score on this device. Check device storage and try again.")); };
  const setStroke = (_key: string, hole: number, value: number) => {
    const current = roundRef.current;
    if (!current) return;
    const currentStrokes = current.strokes ?? Array.from({ length: 18 }, () => null);
    update({ ...current, strokes: currentStrokes.map((score, h) => h === hole ? value : score) });
  };
  async function submit(withoutStats = false) {
    if (!round) return;
    setSubmitting(true);
    setSaveError(null);
    const result = await submitRound(withoutStats ? noStats(round.setup) : round.setup, strokes, myStats, round.startedAt);
    setSubmitting(false);
    if (!result.ok) { setSaveError(result.message); return; }
    if (!sim) void saveMyStats("phone", null);
    if (!sim) void savePhoneRound(null).catch(() => showToast("Your round is saved to your profile, but this device could not clear its local copy."));
    setSheetOpen(false);
    setSaved(result.saved);
    roundRef.current = null;
    setRound(null);
  }

  return (
    <>
      <RoundBody setup={round.setup} people={people} inputs={Array.from({ length: 18 }, () => ({}))} subtitle="Your Round · Kept On This Phone" ended={false} problem={null}
        footer={(
          <>
            {saveError && <Text style={styles.error} accessibilityRole="alert">{saveError}</Text>}
            <Text style={styles.note}>{submitting ? "Saving Your Round…" : "Pull up the Scorecard and press Submit Hole on each hole. The last hole says Finish Round."}</Text>
            <Button label="Delete This Round" variant="secondaryOnDark" style={styles.gap} onPress={() => { if (sim) { sim.onDone(); return; } void savePhoneRound(null).then(() => router.dismissTo("/")).catch(() => setSaveError("Could not delete the round from this device. Try again.")); }} />
          </>
        )} />
      <ScoringSheet open={sheetOpen} onOpenChange={setSheetOpen} people={people} meKey="me" par={round.setup.course.par} yardage={holeYardsFor(round.setup, null)} range={holeRange(round.setup.holes)} stats={roundStats(round.setup)} startHole={round.setup.startHole}
        myName={myName} parDefault
        myStats={myStats} onMyStats={(next) => { setMyStats(next); if (!sim) void saveMyStats("phone", next); }} onStrokes={setStroke}
        onFinish={() => {}} holeAlert={() => false}
        game={null} gameFits sideGames={undefined} inputs={Array.from({ length: 18 }, () => ({}))} onPick={() => {}}
        onParChange={round.setup.course.custom ? (hole, value) => {
          const next = { ...round, setup: { ...round.setup, course: { ...round.setup.course, par: round.setup.course.par.map((p, h) => h === hole ? value : p) } } };
          void saveBuiltPars(next.setup.course.ref, next.setup.course.par);
          update(next);
        } : undefined}
        onSubmit={(opts) => void submit(!!opts?.withoutStats)} submitting={submitting} locked={false} />
    </>
  );
}

/** The round screen's body: course header, the leaderboard, and a footer. */
function RoundBody({ setup, people, inputs, subtitle, ended, problem, footer, onSettings, photos = {}, live }: {
  setup: PersonalRoundSetup; people: BoardPerson[]; inputs: HoleInput[]; subtitle: string; ended: boolean; problem: string | null; footer: ReactNode; onSettings?: () => void;
  /** The live recap pages under the leaderboard (owner 2026-11-30). */
  live?: ReactNode;
  /** Profile photos by profile id (people's keys); guests have none. */
  photos?: Record<string, string>;
}) {
  const photoOf = (name: string) => photos[people.find((p) => p.name === name)?.key ?? ""];
  // Team rows aren't people, so they get the host's tee.
  const yardsOf = (name: string) => holeYardsFor(setup, people.find((p) => p.name === name)?.key ?? null);
  const view = roundGameView(setup, people, inputs);
  const placeLine = ended ? "Round Ended" : ""; // no game name (owner 2026-12-09)
  return (
    <Shell subtitle={subtitle} onSettings={onSettings}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{courseDisplayName(setup.course.name)}</Text>
        {/* No game and not ended = no line, so the board moves up (owner 2026-12-02). */}
        {placeLine ? <Text style={styles.place}>{placeLine}</Text> : null}
        {problem && <Text style={styles.problem} accessibilityRole="alert">{problem}</Text>}
        <Leaderboard photoOf={photoOf} yardsOf={yardsOf} teamRows={view.teamRows} teamOnly={view.teamOnly} rows={view.rows} par={view.par} range={holeRange(setup.holes)} result={view.result} holeMoney={view.holeMoney} extraMoney={view.extraMoney} doubled={view.doubled} />
        {live}
        <View style={styles.footer}>{footer}</View>
      </ScrollView>
    </Shell>
  );
}

/** After Submit & Save (website RoundStatus): total, whether it counts, who else it was saved for. */
function SavedPanel({ saved }: { saved: Saved }) {
  const yes = saved.members.filter((m) => m.saved).map((m) => firstName(m.name));
  const no = saved.members.filter((m) => !m.saved).map((m) => firstName(m.name));
  return (
    <Card tone="dark">
      <Text style={styles.savedTotal}>{saved.round.total}</Text>
      <Text style={styles.savedText}>Round saved. {saved.round.countsForHandicap ? "It counts toward your handicap." : `Not counted: ${saved.round.notCountedReason}.`}</Text>
      {yes.length > 0 && <Text style={styles.savedText}>Also saved to {yes.join(", ")}&apos;s {yes.length === 1 ? "profile" : "profiles"}.</Text>}
      {no.length > 0 && <Text style={styles.error}>Not saved for {no.join(", ")}: their card was incomplete or could not be saved.</Text>}
      <Button label="See My Rounds" onPress={() => router.navigate("/profile")} style={styles.gap} />
      <Button label="Back To Play" variant="secondaryOnDark" onPress={() => router.dismissTo("/")} style={styles.smallGap} />
    </Card>
  );
}

/** A joined player's own putts / fairway / green, hole by hole (website MyStats), when the host turned player stats on. */
function FriendStats({ round, me, send }: { round: SharedRound; me: string; send: (key: string, value: unknown, body: object) => Promise<void> }) {
  const range = holeRange(round.setup.holes);
  const par = round.setup.course.par;
  const order = playOrder(range, round.setup.startHole);
  const on = roundStats(round.setup);
  const [hole, setHole] = useState(order[0]);
  const at = order.indexOf(hole);
  const [mine, setMine] = useState<Record<number, { putts: number | null; fairway: ShotResult | null; green: ShotResult | null }>>({});
  const saved = round.holes.find((h) => h.profileId === me && h.hole === hole + 1);
  const stats = mine[hole] ?? { putts: saved?.putts ?? null, fairway: saved?.fairway ?? null, green: saved?.green ?? null };
  const set = (part: Partial<typeof stats>) => {
    const next = { ...stats, ...part };
    setMine((all) => ({ ...all, [hole]: next }));
    void send(`stats:${hole}`, next, { action: "stats", hole: hole + 1, ...next });
  };
  const choose = (label: string, value: ShotResult | null, options: [ShotResult, string][], key: "fairway" | "green") => (
    <View style={styles.statLine} accessibilityLabel={label}>
      <Text style={styles.statLabel}>{label}</Text>
      {options.map(([v, text]) => (
        <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: value === v }} onPress={() => set({ [key]: value === v ? null : v })} style={[styles.statChip, value === v && styles.statChipOn]}>
          <Text style={[styles.statChipText, value === v && styles.statChipTextOn]}>{text}</Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <Card tone="dark">
      <Text style={styles.cardTitle}>My Stats</Text>
      <View style={styles.statHole}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous hole" disabled={at <= 0} onPress={() => setHole(order[at - 1])} style={styles.arrow}><SymbolView name="chevron.left" size={16} tintColor={colors.cream} /></Pressable>
        <Text style={styles.statHoleText}>Hole {hole + 1} · Par {par[hole]}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next hole" disabled={at >= order.length - 1} onPress={() => setHole(order[at + 1])} style={styles.arrow}><SymbolView name="chevron.right" size={16} tintColor={colors.cream} /></Pressable>
      </View>
      {on.putts && <View style={styles.statLine}>
        <Text style={styles.statLabel}>Putts</Text>
        <Text style={styles.statValue}>{stats.putts ?? "–"}</Text>
        <AppleStepper label="putts" minusDisabled={(stats.putts ?? 0) <= 0} plusDisabled={(stats.putts ?? 0) >= 10}
          onMinus={() => set({ putts: Math.max(0, (stats.putts ?? 0) - 1) })} onPlus={() => set({ putts: Math.min(10, (stats.putts ?? 0) + 1) })} />
      </View>}
      {on.fairways && par[hole] > 3 && choose("Fairway", stats.fairway, [["left", "Left"], ["center", "Hit"], ["right", "Right"]], "fairway")}
      {on.greens && choose("Green", stats.green, [["center", "Hit"], ["up", "Long"], ["down", "Short"], ["left", "Left"], ["right", "Right"]], "green")}
    </Card>
  );
}

function Shell({ children, subtitle = "Your round", onSettings }: { children: ReactNode; subtitle?: string; onSettings?: () => void }) {
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title={subtitle} back onBack={() => router.dismissTo("/")} onSettings={onSettings} tone="dark" /></View>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  attestMismatch: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: "#b42318" },
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  body: { flex: 1, paddingHorizontal: gutter },
  // Room at the bottom so the tucked Scoring sheet never covers the last line.
  content: { paddingBottom: TUCKED_HEIGHT + PLAY_PEEK + 56, gap: 6 },
  center: { alignItems: "center", gap: 10, paddingTop: 40 },
  title: { paddingTop: 6, fontFamily: fonts.regular, fontSize: 34, lineHeight: 44, letterSpacing: -0.8, color: colors.homeCream },
  place: { marginTop: 4, marginBottom: 14, fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.boardInk },
  warn: { marginTop: 8, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.boardLink },
  error: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.errorOnMaroon },
  savedText: { marginTop: 4, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.cream },
  problem: { marginBottom: 8, padding: 10, borderRadius: 10, overflow: "hidden", backgroundColor: colors.problem, color: colors.white, fontFamily: fonts.semibold, fontSize: 13 },
  footer: { marginTop: 18, gap: 8 },
  gap: { marginTop: 12 },
  smallGap: { marginTop: 8 },
  pressed: { opacity: 0.85 },
  savedTotal: { fontFamily: fonts.bold, fontSize: 44, color: colors.goldBright },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream, marginBottom: 6 },
  statHole: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  statHoleText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  arrow: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  statLine: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 },
  statLabel: { width: 64, fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  statValue: { width: 26, textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.white },
  statChip: { minHeight: 38, minWidth: 38, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine },
  statChipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  statChipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  statChipTextOn: { color: colors.page },
});
