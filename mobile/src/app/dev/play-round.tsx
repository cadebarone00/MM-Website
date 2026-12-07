import { useEffect, useMemo, useState } from "react";
import type { HolesChoice } from "@/lib/platform/personalRound";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { PhoneRoundScreen } from "~/app/rounds/[id].tsx";
import { startMockScoring, stopMockScoring } from "~/lib/mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE, sampleStats, sampleStrokes, type SampleStart } from "~/lib/scoringSamples.ts";
import { emptyStats } from "~/lib/useRoundScoring.ts";

/**
 * Dev only (Building blocks → Simulators → Play simulator, project_specs.md "Scoring simulators", 2026-12-06): the REAL
 * Play round screen (a solo round) with THE scorecard, on a sample course. The round lives in memory only (never this
 * phone's real round) and Submit & Save goes to the pretend server (lib/mockScoringServer.ts), so nothing is saved.
 */
const HOLES: [HolesChoice, string][] = [["18", "18"], ["front", "Front 9"], ["back", "Back 9"]];
const STARTS: [SampleStart, string][] = [["empty", "Hole 1"], ["half", "Half done"], ["lastHole", "Last hole"]];

export default function PlayRoundSimulator() {
  const [stats, setStats] = useState(false);
  const [holes, setHoles] = useState<HolesChoice>("18");
  const [start, setStart] = useState<SampleStart>("empty");
  const [saveFails, setSaveFails] = useState(false);
  const [seed, setSeed] = useState(1);
  useEffect(() => { startMockScoring({ saveFails }); }, [saveFails]);
  useEffect(() => () => stopMockScoring(), []);
  const sim = useMemo(() => {
    const strokes = sampleStrokes(holes, start);
    const course = SAMPLE_SCORING_COURSE;
    const tee = course.tees[0];
    return {
      round: {
        setup: { course, tee: { name: tee.name, rating: tee.rating, slope: tee.slope }, holes, stats, countForHandicap: true, datePlayed: new Date().toLocaleDateString("en-CA") },
        startedAt: new Date().toISOString(), strokes,
      },
      stats: stats ? sampleStats(strokes) : emptyStats(),
      onDone: () => setSeed((n) => n + 1),
    };
    // seed: New round / after the final card = a fresh round with the same picks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, holes, start, seed]);
  return (
    <SimulatorShell ownsSafeArea title="Play simulator" controls={(
      <>
        <SimRow label="Stats" items={[[false, "Off"], [true, "On"]]} value={stats} onChange={setStats} />
        <SimRow label="Holes" items={HOLES} value={holes} onChange={setHoles} />
        <SimRow label="Start at" items={STARTS} value={start} onChange={setStart} />
        <SimRow label="Save" items={[[false, "Works"], [true, "Fails"]]} value={saveFails} onChange={setSaveFails} />
        <SimButton label="New round" onPress={() => setSeed((n) => n + 1)} />
      </>
    )}>
      <PhoneRoundScreen key={`${stats}:${holes}:${start}:${seed}`} sim={sim} />
    </SimulatorShell>
  );
}
