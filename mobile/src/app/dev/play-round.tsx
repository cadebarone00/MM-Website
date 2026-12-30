import { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HolesChoice, PersonalRoundSetup } from "@/lib/platform/personalRound";
import { holeRange } from "@/lib/platform/personalRound";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { PhoneRoundScreen, SharedRoundScreen } from "~/app/rounds/[id].tsx";
import { NewRoundPage } from "~/app/rounds/new.tsx";
import { useAuth } from "~/lib/auth.tsx";
import { PARTNER_NOT_IN, SIM_ROUND_ID, setMockPartnerOff, startMockScoring, startMockSharedRound, stopMockScoring } from "~/lib/mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE, sampleStats, sampleStrokes, type SampleStart } from "~/lib/scoringSamples.ts";
import { emptyStats } from "~/lib/useRoundScoring.ts";

/**
 * Dev only (Building blocks → Simulators → Play simulator, project_specs.md "Scoring simulators" + "Round Setup flow",
 * 2026-12-06/07): the REAL Play setup pages (Round details → Group) and the REAL round screens with THE scorecard, on a
 * sample course. Start Round on the setup pages opens the round with those choices (nothing is sent to the server).
 *   - Just me: the solo round kept in memory (never this phone's real round).
 *   - With the sample friend (Cam): the REAL round-with-friends screen on a pretend round (lib/mockScoringServer.ts) —
 *     turn Attest on for two-across scoring, red Card holes and the Submit rule; Partner's copy picks matching / one off.
 * Submit & Save goes to the pretend server, so nothing is saved.
 */
type Screen = "details" | "group" | "round";
const SCREENS: [Screen, string][] = [["details", "Details"], ["group", "Group"], ["round", "Round"]];
const HOLES: [HolesChoice, string][] = [["18", "18"], ["front", "Front 9"], ["back", "Back 9"]];
const STARTS: [SampleStart, string][] = [["empty", "Hole 1"], ["half", "Half done"], ["lastHole", "Last hole"]];
const CAM = { profileId: "sim-cam", name: "Cam Latto", handicap: 8 };

/** A pretend round with friends from the setup made on the Group page: me (host) + Cam, Cam's own scores already in. */
function pretendRound(setup: PersonalRoundSetup, me: string): SharedRound {
  const [start, end] = holeRange(setup.holes);
  const cams = sampleStrokes(setup.holes, "all").map((s, i) => (s === null ? null : s + (i % 3 === 1 ? 1 : 0)));
  return {
    id: SIM_ROUND_ID, host: me, status: "live", setup, startedAt: new Date().toISOString(),
    players: [{ profileId: me, name: "You", position: 0, status: "joined" }, { profileId: CAM.profileId, name: CAM.name, position: 1, status: "joined" }],
    holes: Array.from({ length: end - start }, (_, i) => ({ profileId: CAM.profileId, hole: start + i + 1, strokes: cams[start + i] })),
    guestHoles: [], picks: [], attestHoles: [],
  };
}

export default function PlayRoundSimulator() {
  const me = useAuth().session?.user.id ?? "me";
  const [screen, setScreen] = useState<Screen>("details");
  const [stats, setStats] = useState(false);
  const [holes, setHoles] = useState<HolesChoice>("18");
  const [start, setStart] = useState<SampleStart>("empty");
  // Save: works, the server says no, or no signal (scores stay on the phone and go through when it's back; owner 2026-12-30).
  const [save, setSave] = useState<"works" | "fails" | "offline">("works");
  const saveFails = save === "fails";
  const [friend, setFriend] = useState(true);
  // 0 = Cam's copy matches, 4 = hole 4 is one off, PARTNER_NOT_IN = Cam hasn't written mine down.
  const [partnerCopy, setPartnerCopy] = useState<number>(0);
  const partnerOff = partnerCopy === 0 ? null : partnerCopy;
  const [seed, setSeed] = useState(1);
  // The setup made on the simulator's setup pages (Start Round), used by the round until a pick changes.
  const [fromSetup, setFromSetup] = useState<PersonalRoundSetup | null>(null);
  useEffect(() => { startMockScoring({ saveFails, noSignal: save === "offline" }); }, [saveFails, save]);
  useEffect(() => () => stopMockScoring(), []);
  useEffect(() => { setMockPartnerOff(partnerOff); }, [partnerOff]);
  const withFriends = !!fromSetup?.players?.length;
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
  const startRound = (setup: PersonalRoundSetup) => {
    if (setup.players?.length) {
      // I already started from the Start Round page on the setup pages, like the real Start Round.
      void AsyncStorage.setItem(`balata-start-round:${SIM_ROUND_ID}:${me}`, "1").catch(() => {});
      startMockSharedRound(pretendRound(setup, me), me, partnerOff);
    } else startMockSharedRound(null, me, null);
    setFromSetup(setup);
    setSeed((n) => n + 1);
    setScreen("round");
  };
  const pickRound = <T,>(set: (v: T) => void) => (v: T) => { setFromSetup(null); set(v); };
  return (
    <SimulatorShell ownsSafeArea title="Play simulator" controls={(
      <>
        <SimRow label="Screen" items={SCREENS} value={screen} onChange={(v) => { setFromSetup(null); setScreen(v); }} />
        <SimRow label="Friend" items={[[true, "Cam (to attest)"], [false, "None"]]} value={friend} onChange={(v) => { setFromSetup(null); setFriend(v); setSeed((n) => n + 1); }} />
        {/* The round sheet's green / red / grey (owner 2026-12-30): green when it matches, red on hole 4, grey while Cam isn't in. Save → Fails shows "not sent". */}
        <SimRow label="Partner's copy" items={[[0, "Matches"], [4, "Hole 4 off"], [PARTNER_NOT_IN, "Not in yet"]]} value={partnerCopy} onChange={setPartnerCopy} />
        <SimRow label="Stats" items={[[false, "Off"], [true, "On"]]} value={stats} onChange={pickRound(setStats)} />
        <SimRow label="Holes" items={HOLES} value={holes} onChange={pickRound(setHoles)} />
        <SimRow label="Start at" items={STARTS} value={start} onChange={pickRound(setStart)} />
        <SimRow label="Save" items={[["works", "Works"], ["fails", "Fails"], ["offline", "No signal"]]} value={save} onChange={setSave} />
        <SimButton label="New round" onPress={() => { setFromSetup(null); setSeed((n) => n + 1); }} />
      </>
    )}>
      {screen !== "round"
        ? <NewRoundPage key={`${screen}:${friend}:${seed}`} sim={{ course: SAMPLE_SCORING_COURSE, page: screen, players: friend ? [CAM] : [], onStart: startRound }} />
        : withFriends ? <SharedRoundScreen key={`shared:${seed}`} id={SIM_ROUND_ID} />
        : <PhoneRoundScreen key={`${stats}:${holes}:${start}:${seed}:${fromSetup ? "setup" : "sample"}`} sim={sim} />}
    </SimulatorShell>
  );
}
