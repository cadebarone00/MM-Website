import { useEffect, useMemo, useState } from "react";
import { Text } from "~/components/Text.tsx";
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
import { SAMPLE_TRIP_ID, sampleTripPage, type SampleIndiType, type SampleRoundFormat, type SampleTeamType } from "@/lib/dev/sampleTripPage";
import { momentLabel, stepMoment, SIM_SCHEDULE, type SimMoment, type SimPhase } from "@/lib/dev/simTimeline";
import { TRIP_MOD_ASSIGNMENTS } from "@/lib/platform/tripMods";
import { setMockFollowers, setMockMatchComments, setMockScorekeeping, startMockTrip, stopMockTrip, type MockFollowers, type MockMatchComments, type MockScorekeeping } from "~/lib/mockTripServer.ts";
import { golfTabLiveActivity } from "~/lib/golfTabLiveActivity.ts";
import { endLiveActivities, liveActivityBuilt, liveActivitySupported, startLiveActivity, updateLiveActivity } from "~/lib/liveActivity.ts";
import { setSimulatorOwnsIsland } from "~/lib/liveActivityNudge.ts";
import { colors, fonts, withAlpha } from "~/lib/theme.ts";
import { golfTabSample, type GolfSampleCompetition, type GolfSampleState } from "~/lib/golfTabSamples.ts";

/**
 * Dev only (Profile → Building blocks → Simulators → Trip simulator, project_specs.md "Trip simulator", 2026-11-30): the
 * REAL trip page (every tab, ☰ Golf Schedule, Trip Settings, Start round…) on a random made-up trip, served by a pretend
 * server inside the app, so nothing touches real trips. SIM (top right) picks: competition, players, where the trip is,
 * View as organizer / player, Predict, Player Stats, team colors, the drawn island, and a new random trip.
 * The drawn island comes from the Golf tab sample (same picks), not the trip page's data.
 */
/** Owner 2026-12-16: Individual and Team comps picked separately, every kind Trip Settings has, and each round's format. */
const INDI_COMPS: [SampleIndiType | "none", string][] = [["none", "None"], ["Stroke Play", "Stroke Play"], ["Stableford", "Stableford"]];
const TEAM_COMPS: [SampleTeamType | "none", string][] = [["none", "None"], ["2 Teams", "2 Teams"], ["Pairs", "Pairs"], ["3-Ball", "3-Ball"], ["4-Ball", "4-Ball"]];
type WinBy = "points" | "strokes" | "counting" | "players";
const WIN_BY: [WinBy, string][] = [["points", "Points"], ["strokes", "Total Strokes"], ["counting", "Counting Strokes"], ["players", "Best Players"]];
const FORMATS = ["Singles", "Fourball", "Alternate Shot", "Chapman", "Scramble", "Shamble", "Stroke Play", "Stableford", "Counting Scores"];
const COUNTS: [number, string][] = [1, 2, 3, 4].map((n) => [n, String(n)]);
const roundKeyOf = (index: number) => { const r = SIM_SCHEDULE[index]; return `${r.day}-${r.slot}`; };
const PLAYERS = [2, 4, 8, 12, 16, 24, 32];
/** Trip simulator timeline (spec Project 2): Week before → each round's Before / Live / After → Week after. */
type When = "weekBefore" | "dayBefore" | "trip" | "dayAfter" | "weekAfter";
const WHEN: [When, string][] = [["weekBefore", "Week before"], ["dayBefore", "Day before"], ["trip", "Trip"], ["dayAfter", "Day after"], ["weekAfter", "Week after"]];
const PHASES: [SimPhase, string][] = [["before", "Before"], ["live", "Live"], ["after", "After"]];
const DAYS: [number, string][] = [0, 1, 2, 3].map((d) => [d, `Day ${d + 1}`]);
const dayOf = (round: number) => SIM_SCHEDULE.find((r) => r.round === round)?.day ?? 0;
/** The drawn island / real Live Activity follow the Golf tab sample's simpler states. */
const islandState = (m: SimMoment): GolfSampleState => m.kind === "round" ? (m.phase === "live" ? "live" : m.phase === "after" ? "roundEnd" : "scheduled")
  : m.kind === "dayAfter" || m.kind === "weekAfter" ? "complete" : "scheduled";
