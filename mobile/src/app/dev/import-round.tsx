import { useEffect, useMemo, useState } from "react";
import type { HolesChoice } from "@/lib/platform/personalRound";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { ImportRoundPage, type ImportEntry, type ImportScreen } from "~/app/rounds/import.tsx";
import { startMockScoring, stopMockScoring } from "~/lib/mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE, sampleStats, sampleStrokes, type SampleStart } from "~/lib/scoringSamples.ts";
import { emptyStats } from "~/lib/useRoundScoring.ts";

/**
 * Dev only (Building blocks → Simulators → Import Round simulator, project_specs.md "Scoring simulators", 2026-12-06):
 * the REAL Import Round page on a sample course, its saves answered by the pretend server inside the app
 * (lib/mockScoringServer.ts), so nothing is saved. SIM picks the page (Round details / How you'll enter it / the full
 * Scoring page), the type,
 * holes, how far in it starts, and whether Save works.
 */
const TYPES: [ImportEntry, string][] = [["totals", "Totals"], ["holes", "Hole By Hole"], ["stats", "Hole By Hole With Stats"]];
const HOLES: [HolesChoice, string][] = [["18", "18"], ["front", "Front 9"], ["back", "Back 9"]];
const SCREENS: [ImportScreen, string][] = [["details", "Details"], ["enter", "Enter"], ["scoring", "Scoring"]];
const STARTS: [SampleStart, string][] = [["empty", "Empty"], ["half", "Half done"], ["all", "All holes in"]];

export default function ImportRoundSimulator() {
  const [screen, setScreen] = useState<ImportScreen>("details");
  const [entry, setEntry] = useState<ImportEntry>("holes");
  const [holes, setHoles] = useState<HolesChoice>("18");
  const [start, setStart] = useState<SampleStart>("empty");
  const [saveFails, setSaveFails] = useState(false);
  const [seed, setSeed] = useState(1);
  useEffect(() => { startMockScoring({ saveFails }); }, [saveFails]);
  useEffect(() => () => stopMockScoring(), []);
  // Any pick = a fresh page with that starting point (what was entered before is thrown away).
  const sim = useMemo(() => {
    const strokes = sampleStrokes(holes, start);
    return { course: SAMPLE_SCORING_COURSE, entry, holes, strokes, stats: entry === "stats" ? sampleStats(strokes) : emptyStats(), screen, onDone: () => setSeed((n) => n + 1) };
  }, [entry, holes, start, screen]);
  return (
    <SimulatorShell ownsSafeArea title="Import Round simulator" controls={(
      <>
        <SimRow label="Screen" items={SCREENS} value={screen} onChange={setScreen} />
        <SimRow label="Type" items={TYPES} value={entry} onChange={setEntry} />
        <SimRow label="Holes" items={HOLES} value={holes} onChange={setHoles} />
        <SimRow label="Start at" items={STARTS} value={start} onChange={setStart} />
        <SimRow label="Save" items={[[false, "Works"], [true, "Fails"]]} value={saveFails} onChange={setSaveFails} />
        <SimButton label="New round" onPress={() => setSeed((n) => n + 1)} />
      </>
    )}>
      <ImportRoundPage key={`${screen}:${entry}:${holes}:${start}:${seed}`} sim={sim} />
    </SimulatorShell>
  );
}
