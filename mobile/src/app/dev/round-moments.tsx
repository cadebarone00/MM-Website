import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { router } from "expo-router";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { ActivityBody } from "~/components/dev/LiveActivityPreview.tsx";
import { TripGolfBox } from "~/components/trips/TripGolfBox.tsx";
import {
  canStartMyRound, canTurnOnRound, clockText, compLocked, groupCountsStarted, momentPushes, roundMoment, turnOnBlockedText,
  type DelayKind, type MomentKind, type MomentRound, type MomentsInput, type RoundMoment, type Stamp,
} from "@/lib/platform/roundMoments";
import type { GolfBox } from "@/lib/platform/golfBox";
import type { LiveRoundActivity } from "@/lib/notifications/types";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";

/**
 * Round Moments simulator (project_specs.md "Round Moments", Step 1, owner 2026-12-16/17): a phone view of ONE player on
 * a made-up 2-day, 4-round trip (2 groups of 2). Move the clock (or press Play), act as the organizer and the players,
 * and watch that player's real Home golf box, their lock screen (Live Activity drawing + notifications as they arrive)
 * and the moment timeline, all from lib/platform/roundMoments.ts. Nothing is saved.
 */
const DAYS = ["2027-04-22", "2027-04-23"];
const PLAYERS = [{ name: "Cade", group: 0 }, { name: "Cam", group: 0 }, { name: "Jake", group: 1 }, { name: "Drew", group: 1 }];
const ROUNDS = [
  { number: 1, day: 0, tees: ["08:00", "08:10"], course: "Pinehurst No. 2" }, { number: 2, day: 0, tees: ["13:40", "13:50"], course: "Pinehurst No. 4" },
  { number: 3, day: 1, tees: ["08:10", "08:20"], course: "Mid Pines" }, { number: 4, day: 1, tees: ["13:30", "13:40"], course: "Pine Needles" },
];
const TIMELINE: [MomentKind, string][] = [["preTrip", "Pre-Trip"], ["preRound", "Pre-Round"], ["starting", "Starting"], ["live", "Live"], ["postRound", "Post Round"], ["between", "Between"], ["postTrip", "Post Trip"]];

type Delay = { kind: DelayKind; since: Stamp; until: Stamp | null };
type RoundState = { turnedOnAt: Stamp | null; deleted: boolean; delays: Delay[] };
type PlayerRound = { startedAt: Stamp | null; submittedAt: Stamp | null; scores: number[] };
/** Made-up hole scores vs par, so entered holes add up to something (+1, E, -1...). */
const SAMPLE_SCORES = [0, 1, 0, -1, 1, 0, 0, 2, -1];
type World = { now: Stamp; rounds: RoundState[]; cards: PlayerRound[][]; withdrawn: (Stamp | null)[] };

const START: Stamp = "2027-04-21T17:30";
const fresh = (): World => ({ now: START, rounds: ROUNDS.map(() => ({ turnedOnAt: null, deleted: false, delays: [] })),
  cards: PLAYERS.map(() => ROUNDS.map(() => ({ startedAt: null, submittedAt: null, scores: [] as number[] }))), withdrawn: PLAYERS.map(() => null) });

function plus(stamp: Stamp, minutes: number): Stamp {
  const d = new Date(Date.UTC(+stamp.slice(0, 4), +stamp.slice(5, 7) - 1, +stamp.slice(8, 10), +stamp.slice(11, 13), +stamp.slice(14, 16)) + minutes * 60000);
  return d.toISOString().slice(0, 16);
}
const latest = (list: (Stamp | null)[]) => list.length && list.every(Boolean) ? [...list as Stamp[]].sort().pop()! : null;