const pad2 = (n: number) => String(n).padStart(2, "0");
const ISLAND: [IslandMode, string][] = [["compact", "Island"], ["expanded", "Expanded"], ["tiny", "Tiny circle"], ["lock", "Lock screen"], ["off", "Off"]];
/** The Maroon Masters look turns on from its Trip ID; the made-up trip borrows it (pretend server only, never the real trip). */
const MAROON_MASTERS_ID = Object.keys(TRIP_MOD_ASSIGNMENTS).find((id) => TRIP_MOD_ASSIGNMENTS[id] === "maroon-masters") ?? null;
const COLORS: [string, [string | null, string | null]][] = [["Maroon / White", ["maroon", "white"]], ["Default", [null, null]], ["Navy / Red", ["navy", "red"]], ["Green / Gold", ["green", "gold"]]];

export default function TripSimulator() {
  const [indiComp, setIndiComp] = useState<SampleIndiType | "none">("Stroke Play");
  const [teamComp, setTeamComp] = useState<SampleTeamType | "none">("2 Teams");
  const [winBy, setWinBy] = useState<WinBy>("points");
  const [winCount, setWinCount] = useState(3);
  const [pairsMode, setPairsMode] = useState<"match" | "score">("match");
  // Each round's own format (null = the made-up trip's default for that round); the round being edited in SIM.
  const [roundFormats, setRoundFormats] = useState<(SampleRoundFormat | null)[]>(() => SIM_SCHEDULE.map(() => null));
  const [editRound, setEditRound] = useState(0);
  const competition: GolfSampleCompetition = indiComp !== "none" && teamComp !== "none" ? "both" : indiComp !== "none" ? "indi" : teamComp !== "none" ? "team" : "none";
  const [players, setPlayers] = useState(12);
  const [moment, setMoment] = useState<SimMoment>({ kind: "round", round: 3, phase: "live" });
  const state = islandState(moment);
  const momentKey = JSON.stringify(moment);
  const [predict, setPredict] = useState(true);
  const [stats, setStats] = useState(true);
  const [colorsPick, setColorsPick] = useState(0);
  const [seed, setSeed] = useState(1);
  const [island, setIsland] = useState<IslandMode>("off");
  const [viewAs, setViewAs] = useState<"organizer" | "player">("organizer");
  // Apple look (spec "Golf Trip Home, Apple look"): compare with and without Liquid Glass.
  const [glass, setGlass] = useState(true);
  const [look, setLook] = useState<"normal" | "maroon">("normal");
  const [matchComments, setMatchComments] = useState<MockMatchComments>("many");
  const [followersPick, setFollowersPick] = useState<MockFollowers>("few");
  // How the live round is scored: as set, or a Scorekeeper round where I keep the card / someone else does.
  const [keeperPick, setKeeperPick] = useState<MockScorekeeping>("off");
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
  const comps = JSON.stringify([indiComp, teamComp, winBy, winCount, pairsMode, roundFormats]);
  const key = `${competition}:${players}:${momentKey}:${seed}:${predict}:${stats}:${colorsPick}:${viewAs}:${look}:${matchComments}:${followersPick}:${comps}:${keeperPick}`;
  const tripPage = useMemo(() => {
    const clock = new Date();
    const page = sampleTripPage({ competition, players, moment, seed, predict, stats, teamColors: COLORS[colorsPick][1], viewAs,
      indiType: indiComp === "none" ? undefined : indiComp, teamType: teamComp === "none" ? undefined : teamComp, teamWinBy: winBy, teamWinCount: winCount, pairsMode, roundFormats,
      today: clock.toLocaleDateString("en-CA"), now: clock.toISOString(), nowLocal: `${pad2(clock.getHours())}:${pad2(clock.getMinutes())}` });
    if (look === "maroon" && MAROON_MASTERS_ID) page.savedTrip = { ...page.savedTrip, trip: { ...page.savedTrip.trip, trip_code: MAROON_MASTERS_ID } };
    startMockTrip(page);
    return page;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `comps` covers the comp picks
  }, [competition, players, momentKey, seed, predict, stats, colorsPick, viewAs, look, comps]);
  // The round being edited: its pick, else what the made-up trip gave it.
  const savedFormats = (tripPage.setupSnapshot.values.compFormats ?? {}) as Record<string, SampleRoundFormat & { players?: number }>;
  const shownFormat: SampleRoundFormat = roundFormats[editRound] ?? (({ players: _p, ...rest }) => rest)(savedFormats[roundKeyOf(editRound)] ?? { format: "Singles", matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross" });
  const setRound = (change: Partial<SampleRoundFormat>) => setRoundFormats((list) => list.map((f, i) => i === editRound ? { ...shownFormat, ...change } : f));
  useEffect(() => () => stopMockTrip(), []);
  // The Golf tab picks it up on its next refresh (a few seconds).
  useMemo(() => setMockMatchComments(matchComments), [matchComments]);
  useMemo(() => setMockFollowers(followersPick), [followersPick]);
  useMemo(() => setMockScorekeeping(keeperPick), [keeperPick]);
  // The Look switch also picks the Live Activity's colors (Balata green, or the Maroon Masters maroon).
  const live = useMemo(() => {
    const found = golfTabLiveActivity(sample, competition, state);
    return found && { ...found, activity: { ...found.activity, look: look === "maroon" ? "maroonMasters" as const : "balata" as const } };
  }, [sample, competition, state, look]);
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
      <SimButton label="Curtain: play in" onPress={() => { curtain.closeIn(); setTimeout(() => curtain.ready("The Maroon Masters", "2027"), 600); }} />
      <SimButton label="Curtain: play out" onPress={curtain.coverOut} />
      <SimRow label="Indi Comp" items={INDI_COMPS} value={indiComp} onChange={setIndiComp} />
      <SimRow label="Team Comp" items={TEAM_COMPS} value={teamComp} onChange={setTeamComp} />
      {teamComp === "2 Teams" && <SimRow label="Won by" items={WIN_BY} value={winBy} onChange={setWinBy} />}
      {teamComp === "2 Teams" && (winBy === "counting" || winBy === "players") && <SimRow label="How many count" items={COUNTS} value={winCount} onChange={setWinCount} />}
      {teamComp === "Pairs" && <SimRow label="Pairs compete by" items={[["match", "Match play"], ["score", "Score"]]} value={pairsMode} onChange={setPairsMode} />}
      {competition !== "none" && <>
        <SimRow label="Round format: which round" items={SIM_SCHEDULE.map((_, i) => [i, `R${i + 1}`] as [number, string])} value={editRound} onChange={setEditRound} />
        <SimRow label={`Round ${editRound + 1} format`} items={FORMATS.map((f) => [f, f] as [string, string])} value={shownFormat.format} onChange={(format) => setRound({ format, ...(format === "Counting Scores" ? { matchType: "Stroke Play", count: shownFormat.count ?? 3 } : {}) })} />
        <SimRow label="Match / Stroke" items={[["Match Play", "Match play"], ["Stroke Play", "Stroke play"]]} value={shownFormat.matchType} onChange={(matchType) => setRound({ matchType })} />
        <SimRow label="Gross / Net" items={[["Gross", "Gross"], ["Net", "Net"], ["Both", "Both"]]} value={shownFormat.scoring} onChange={(scoring) => setRound({ scoring })} />
        <SimRow label="Nassau" items={[[true, "On"], [false, "Off"]]} value={shownFormat.nassau} onChange={(nassau) => setRound({ nassau })} />
        <SimRow label="Points per match" items={[[1, "1"], [2, "2"]]} value={shownFormat.pointsPerMatch} onChange={(pointsPerMatch) => setRound({ pointsPerMatch })} />
        {shownFormat.format === "Counting Scores" && <SimRow label="How many count" items={COUNTS} value={shownFormat.count ?? 3} onChange={(count) => setRound({ count })} />}
        {shownFormat.format === "Counting Scores" && <SimRow label="Count by" items={[["strokes", "Strokes"], ["stableford", "Stableford"]]} value={shownFormat.countBy ?? "strokes"} onChange={(countBy) => setRound({ countBy })} />}
        <SimButton label="Mixed formats (reset every round)" onPress={() => setRoundFormats(SIM_SCHEDULE.map(() => null))} />
      </>}
      <SimRow label="Players" items={PLAYERS.map((n) => [n, String(n)] as [number, string])} value={players} onChange={setPlayers} />
      <SimRow label="When" items={WHEN} value={moment.kind === "round" ? "trip" : moment.kind}
        onChange={(when) => setMoment(when === "trip" ? { kind: "round", round: 1, phase: "before" } : { kind: when })} />
      {moment.kind === "round" && <>
        <SimRow label="Day" items={DAYS} value={dayOf(moment.round)}
          onChange={(day) => setMoment({ kind: "round", round: SIM_SCHEDULE.find((r) => r.day === day)!.round, phase: moment.phase })} />
        <SimRow label="Round" items={SIM_SCHEDULE.filter((r) => r.day === dayOf(moment.round)).map((r) => [r.round, `Round ${r.round}`] as [number, string])}
          value={moment.round} onChange={(round) => setMoment({ ...moment, round })} />
        <SimRow label="Moment" items={PHASES} value={moment.phase} onChange={(phase) => setMoment({ ...moment, phase })} />
      </>}
      <SimButton label="◀ Earlier" onPress={() => setMoment((m) => stepMoment(m, -1))} />
      <SimButton label="Later ▶" onPress={() => setMoment((m) => stepMoment(m, 1))} />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.cream }}>{momentLabel(moment)}</Text>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: withAlpha(colors.cream, 0.6) }}>Scores you enter are kept until you change a pick.</Text>
      <SimRow label="View as" items={[["organizer", "Organizer"], ["player", "Player"]]} value={viewAs} onChange={setViewAs} />
      <SimRow label="Predict" items={[[true, "On"], [false, "Off"]]} value={predict} onChange={setPredict} />
      <SimRow label="Player Stats" items={[[true, "On"], [false, "Off"]]} value={stats} onChange={setStats} />
      <SimRow label="Match comments" items={[["many", "Many"], ["few", "One"], ["none", "None yet"], ["off", "Off"]]} value={matchComments} onChange={setMatchComments} />
      <SimRow label="Followers" items={[["none", "None"], ["few", "Few"], ["many", "Many"]]} value={followersPick} onChange={setFollowersPick} />
      <SimRow label="Scorekeeper" items={[["off", "Off"], ["mine", "I Keep Score"], ["theirs", "Someone Else"]]} value={keeperPick} onChange={setKeeperPick} />
      <SimRow label="Team colors" items={COLORS.map(([name], i) => [i, name] as [number, string])} value={colorsPick} onChange={setColorsPick} />
      <SimRow label="Island (drawing)" items={ISLAND} value={island} onChange={setIsland} />
      <SimRow label="Liquid Glass" items={[[true, "On"], [false, "Off"]]} value={glass} onChange={setGlass} />
      <SimRow label="Pretend Apple pieces" items={[[true, "On"], [false, "Off"]]} value={pretend} onChange={setPretend} />
      {!nativeGlass && <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: withAlpha(colors.cream, 0.6) }}>Liquid Glass needs iOS 26 on an iPhone.</Text>}
      <SimButton label="Feel the 'team took the lead' tap" onPress={tapLead} />
      <SimButton label="Show the 'Help Us Make Balata Better!' sheet" onPress={() => setRating(true)} />
      {/* Phase 3 needs a new build (new native add-ons); this says whether the one on this phone has them. */}
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: holdMenusBuilt ? colors.cream : "rgba(251,248,241,0.6)" }}>
        {holdMenusBuilt ? "Press and hold a player on Home for Apple's menu." : pretend ? "Press-and-hold menus: PRETEND copy (hold a player on Home)." : "Press-and-hold menus: needs a new build."}
      </Text>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: calendarBuilt ? colors.cream : "rgba(251,248,241,0.6)" }}>
        {calendarBuilt ? "Add to Calendar: Itinerary → tap a plan." : pretend ? "Add to Calendar: PRETEND copy (Itinerary → tap the dinner)." : "Add to Calendar: needs a new build."}
      </Text>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: placeCardReady ? colors.cream : "rgba(251,248,241,0.6)" }}>
        {placeCardReady ? "Apple place card: Venue → Apple Maps info." : placeCardBuilt ? "Apple place card: needs iOS 18 or newer." : pretend ? "Apple place card: PRETEND copy (Venue → Apple Maps info)." : "Apple place card: needs a new build."}
      </Text>
      {liveActivityBuilt ? <>
        <SimButton label={realId ? "End the real one on my phone" : "Start the real one on my phone"} onPress={() => void (realId ? endReal() : startReal())} />
        {realNote && <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.cream }}>{realNote}</Text>}
      </> : <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: withAlpha(colors.cream, 0.6) }}>Real Live Activity: needs a Mac build (not Expo Go).</Text>}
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
