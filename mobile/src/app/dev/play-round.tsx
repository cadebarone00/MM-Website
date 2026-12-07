import { useEffect, useMemo, useState } from "react";
import type { HolesChoice, PersonalRoundSetup } from "@/lib/platform/personalRound";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { PhoneRoundScreen } from "~/app/rounds/[id].tsx";
import { NewRoundPage } from "~/app/rounds/new.tsx";
import { startMockScoring, stopMockScoring } from "~/lib/mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE, sampleStats, sampleStrokes, type SampleStart } from "~/lib/scoringSamples.ts";
import { emptyStats } from "~/lib/useRoundScoring.ts";

/**
 * Dev only (Building blocks → Simulators → Play simulator, project_specs.md "Scoring simulators" + "Round Setup flow",
 * 2026-12-06): the REAL Play setup pages (Round details → Group) and the REAL round screen with THE scorecard, on a sample
 * course. Start Round on the setup pages opens the round with those choices (nothing is sent to the server); the round
 * lives in memory only (never this phone's real round) and Submit & Save goes to the pretend server (lib/mockScoringServer.ts).
 */
type Screen = "details" | "group" | "round";
const SCREENS: [Screen, string][] = [["details", "Details"], ["group", "Group"], ["round", "Round"]];
const HOLES: [HolesChoice, string][] = [["18", "18"], ["front", "Front 9"], ["back", "Back 9"]];
const STARTS: [SampleStart, string][] = [["empty", "Hole 1"], ["half", "Half done"], ["lastHole", "Last hole"]];

export default function PlayRoundSimulator() {
  const [screen, setScreen] = useState<Screen>("details");
  const [stats, setStats] = useState(false);
  const [holes, setHoles] = useState<HolesChoice>("18");
  const [start, setStart] = useState<SampleStart>("empty");
  const [saveFails, setSaveFails] = useState(false);
  const [seed, setSeed] = useState(1);
  // The setup made on the simulator's setup pages (Start Round), used by the round until a pick changes.
  const [fromSetup, setFromSetup] = useState<PersonalRoundSetup | null>(null);
  useEffect(() => { startMockScoring({ saveFails }); }, [saveFails]);
  useEffect(() => () => stopMockScoring(), []);
  const sim = useMemo(() => {
    const course = SAMPLE_SCORING_COURSE;
    const tee = course.tees[0];
    const setup: PersonalRoundSetup = fromSetup ?? { course, tee: { name: tee.name, rating: tee.rating, slope: tee.slope }, holes, stats, countForHandicap: true, datePlayed: new Date().toLocaleDateString("en-CA") };
    const strokes = fromSetup ? sampleStrokes(setup.holes, "empty") : sampleStrokes(holes, start);
    return {
      round: { setup, startedAt: new Date().toISOString(), strokes },
      stats: setup.stats && !fromSetup ? sampleStats(strokes) : emptyStats(),
      onDone: () => { setFromSetup(null); setSeed((n) => n + 1); },
    };
    // seed: New round / after the final card = a fresh round with the same picks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, holes, start, seed, fromSetup]);
  const pickRound = <T,>(set: (v: T) => void) => (v: T) => { setFromSetup(null); set(v); };
  return (
    <SimulatorShell ownsSafeArea title="Play simulator" controls={(
      <>
        <SimRow label="Screen" items={SCREENS} value={screen} onChange={(v) => { setFromSetup(null); setScreen(v); }} />
        <SimRow label="Stats" items={[[false, "Off"], [true, "On"]]} value={stats} onChange={pickRound(setStats)} />
        <SimRow label="Holes" items={HOLES} value={holes} onChange={pickRound(setHoles)} />
        <SimRow label="Start at" items={STARTS} value={start} onChange={pickRound(setStart)} />
        <SimRow label="Save" items={[[false, "Works"], [true, "Fails"]]} value={saveFails} onChange={setSaveFails} />
        <SimButton label="New round" onPress={() => { setFromSetup(null); setSeed((n) => n + 1); }} />
      </>
    )}>
      {screen === "round"
        ? <PhoneRoundScreen key={`${stats}:${holes}:${start}:${seed}:${fromSetup ? "setup" : "sample"}`} sim={sim} />
        : <NewRoundPage key={`${screen}:${seed}`} sim={{ course: SAMPLE_SCORING_COURSE, page: screen, onStart: (setup) => { setFromSetup(setup); setScreen("round"); } }} />}
    </SimulatorShell>
  );
}
