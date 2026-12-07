import { useState } from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import { SAMPLE_SCORING_COURSE, sampleStats } from "~/lib/scoringSamples.ts";

const par = SAMPLE_SCORING_COURSE.par;
const scores = () => par.map((value) => value + Math.floor(Math.random() * 3) - 1);

/** A fictional, in-memory round for exercising the actual scoring sheet and card. */
export default function ScorecardSimulator() {
  const [stats, setStats] = useState(false);
  const [attesting, setAttesting] = useState(false);
  const [mine, setMine] = useState(scores);
  const [other, setOther] = useState(scores);
  const [myStats, setMyStats] = useState(() => sampleStats(mine));
  const newScores = () => {
    const next = scores();
    setMine(next);
    setOther(scores());
    setMyStats(sampleStats(next));
  };

  return (
    <SimulatorShell ownsSafeArea title="Scorecard simulator" controls={(
      <>
        <SimRow label="Attesting" items={[[false, "Off"], [true, "On"]]} value={attesting} onChange={setAttesting} />
        <SimRow label="Stats" items={[[false, "Off"], [true, "On"]]} value={stats} onChange={setStats} />
        <SimButton label="New scores" onPress={newScores} />
      </>
    )}>
      <ScoringSheet
        open onOpenChange={() => {}} initialView="card" page={{ onBack: () => router.back() }}
        people={[{ key: "me", name: "Alex Morgan", strokes: mine }, ...(attesting ? [{ key: "other", name: "Jordan Ellis", strokes: other }] : [])]}
        meKey="me" myName="Alex Morgan" par={par} yardage={SAMPLE_SCORING_COURSE.tees[0].holeYards} range={[0, 18]} stats={stats} myStats={myStats} onMyStats={setMyStats}
        onStrokes={(key, hole, value) => {
          const update = (previous: number[]) => previous.map((score, index) => index === hole ? value : score);
          if (key === "me") setMine(update); else if (key === "other") setOther(update);
        }}
        onFinish={() => {}} holeAlert={() => false} game={null} gameFits={false} sideGames={undefined} inputs={[]} onPick={() => {}}
        onSubmit={() => Alert.alert("Scorecard submitted", "Your sample scorecard was submitted.")}
        submitting={false} locked={false}
      />
    </SimulatorShell>
  );
}
