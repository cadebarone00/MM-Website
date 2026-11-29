import { useEffect, useMemo, useState } from "react";
import { Text } from "react-native";
import { DynamicIsland, LockScreen, type IslandMode } from "~/components/dev/LiveActivityPreview.tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { TripGolf } from "~/components/trips/TripGolf.tsx";
import { golfTabLiveActivity } from "~/lib/golfTabLiveActivity.ts";
import { endLiveActivities, liveActivityBuilt, liveActivitySupported, startLiveActivity, updateLiveActivity } from "~/lib/liveActivity.ts";
import { setSimulatorOwnsIsland } from "~/lib/liveActivityNudge.ts";
import { colors, fonts } from "~/lib/theme.ts";
import { golfTabSample, type GolfSampleCompetition, type GolfSampleState } from "~/lib/golfTabSamples.ts";

/**
 * Dev only (Profile → Building blocks → Simulators → Golf tab): the trip's real Golf tab on a made-up trip, with switches for
 * every conditional — Team / Indi / Both / None, how many players, where the trip is (pre-trip → trip over), Predict and
 * Player Stats on or off, the team colors — so each state can be checked on the phone without a real trip.
 * The switches live behind the small SIM button top right, so the rest of the screen looks like the real one.
 * Live Activity: a DRAWING of the round's Dynamic Island (tap it: compact ↔ expanded) and lock screen card, from the same
 * sample trip. The real one is Swift; spec "Live Activity in Swift" in project_specs.md.
 */
const COMPETITIONS: [GolfSampleCompetition, string][] = [["team", "Team"], ["indi", "Indi"], ["both", "Both"], ["none", "None"]];
const PLAYERS = [4, 8, 12, 16, 24, 32];
const STATES: [GolfSampleState, string][] = [["scheduled", "Pre-trip"], ["live", "Live round"], ["roundEnd", "Round over"], ["between", "Between rounds"], ["complete", "Trip over"]];
const ISLAND: [IslandMode, string][] = [["compact", "Island"], ["expanded", "Expanded"], ["tiny", "Tiny circle"], ["lock", "Lock screen"], ["off", "Off"]];
const COLORS: [string, [string | null, string | null]][] = [["Maroon / White", ["maroon", "white"]], ["Default", [null, null]], ["Navy / Red", ["navy", "red"]], ["Green / Gold", ["green", "gold"]]];

export default function GolfTabSimulator() {
  const [competition, setCompetition] = useState<GolfSampleCompetition>("both");
  const [players, setPlayers] = useState(12);
  const [state, setState] = useState<GolfSampleState>("live");
  const [predict, setPredict] = useState(true);
  const [stats, setStats] = useState(true);
  const [colorsPick, setColorsPick] = useState(0);
  const [seed, setSeed] = useState(1);
  const [island, setIsland] = useState<IslandMode>("compact");
  // The phone's REAL Live Activity (Swift, Mac / EAS builds only): started from here, it follows every pick above.
  const [realId, setRealId] = useState<string | null>(null);
  const [realNote, setRealNote] = useState<string | null>(null);
  const sample = useMemo(() => golfTabSample({ competition, players, state, seed, predict, stats, teamColors: COLORS[colorsPick][1] }),
    [competition, players, state, seed, predict, stats, colorsPick]);
  // A new trip (or a new state) starts the Golf tab fresh, the way opening a trip would.
  const key = `${competition}:${players}:${state}:${seed}:${predict}:${stats}`;
  const live = useMemo(() => golfTabLiveActivity(sample, competition, state), [sample, competition, state]);
  const overlay = !live || island === "off" ? null : island === "lock"
    ? <LockScreen activity={live.activity} nowLocal={live.nowLocal} onClose={() => setIsland("compact")} />
    : <DynamicIsland activity={live.activity} nowLocal={live.nowLocal} mode={island} onPress={() => setIsland(island === "compact" ? "expanded" : "compact")} />;
  useEffect(() => {
    if (realId && live) updateLiveActivity(realId, live.activity, live.nowLocal).catch((error: Error) => { setRealId(null); setRealNote(error.message); });
  }, [realId, live]);
  const startReal = async () => {
    if (!live) return setRealNote("No round to show for these picks.");
    if (!liveActivitySupported()) return setRealNote("This iPhone can't show it: needs iOS 17.2+ and Live Activities on in Settings → Balata.");
    try {
      setSimulatorOwnsIsland(true); // the real trip round waits until End
      await endLiveActivities();
      setRealId(await startLiveActivity(live.activity, live.nowLocal));
      setIsland("off");
      setRealNote("Started. Lock the phone or go home to see it.");
    } catch (error) { setSimulatorOwnsIsland(false); setRealNote(error instanceof Error ? error.message : "Couldn't start it."); }
  };
  const endReal = async () => { await endLiveActivities(); setRealId(null); setRealNote("Ended."); setSimulatorOwnsIsland(false); };

  return (
    <SimulatorShell title="Golf tab simulator" overlay={overlay} controls={<>
      <SimRow label="Competition" items={COMPETITIONS} value={competition} onChange={setCompetition} />
      <SimRow label="Players" items={PLAYERS.map((n) => [n, String(n)] as [number, string])} value={players} onChange={setPlayers} />
      <SimRow label="Trip" items={STATES} value={state} onChange={setState} />
      <SimRow label="Predict" items={[[true, "On"], [false, "Off"]]} value={predict} onChange={setPredict} />
      <SimRow label="Player Stats" items={[[true, "On"], [false, "Off"]]} value={stats} onChange={setStats} />
      <SimRow label="Team colors" items={COLORS.map(([name], i) => [i, name] as [number, string])} value={colorsPick} onChange={setColorsPick} />
      <SimRow label="Live Activity" items={ISLAND} value={island} onChange={setIsland} />
      {liveActivityBuilt ? <>
        <SimButton label={realId ? "End the real one on my phone" : "Start the real one on my phone"} onPress={() => void (realId ? endReal() : startReal())} />
        {realNote && <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: colors.cream }}>{realNote}</Text>}
      </> : <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: "rgba(251,248,241,0.6)" }}>Real Live Activity: needs a Mac build (not Expo Go).</Text>}
      <SimButton label={`New random trip (#${seed})`} onPress={() => setSeed((s) => s + 1)} />
    </>}>
      <TripGolf key={key} match={sample.match} schedule={sample.schedule} structure={sample.structure} viewerName={sample.viewerName}
        roundLive={sample.roundLive} playerStats={stats} predict={{ on: predict, off: [] }} games={sample.games}
        tripStats={sample.tripStats} setup={sample.setup} sample />
    </SimulatorShell>
  );
}
