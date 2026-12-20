import { TripModContext } from "~/lib/tripModContext.ts";
import { useMemo, useState } from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { buildLiveRound, type LiveRoundKind } from "@/lib/platform/liveRounds";
import type { Engagement, Reaction } from "@/lib/platform/liveRoundEngagement";
import { commentMoment } from "@/lib/platform/roundCommentMoments";
import { LiveRoundProfile } from "~/components/friends/LiveRoundSheet.tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { KINDS, sample } from "~/lib/liveRoundSamples.ts";
import { SAMPLE_SCORING_COURSE, sampleStats, sampleStrokes, type SampleStart } from "~/lib/scoringSamples.ts";
import type { EngagementControls } from "~/lib/useEngagement.ts";

const par = SAMPLE_SCORING_COURSE.par;
const STAGES: [SampleStart, string][] = [["empty", "Start"], ["half", "Halfway"], ["lastHole", "Last hole"], ["all", "All holes"]];
const initialEngagement = (): Engagement => ({ on: true, setting: "everyone", reactions: { card: { counts: { "👏": 1 }, total: 1, mine: null } }, comments: [
  { id: "sample-comment", authorId: "friend", name: "Jordan Ellis", username: "jordan", photoUrl: null, body: "Nice round! Keep it going!", at: new Date().toISOString(), mine: false, canDelete: true, phase: "round", hole: 1 },
] });

/** Player perspective using the real scoring and live profile components with in-memory data. */
export default function PlayerLiveRoundSimulator() {
  const [kind, setKind] = useState<LiveRoundKind>("play");
  const [stats, setStats] = useState(false);
  const [masters, setMasters] = useState(false);
  const [attesting, setAttesting] = useState(false);
  const [stage, setStage] = useState<SampleStart>("half");
  const [mine, setMine] = useState(() => sampleStrokes("18", "half"));
  const [other, setOther] = useState(() => sampleStrokes("18", "half"));
  const [myStats, setMyStats] = useState(() => sampleStats(sampleStrokes("18", "half")));
  const [engagement, setEngagement] = useState(initialEngagement);
  const reset = (next: SampleStart) => {
    const strokes = sampleStrokes("18", next);
    setStage(next); setMine(strokes); setOther([...strokes]); setMyStats(sampleStats(strokes)); setEngagement(initialEngagement());
  };
  const round = useMemo(() => buildLiveRound({
    ...sample(kind, "teeing", "Alex Morgan", "sim-player", "alex"),
    course: SAMPLE_SCORING_COURSE.name, par, yards: SAMPLE_SCORING_COURSE.tees[0].holeYards ?? null,
    tracked: { putts: stats, fairways: stats, greens: stats },
    scores: mine.map((strokes, i) => ({ hole: i + 1, strokes, putts: stats ? myStats.putts[i] : null, fairway: stats ? myStats.fairways[i] : null, green: stats ? myStats.greens[i] : null })),
  }), [kind, mine, myStats, stats]);
  const controls: EngagementControls = {
    engagement, problem: null,
    react: (target: string, emoji: Reaction) => setEngagement(current => {
      const spot = current.reactions[target] ?? { counts: {}, total: 0, mine: null };
      const counts = { ...spot.counts };
      if (spot.mine) counts[spot.mine] = Math.max(0, (counts[spot.mine] ?? 1) - 1);
      const next = spot.mine === emoji ? null : emoji;
      if (next) counts[next] = (counts[next] ?? 0) + 1;
      return { ...current, reactions: { ...current.reactions, [target]: { counts, mine: next, total: spot.total - (spot.mine ? 1 : 0) + (next ? 1 : 0) } } };
    }),
    comment: async body => { setEngagement(current => ({ ...current, comments: [...current.comments, { id: `sim-${Date.now()}`, authorId: "sim-player", name: "Alex Morgan", username: "alex", photoUrl: null, body, at: new Date().toISOString(), mine: true, canDelete: true, ...commentMoment(round) }] })); return true; },
    remove: id => setEngagement(current => ({ ...current, comments: current.comments.filter(comment => comment.id !== id) })),
    report: () => Alert.alert("Reported", "The sample comment was reported."),
  };
  return <SimulatorShell ownsSafeArea title="Player live round simulator" controls={<>
    <SimRow label="Colors" items={[[false, "Green"], [true, "Maroon Masters"]]} value={masters} onChange={setMasters} />
    <SimRow label="Round" items={KINDS} value={kind} onChange={setKind} />
    <SimRow label="Attesting" items={[[false, "Off"], [true, "On"]]} value={attesting} onChange={setAttesting} />
    <SimRow label="Stats" items={[[false, "Off"], [true, "On"]]} value={stats} onChange={setStats} />
    <SimRow label="Stage" items={STAGES} value={stage} onChange={reset} />
    <SimButton label="Reset round and activity" onPress={() => reset(stage)} />
  </>}>
    <TripModContext.Provider value={masters}><ScoringSheet fieldPosition={kind === "play" ? undefined : "T3"} open onOpenChange={() => {}} page={{ onBack: () => router.back() }}
      people={[{ key: "me", name: "Alex Morgan", strokes: mine }, ...(attesting ? [{ key: "other", name: "Jordan Ellis", strokes: other }] : [])]}
      meKey="me" myName="Alex Morgan" par={par} yardage={SAMPLE_SCORING_COURSE.tees[0].holeYards} range={[0, 18]} stats={stats} myStats={myStats} onMyStats={setMyStats}
      onStrokes={(key, hole, value) => { const update = (previous: (number | null)[]) => previous.map((score, index) => index === hole ? value : score); if (key === "me") setMine(update); else setOther(update); }}
      simulatedLiveProfile={<LiveRoundProfile round={round} problem={null} event={null} engagement={controls} />}
      onFinish={() => {}} holeAlert={() => false} game={null} gameFits={false} sideGames={undefined} inputs={[]} onPick={() => {}}
      onSubmit={() => Alert.alert("Score submitted", "Your sample round was submitted.")} submitting={false} locked={false} /></TripModContext.Provider>
  </SimulatorShell>;
}
