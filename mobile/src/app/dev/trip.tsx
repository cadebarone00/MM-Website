import { useEffect, useMemo, useState } from "react";
import { Text } from "react-native";
import { DynamicIsland, LockScreen, type IslandMode } from "~/components/dev/LiveActivityPreview.tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { TripPage } from "~/app/trips/[id].tsx";
import { useTripCurtain } from "~/components/TripCurtain.tsx";
import { GlassSwitch, nativeGlass } from "~/components/Glass.tsx";
import { PretendApple } from "~/components/PretendApple.tsx";
import { RateVisitsNow } from "~/components/trips/TripExtras.tsx";
import { tapLead } from "~/components/trips/TripHome.tsx";
import { holdMenusBuilt } from "~/components/HoldMenu.tsx";
import { calendarBuilt } from "~/lib/addToCalendar.ts";
import { placeCardBuilt, placeCardReady } from "~/lib/applePlaceCard.ts";
import { SAMPLE_TRIP_ID, sampleTripPage } from "@/lib/dev/sampleTripPage";
import { TRIP_MOD_ASSIGNMENTS } from "@/lib/platform/tripMods";
import { startMockTrip, stopMockTrip } from "~/lib/mockTripServer.ts";
import { golfTabLiveActivity } from "~/lib/golfTabLiveActivity.ts";
import { endLiveActivities, liveActivityBuilt, liveActivitySupported, startLiveActivity, updateLiveActivity } from "~/lib/liveActivity.ts";
import { setSimulatorOwnsIsland } from "~/lib/liveActivityNudge.ts";
import { colors, fonts } from "~/lib/theme.ts";
import { golfTabSample, type GolfSampleCompetition, type GolfSampleState } from "~/lib/golfTabSamples.ts";

/**
 * Dev only (Profile → Building blocks → Simulators → Trip simulator, project_specs.md "Trip simulator", 2026-11-30): the
 * REAL trip page (every tab, ☰ Golf Schedule, Trip Settings, Start round…) on a random made-up trip, served by a pretend
 * server inside the app, so nothing touches real trips. SIM (top right) picks: competition, players, where the trip is,
 * View as organizer / player, Predict, Player Stats, team colors, the drawn island, and a new random trip.
 * The drawn island comes from the Golf tab sample (same picks), not the trip page's data.
 */
const COMPETITIONS: [GolfSampleCompetition, string][] = [["team", "Team"], ["indi", "Indi"], ["both", "Both"], ["none", "None"]];
const PLAYERS = [4, 8, 12, 16, 24, 32];
const STATES: [GolfSampleState, string][] = [["scheduled", "Pre-trip"], ["live", "Live round"], ["roundEnd", "Round over"], ["between", "Between rounds"], ["complete", "Trip over"]];
const ISLAND: [IslandMode, string][] = [["compact", "Island"], ["expanded", "Expanded"], ["tiny", "Tiny circle"], ["lock", "Lock screen"], ["off", "Off"]];
/** The Maroon Masters look turns on from its Trip ID; the made-up trip borrows it (pretend server only, never the real trip). */
const MAROON_MASTERS_ID = Object.keys(TRIP_MOD_ASSIGNMENTS).find((id) => TRIP_MOD_ASSIGNMENTS[id] === "maroon-masters") ?? null;
const COLORS: [string, [string | null, string | null]][] = [["Maroon / White", ["maroon", "white"]], ["Default", [null, null]], ["Navy / Red", ["navy", "red"]], ["Green / Gold", ["green", "gold"]]];