/** One player's view of the trip, for the rule file. */
function inputFor(world: World, p: number): MomentsInput {
  const inRound = (r: number, q: number) => { const wd = world.withdrawn[q]; const started = world.cards[q][r].startedAt; return !(wd && (!started || started > wd)); };
  const done = (r: number, q: number) => world.cards[q][r].submittedAt ?? (world.withdrawn[q] && world.cards[q][r].startedAt ? world.withdrawn[q] : null);
  const rounds: MomentRound[] = ROUNDS.map((round, r) => {
    const everyone = PLAYERS.map((_, q) => q).filter((q) => inRound(r, q));
    const group = everyone.filter((q) => PLAYERS[q].group === PLAYERS[p].group);
    const date = DAYS[round.day];
    const state = world.rounds[r];
    const open = state.delays.find((d) => !d.until);
    return { number: round.number, date, course: round.course, deleted: state.deleted, turnedOnAt: state.turnedOnAt, finalAt: latest(everyone.map((q) => done(r, q))),
      delay: open ? { kind: open.kind, since: open.since } : null, delayLog: state.delays,
      me: { teeAt: `${date}T${round.tees[PLAYERS[p].group]}`, startedAt: world.cards[p][r].startedAt, submittedAt: world.cards[p][r].submittedAt,
        groupDoneAt: latest(group.map((q) => done(r, q))), othersDoneAt: latest(group.filter((q) => q !== p).map((q) => done(r, q))) } };
  });
  return { now: world.now, rounds, tripEndDate: DAYS[1], withdrawnAt: world.withdrawn[p] };
}

/** The Home golf box for this moment (the real TripGolfBox; Step 2 wires the real trip the same way). */
/** Match Selection for the golf box (owner 2026-12-24): picked, or the waiting box with / without tee times. */
type MatchPick = "picked" | "waitingTees" | "waiting";
function boxFor(m: RoundMoment, now: Stamp, matches: MatchPick): GolfBox | null {
  if (m.round === null) return null;
  const round = ROUNDS[m.round - 1];
  const date = DAYS[round.day];
  const phase = m.kind === "live" ? "live" : m.kind === "postRound" ? "final" : "before";
  const waiting = matches !== "picked" && phase === "before";
  return { state: date === now.slice(0, 10) ? "today" : "next", round: round.number, course: round.course, date, teeTime: waiting && matches === "waiting" ? null : m.teeAt?.slice(11, 16) ?? null,
    phase, sections: waiting ? [{ kind: "awaiting", round: `Round ${round.number}/4`, target: null, format: "Fourball" }] : [{ kind: "indi", round: `Round ${round.number}/4`, format: "Stroke Play" }] };
}

/** The lock screen's Live Activity for this moment: Starting = pre, Live = live, Post Round = over / final; else none. */
function activityFor(m: RoundMoment, input: MomentsInput, name: string, card: PlayerRound | null): LiveRoundActivity | null {
  if (m.round === null || !["starting", "live", "postRound"].includes(m.kind)) return null;
  const round = ROUNDS[m.round - 1];
  const me = input.rounds[m.round - 1].me!;
  const next = m.next ? input.rounds[m.next - 1] : null;
  return { groupId: "sim", groupName: `Round ${round.number}`, round: round.number, course: round.course, playerName: name, toPar: (card?.scores ?? []).reduce((a, b) => a + b, 0),
    // Thru = holes this player has actually entered (owner 2026-12-17), never guessed from the clock.
    thru: card?.scores.length ?? 0, holes: 18, position: null, match: null, leaderboard: [], teams: null,
    state: m.kind === "starting" ? "pre" : m.kind === "live" ? "live" : next ? "over" : "final",
    teeTime: m.kind === "postRound" ? next?.me?.teeAt ?? null : m.teeAt, nextCourse: next?.course ?? null, result: null, updatedAt: input.now };
}

const WHY: Record<string, string> = { notOn: "The organizer hasn't turned this round on yet.", sittingOut: "You're not in this round.", submitPrevious: "Submit the round you're playing first.", done: "Already started.", withdrawn: "Withdrawn (WD)." };

export default function RoundMomentsSim() {
  const [world, setWorld] = useState<World>(fresh);
  const [me, setMe] = useState(0);
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [look, setLook] = useState<"balata" | "maroonMasters">("balata");
  const [matches, setMatches] = useState<MatchPick>("picked");
  const update = (change: (w: World) => World) => setWorld((w) => change(JSON.parse(JSON.stringify(w)) as World));
  // Play: the clock runs on by itself, 5 minutes every 0.7 seconds.
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setWorld((w) => ({ ...w, now: plus(w.now, 5) })), 700);
    return () => clearInterval(timer);
  }, [playing]);

  const input = useMemo(() => inputFor(world, me), [world, me]);
  const moment = roundMoment(input);
  const box = boxFor(moment, world.now, matches);
  const found = activityFor(moment, input, PLAYERS[me].name, moment.round ? world.cards[me][moment.round - 1] : null);
  const activity = found && { ...found, look };
  const pushes = momentPushes({ ...input, seed: PLAYERS[me].name }).slice(0, 6);
  const r = ROUNDS[round];
  const roundState = world.rounds[round];
  const openDelay = roundState.delays.find((d) => !d.until);

  const start = (p: number, n: number) => {
    const check = canStartMyRound(inputFor(world, p), n);
    if (!check.ok) return Alert.alert(`${PLAYERS[p].name} can't start`, check.why === "submitPrevious" ? `Submit Round ${check.round} first.` : WHY[check.why]);
    update((w) => { w.cards[p][n - 1].startedAt = w.now; return w; });
  };
  const submit = (p: number, n: number) => {
    const card = world.cards[p][n - 1];
    if (!card.startedAt || card.submittedAt) return Alert.alert("Nothing to submit", `${PLAYERS[p].name} isn't playing Round ${n}.`);
    update((w) => { w.cards[p][n - 1].submittedAt = w.now; return w; });
  };
  const enterHole = (p: number, n: number) => {
    const card = world.cards[p][n - 1];
    if (!card.startedAt || card.submittedAt) return Alert.alert("Can't enter a score", `${PLAYERS[p].name} isn't playing Round ${n}.`);
    if (card.scores.length >= 18) return Alert.alert("All 18 entered", "Submit the card.");
    update((w) => { const c = w.cards[p][n - 1]; c.scores.push(SAMPLE_SCORES[c.scores.length % SAMPLE_SCORES.length]); return w; });
  };
  const turnOn = () => {
    const check = canTurnOnRound(inputFor(world, 0).rounds, r.number);
    if (!check.ok) return Alert.alert("Can't start yet", turnOnBlockedText(check.blockedBy, r.number));
    update((w) => { w.rounds[round].turnedOnAt = w.now; return w; });
  };
  const delay = (kind: DelayKind | null) => update((w) => {
    const list = w.rounds[round].delays;
    const on = list.find((d) => !d.until);
    if (on) on.until = w.now;
    if (kind) list.push({ kind, since: w.now, until: null });
    return w;
  });
  const pressed = (g: number) => PLAYERS.filter((pl, q) => pl.group === g && world.cards[q][round].startedAt).length;
  // A hole is complete only when everyone in the group has entered it, so the group is thru the lowest count.
  const groupThru = (g: number) => Math.min(...PLAYERS.map((pl, q) => pl.group === g && !world.withdrawn[q] ? world.cards[q][round].scores.length : 99)) % 99;
  const day = DAYS.indexOf(world.now.slice(0, 10));

  return (
    <SimulatorShell title="Round Moments simulator" controls={<>
      <SimRow label="Live Activity look" items={[["balata", "Balata"], ["maroonMasters", "Maroon Masters"]] as ["balata" | "maroonMasters", string][]} value={look} onChange={setLook} />
      <SimRow label="Match Selection" items={[["picked", "Picked"], ["waitingTees", "Not picked, tee times"], ["waiting", "Not picked, no tee times"]] as [MatchPick, string][]} value={matches} onChange={setMatches} />
      <SimRow label="Organizer acts on" items={ROUNDS.map((x, i) => [i, `Round ${x.number}`] as [number, string])} value={round} onChange={setRound} />
      <SimButton label="Reset (night before the trip)" onPress={() => { setWorld(fresh()); setRound(0); setPlaying(false); }} />
      <SimButton label="Close simulator" onPress={() => router.back()} />
    </>}>
      <ScrollView contentContainerStyle={styles.page}>
        {/* Who + when */}
        <View style={styles.row}>{PLAYERS.map((pl, p) => <Chip key={pl.name} label={pl.name} on={me === p} onPress={() => setMe(p)} />)}</View>
        <Text style={styles.clock}>{`${day >= 0 ? `Day ${day + 1}` : "Night before"}  ${clockText(world.now)}`}</Text>
        <View style={styles.row}>
          <Chip label={playing ? "Pause" : "Play"} on={playing} onPress={() => setPlaying((x) => !x)} />
          {[10, 30, 60].map((m) => <Chip key={m} label={`+${m < 60 ? `${m}m` : "1h"}`} onPress={() => update((w) => { w.now = plus(w.now, m); return w; })} />)}
          <Chip label="Next morning" onPress={() => update((w) => { w.now = `${plus(w.now, 24 * 60).slice(0, 10)}T06:30`; return w; })} />
        </View>

        {/* The moment timeline */}
        <View style={styles.timeline}>
          {TIMELINE.map(([kind, label], i) => {
            const on = moment.kind === kind;
            return <View key={kind} style={styles.step}>
              {i > 0 && <View style={styles.stepLine} />}
              <View style={[styles.dot, on && styles.dotOn]} />
              <Text style={[styles.stepText, on && styles.stepTextOn]} numberOfLines={2}>{label}</Text>
            </View>;
          })}
        </View>

        {/* Home */}
        <Text style={styles.label}>{`${PLAYERS[me].name.toUpperCase()}'S HOME`}</Text>
        {moment.suspended && <View style={styles.suspended}><Text style={styles.suspendedText}>{`Play suspended: ${moment.suspended.kind} delay`}</Text></View>}
        {moment.waiting && <View style={styles.suspended}><Text style={styles.suspendedText}>{`Round ${moment.waiting} is live. It opens when you submit Round ${moment.round}.`}</Text></View>}
        {box ? <TripGolfBox box={box} now={world.now} startRound={box.round} startReady={canStartMyRound(input, box.round!).ok}
            onStartRound={() => start(me, box.round!)} scoringRound={moment.kind === "live" ? moment.round : null}
            onOpenScoring={() => { const n = moment.round!; const thru = world.cards[me][n - 1].scores.length;
              Alert.alert(`Round ${n} scorecard`, `Thru ${thru}`, [{ text: "Close", style: "cancel" },
                ...(thru < 18 ? [{ text: `Enter hole ${thru + 1}`, onPress: () => enterHole(me, n) }] : []), { text: "Submit card", onPress: () => submit(me, n) }]); }}
            onOpenMatch={() => undefined} />
          : <View style={styles.tripDone}><Text style={styles.tripDoneTitle}>{moment.kind === "postTrip" ? "Trip complete" : "Waiting for the last groups"}</Text>
            <Text style={styles.note}>{moment.kind === "postTrip" ? "Every round is final." : "Your rounds are done; the trip ends when everyone submits."}</Text></View>}

        {/* Lock screen */}
        <Text style={styles.label}>{`${PLAYERS[me].name.toUpperCase()}'S LOCK SCREEN`}</Text>
        <View style={styles.lock}>
          <Text style={styles.lockClock}>{clockText(world.now).replace(/ (AM|PM)$/, "")}</Text>
          {activity ? <ActivityBody activity={activity} nowLocal={world.now} /> : <Text style={styles.lockNone}>No Live Activity right now</Text>}
          {pushes.map((push, i) => <View key={`${push.kind}${push.at}${i}`} style={[styles.push, i > 2 && { opacity: 0.55 }]}>
            <View style={styles.pushHead}><Text style={styles.pushApp}>BALATA</Text><Text style={styles.pushTime}>{push.at.slice(0, 10) === world.now.slice(0, 10) ? clockText(push.at) : `${clockText(push.at)}, earlier`}</Text></View>
            <Text style={styles.pushText}>{push.text}</Text>
          </View>)}
          {!pushes.length && <Text style={styles.lockNone}>No notifications yet</Text>}
        </View>

        {/* Organizer */}
        <Text style={styles.label}>{`ORGANIZER: ROUND ${r.number}`}</Text>
        <Text style={styles.note}>{roundState.deleted ? "Deleted" : roundState.turnedOnAt ? `Turned on ${clockText(roundState.turnedOnAt)}` : "Not turned on"}{openDelay ? `, ${openDelay.kind} delay` : ""}{`   Groups: ${[0, 1].map((g) => `${pressed(g)}/2${groupCountsStarted(pressed(g), 2) ? ` started, thru ${groupThru(g)}` : ""}`).join(", ")}   Comp locked: ${compLocked(input.rounds, [1, 2, 3, 4]) ? "yes" : "no"}`}</Text>
        <View style={styles.row}>
          <Chip label="Turn on" onPress={turnOn} />
          <Chip label="Rain delay" onPress={() => delay("rain")} />
          <Chip label="Frost delay" onPress={() => delay("frost")} />
          {openDelay && <Chip label="Resume play" onPress={() => delay(null)} />}
          <Chip label="Delete round" onPress={() => Alert.alert(`Delete Round ${r.number}?`, "Are you sure?", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => update((w) => { w.rounds[round].deleted = true; return w; }) }])} />
        </View>

        {/* Everyone else */}
        <Text style={styles.label}>{`PLAYERS: ROUND ${r.number}`}</Text>
        {PLAYERS.map((pl, p) => {
          const card = world.cards[p][round];
          return <View key={pl.name} style={styles.playerRow}>
            <Text style={styles.playerName} numberOfLines={1}>{`${pl.name}${world.withdrawn[p] ? " WD" : ""}`}</Text>
            <Text style={styles.playerState} numberOfLines={1}>{card.submittedAt ? `Submitted (${card.scores.length})` : card.startedAt ? `Thru ${card.scores.length}` : "Not started"}</Text>
            <Chip label="Start" onPress={() => start(p, r.number)} />
            <Chip label="+ Hole" onPress={() => enterHole(p, r.number)} />
            <Chip label="Submit" onPress={() => submit(p, r.number)} />
            <Chip label={world.withdrawn[p] ? "Undo" : "WD"} onPress={() => update((w) => { w.withdrawn[p] = w.withdrawn[p] ? null : w.now; return w; })} />
          </View>;
        })}
      </ScrollView>
    </SimulatorShell>
  );
}