export default function TripSimulator() {
  const [competition, setCompetition] = useState<GolfSampleCompetition>("both");
  const [players, setPlayers] = useState(12);
  const [state, setState] = useState<GolfSampleState>("live");
  const [predict, setPredict] = useState(true);
  const [stats, setStats] = useState(true);
  const [colorsPick, setColorsPick] = useState(0);
  const [seed, setSeed] = useState(1);
  const [island, setIsland] = useState<IslandMode>("off");
  const [viewAs, setViewAs] = useState<"organizer" | "player">("organizer");
  // Apple look (spec "Golf Trip Home, Apple look"): compare with and without Liquid Glass.
  const [glass, setGlass] = useState(true);
  const [look, setLook] = useState<"normal" | "maroon">("normal");
  const curtain = useTripCurtain();
  // Drawn copies of Apple's menu / New Event / place card for builds without the real add-ons ("Sim look-alikes").
  const [pretend, setPretend] = useState(true);
  // "Help Us Make Balata Better!" sheet with 3 sample places (pretend saves).
  const [rating, setRating] = useState(false);
  // The phone's REAL Live Activity (Swift, Mac / EAS builds only): started from here, it follows every pick above.
  const [realId, setRealId] = useState<string | null>(null);
  const [realNote, setRealNote] = useState<string | null>(null);
  const sample = useMemo(() => golfTabSample({ competition, players, state, seed, predict, stats, teamColors: COLORS[colorsPick][1] }),
    [competition, players, state, seed, predict, stats, colorsPick]);
  // The whole made-up trip, served by the pretend server inside the app (lib/mockTripServer.ts) to the REAL trip page.
  // Any pick = a fresh trip (changes made in the simulator are only kept until then).
  const key = `${competition}:${players}:${state}:${seed}:${predict}:${stats}:${colorsPick}:${viewAs}:${look}`;
  useMemo(() => {
    const page = sampleTripPage({ competition, players, state, seed, predict, stats, teamColors: COLORS[colorsPick][1], viewAs,
      today: new Date().toLocaleDateString("en-CA"), now: new Date().toISOString() });
    if (look === "maroon" && MAROON_MASTERS_ID) page.savedTrip = { ...page.savedTrip, trip: { ...page.savedTrip.trip, trip_code: MAROON_MASTERS_ID } };
    startMockTrip(page);
  }, [competition, players, state, seed, predict, stats, colorsPick, viewAs, look]);
  useEffect(() => () => stopMockTrip(), []);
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
    <SimulatorShell title="Trip simulator" ownsSafeArea overlay={overlay} controls={<>
      <SimRow label="Look" items={[["normal", "Normal"], ["maroon", "Maroon Masters"]]} value={look} onChange={setLook} />
      {/* Maroon Masters curtain load-in / load-out (owner 2026-12-14), without opening the real trip. */}
      <SimButton label="Curtain: play in" onPress={() => { curtain.closeIn(); setTimeout(() => curtain.ready("The Maroon Masters 2027"), 600); }} />
      <SimButton label="Curtain: play out" onPress={curtain.coverOut} />
      <SimRow label="Competition" items={COMPETITIONS} value={competition} onChange={setCompetition} />
      <SimRow label="Players" items={PLAYERS.map((n) => [n, String(n)] as [number, string])} value={players} onChange={setPlayers} />
      <SimRow label="Trip" items={STATES} value={state} onChange={setState} />
      <SimRow label="View as" items={[["organizer", "Organizer"], ["player", "Player"]]} value={viewAs} onChange={setViewAs} />
      <SimRow label="Predict" items={[[true, "On"], [false, "Off"]]} value={predict} onChange={setPredict} />
      <SimRow label="Player Stats" items={[[true, "On"], [false, "Off"]]} value={stats} onChange={setStats} />
      <SimRow label="Team colors" items={COLORS.map(([name], i) => [i, name] as [number, string])} value={colorsPick} onChange={setColorsPick} />
      <SimRow label="Island (drawing)" items={ISLAND} value={island} onChange={setIsland} />
      <SimRow label="Liquid Glass" items={[[true, "On"], [false, "Off"]]} value={glass} onChange={setGlass} />
      <SimRow label="Pretend Apple pieces" items={[[true, "On"], [false, "Off"]]} value={pretend} onChange={setPretend} />
      {!nativeGlass && <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: "rgba(251,248,241,0.6)" }}>Liquid Glass needs iOS 26 on an iPhone.</Text>}
      <SimButton label="Feel the 'team took the lead' tap" onPress={tapLead} />
      <SimButton label="Show the 'Help Us Make Balata Better!' sheet" onPress={() => setRating(true)} />
      {/* Phase 3 needs a new build (new native add-ons); this says whether the one on this phone has them. */}
      <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: holdMenusBuilt ? colors.cream : "rgba(251,248,241,0.6)" }}>
        {holdMenusBuilt ? "Press and hold a player on Home for Apple's menu." : pretend ? "Press-and-hold menus: PRETEND copy (hold a player on Home)." : "Press-and-hold menus: needs a new build."}
      </Text>
      <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: calendarBuilt ? colors.cream : "rgba(251,248,241,0.6)" }}>
        {calendarBuilt ? "Add to Calendar: Itinerary → tap a plan." : pretend ? "Add to Calendar: PRETEND copy (Itinerary → tap the dinner)." : "Add to Calendar: needs a new build."}
      </Text>
      <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: placeCardReady ? colors.cream : "rgba(251,248,241,0.6)" }}>
        {placeCardReady ? "Apple place card: Venue → Apple Maps info." : placeCardBuilt ? "Apple place card: needs iOS 18 or newer." : pretend ? "Apple place card: PRETEND copy (Venue → Apple Maps info)." : "Apple place card: needs a new build."}
      </Text>
      {liveActivityBuilt ? <>
        <SimButton label={realId ? "End the real one on my phone" : "Start the real one on my phone"} onPress={() => void (realId ? endReal() : startReal())} />
        {realNote && <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: colors.cream }}>{realNote}</Text>}
      </> : <Text style={{ fontFamily: fonts.capsSemibold, fontSize: 12, color: "rgba(251,248,241,0.6)" }}>Real Live Activity: needs a Mac build (not Expo Go).</Text>}
      <SimButton label={`New random trip (#${seed})`} onPress={() => setSeed((s) => s + 1)} />
    </>}>
      <GlassSwitch.Provider value={glass}><PretendApple.Provider value={pretend}><TripPage key={key} id={SAMPLE_TRIP_ID} curtain={false} /></PretendApple.Provider></GlassSwitch.Provider>
      {rating && <RateVisitsNow tripId={SAMPLE_TRIP_ID} onClose={() => setRating(false)} visits={[
        { placeId: "sim-deuce", name: "The Deuce", when: "Dinner · 7:30 PM", visitedOn: "2026-12-12" },
        { placeId: "sim-brewing", name: "Pinehurst Brewing Co.", when: "Drinks · 9:30 PM", visitedOn: "2026-12-12" },
        { placeId: "sim-drum", name: "Drum & Quill Public House", when: "Lunch · 12:30 PM", visitedOn: "2026-12-12" },
      ]} />}
    </SimulatorShell>
  );
}