function Chip({ label, onPress, on = false }: { label: string; onPress: () => void; on?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && { opacity: 0.7 }]}>
    <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingTop: 64, paddingBottom: 80, gap: 10 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  clock: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripBorder, backgroundColor: withAlpha(colors.white, 0.06) },
  chipOn: { backgroundColor: colors.tripGold, borderColor: colors.tripGold },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.page },
  timeline: { flexDirection: "row", marginTop: 4 },
  step: { flex: 1, alignItems: "center", gap: 4 },
  stepLine: { position: "absolute", top: 5, right: "50%", width: "100%", height: 2, backgroundColor: withAlpha(colors.white, 0.18) },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: withAlpha(colors.white, 0.25) },
  dotOn: { width: 16, height: 16, borderRadius: 8, marginTop: -2, backgroundColor: colors.tripGold, shadowColor: colors.tripGold, shadowOpacity: 0.8, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  stepText: { fontFamily: fonts.semibold, fontSize: 9, textAlign: "center", color: withAlpha(colors.white, 0.5) },
  stepTextOn: { fontFamily: fonts.bold, color: colors.tripGold },
  label: { marginTop: 10, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.2, color: colors.boardGold },
  suspended: { padding: 10, borderRadius: radius.control, backgroundColor: "rgba(239,68,68,0.18)", borderWidth: 1, borderColor: "rgba(239,68,68,0.5)" },
  suspendedText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  tripDone: { padding: 16, gap: 4, borderRadius: 22, borderWidth: 1, borderColor: withAlpha(colors.white, 0.14), backgroundColor: withAlpha(colors.white, 0.05) },
  tripDoneTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  lock: { gap: 8, padding: 12, paddingTop: 10, borderRadius: 28, backgroundColor: "#0c1712", borderWidth: 1, borderColor: withAlpha(colors.white, 0.1) },
  lockClock: { alignSelf: "center", fontFamily: fonts.bold, fontSize: 44, color: withAlpha(colors.white, 0.92) },
  lockNone: { alignSelf: "center", paddingVertical: 6, fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.45) },
  push: { gap: 2, padding: 10, borderRadius: radius.card, backgroundColor: withAlpha(colors.white, 0.12) },
  pushHead: { flexDirection: "row", justifyContent: "space-between" },
  pushApp: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: withAlpha(colors.white, 0.7) },
  pushTime: { fontFamily: fonts.regular, fontSize: 11, color: withAlpha(colors.white, 0.55) },
  pushText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, color: colors.white },
  note: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.tripLabel },
  playerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  playerName: { width: 52, fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  playerState: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.tripLabel },
});
