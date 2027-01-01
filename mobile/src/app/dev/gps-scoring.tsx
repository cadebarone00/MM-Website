import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StyleSheet } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { GpsScoringCourse } from "@/lib/platform/golfGps/courseMap/gpsScoringCourse";
import { nineHoleCourse, type PersonalRoundSetup, type ScoringCourse } from "@/lib/platform/personalRound";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { useJoinMe } from "~/lib/joinMe.ts";
import { useCourse3dFolder } from "~/lib/useCourse3dFolder.ts";
import { setSimFlatMap } from "~/components/gps/Hole3dView.tsx";
import { setSimLocationAnswer } from "~/components/gps/HoleMap.tsx";
import { SharedRoundScreen } from "~/app/rounds/[id].tsx";
import { apiRaw } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { saveDrafts, saveRoundShots, withDraft } from "~/lib/gpsScoringStore.ts";
import {
  downloadedGpsCourse, sampleGpsCourse, sampleGpsDraft, sampleGpsMarkers, setMockGpsCourseReady, setMockGpsFolder, setMockGpsForward, setMockGpsSignal, simScoringCourse, startMockGps,
  startMockScoring, startMockSharedRound, stopMockScoring, type SampleGpsDraft,
} from "~/lib/mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE } from "~/lib/scoringSamples.ts";
import { forgetGpsNotReady } from "~/lib/useGpsRound.ts";
import { gpsStatsSoFar } from "~/lib/gpsCard.ts";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { saveMyStats } from "~/lib/useRoundScoring.ts";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * Dev only (Building blocks → Simulators → GPS Scoring simulator, GPS scoring plan 3 Task 9): the REAL Play round
 * screen and GPS hole screen on a pretend GPS-ready course (18 copies of the shot-engine fixture hole), or on a real
 * course's shapes (SIM → Course, owner 2026-12-19: downloaded once from the real server). The course shapes, tees, pins
 * and shots are answered by the pretend server (lib/mockScoringServer.ts); every SIM state is set by preparing that data
 * (and the phone's own drafts), then reopening the round. The round has its own id and keys, so the phone's real round
 * and GPS data are never touched; they are cleared when the simulator closes.
 */
const ROUND_ID = "sim-gps-round";
const SAMPLE_REF = "simulator-gps-course";
const SAMPLE_COURSE = { ...SAMPLE_SCORING_COURSE, ref: SAMPLE_REF };
const SAMPLE_GPS = sampleGpsCourse(SAMPLE_REF, SAMPLE_COURSE.par);

/** Real GPS-ready courses the simulator can run on: add a course with one line (its name and library ref). */
const REAL_COURSES: { name: string; ref: string }[] = [
  { name: "Pete Dye Challenge", ref: "maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834" },
  { name: "Arnold Palmer", ref: "maroon:7f18f8e4-62eb-4f1f-a479-e459bfb030fe" },
];
const SAMPLE = "sample";
type CourseChoice = string; // SAMPLE, or a real course's ref
const COURSE_CHOICES: [CourseChoice, string][] = [[SAMPLE, "Sample"], ...REAL_COURSES.map((c): [CourseChoice, string] => [c.ref, c.name])];
const couldNotLoad = (name: string) => `Couldn't load ${name}. Check you're signed in and online.`;

type HoleState = "none" | "markers" | SampleGpsDraft;
const HOLE_STATES: [HoleState, string][] = [
  ["none", "No tee or pin yet"], ["markers", "Tee and pin saved"], ["on_green", "On the green"],
  ["penalty", "Penalty prompt"], ["rundown", "Rundown"], ["picked_up", "Picked up"],
];
/** On a real course only these work: the others start from drafts drawn on the sample hole. */
const REAL_HOLE_STATES = HOLE_STATES.filter(([id]) => id === "none" || id === "markers");
const HINTS: Record<HoleState, string> = {
  none: "Tap Plot Shots on hole 1, set the tee, then the pin.",
  markers: "Tap Plot Shots on any hole: the tee and pin are already saved.",
  on_green: "Tap Plot Shots on hole 1: two shots in, now putting.",
  penalty: "Tap Plot Shots on hole 1, then drag your next shot onto the blue water to see Penalty Area, or tap Penalty to see Penalty.",
  rundown: "Tap Plot Shots on hole 1: the rundown of a holed 4.",
  picked_up: "Tap Plot Shots on hole 1: picked up, type a score in the rundown.",
};

/** The course the round is on: the sample, or a downloaded real course. */
type SimCourse = { scoring: ScoringCourse; gps: GpsScoringCourse };
const SAMPLE_SIM: SimCourse = { scoring: SAMPLE_COURSE, gps: SAMPLE_GPS };

const CAM = { profileId: "sim-cam", name: "Cam Latto" };
/** A pretend round on the simulator's course, stats on: only me, or with Cam to attest (Cam made par on every hole). */
function pretendRound(me: string, myName: string, course: ScoringCourse, attesting: boolean): SharedRound {
  const tee = course.tees[0];
  const setup: PersonalRoundSetup = { course, tee: { name: tee.name, rating: tee.rating, slope: tee.slope }, holes: nineHoleCourse(course) ? "front" : "18", stats: true, gpsScoring: true, countForHandicap: true, datePlayed: new Date().toLocaleDateString("en-CA"), ...(attesting ? { attestPairs: [[me, CAM.profileId]] } : {}) };
  return {
    id: ROUND_ID, host: me, status: "live", setup, startedAt: new Date().toISOString(),
    players: [{ profileId: me, name: myName, position: 0, status: "joined" }, ...(attesting ? [{ ...CAM, position: 1, status: "joined" as const }] : [])],
    holes: attesting ? course.par.map((strokes, i) => ({ profileId: CAM.profileId, hole: i + 1, strokes })) : [], guestHoles: [], picks: [], attestHoles: [],
  };
}

/** Everything this simulator keeps on the phone, forgotten (a real course's saved shapes are real data and stay). */
async function clearPhone(me: string): Promise<void> {
  await saveRoundShots(ROUND_ID, null); // the shots, unsent saves and drafts
  await saveMyStats(ROUND_ID, null);
  await AsyncStorage.multiRemove([`balata-gps-course:${SAMPLE_REF}`, `balata-start-round:${ROUND_ID}:${me}`]).catch(() => {});
}

export default function GpsScoringSimulator() {
  const me = useAuth().session?.user.id ?? "me";
  const [courseChoice, setCourseChoice] = useState<CourseChoice>(SAMPLE);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);
  const [holeState, setHoleState] = useState<HoleState>("none");
  const [signal, setSignal] = useState(true);
  const [courseReady, setCourseReady] = useState(true);
  const [locationDenied, setLocationDenied] = useState(false);
  const [flatMap, setFlatMap] = useState(false); // Map → Flat: the flat map even on a course with 3D holes
  // 3D course → Send (owner 2026-12-20): every hole submitted here is also sent to the real server as "my simulator
  // round", which HQ's Play a Round can watch. Never a real round. Only on a real course (the sample hole is nowhere real).
  const [sendTo3d, setSendTo3d] = useState(false);
  const [sendNote, setSendNote] = useState<string | null>(null);
  // Stats so far (owner 2026-12-31): what the submitted holes' shots add up to.
  const [played, setPlayed] = useState<HoleShots[]>([]);
  // Bumped to reopen the round screen (its GPS loads again from the pretend server and the phone).
  const [seed, setSeed] = useState(0);
  const reopen = () => setSeed((n) => (n > 0 ? n + 1 : n)); // while preparing, the prepare opens it
  // The Signal and Ready picks and the course, read by `prepare` (a new hole state keeps them).
  const myName = useJoinMe()?.name ?? "Player";
  const [attesting, setAttesting] = useState(false);
  const modes = useRef({ signal, courseReady, attesting, myName });
  modes.current = { signal, courseReady, attesting, myName };
  const simCourse = useRef<SimCourse>(SAMPLE_SIM);
  // Only the newest prepare (or course download) shows its round (picks tapped quickly one after another).
  const preparing = useRef(0);

  /** A fresh round in `state`: the pretend server's round, course, markers and shots, and the phone's draft for hole 1. */
  const prepare = useCallback(async (state: HoleState) => {
    const mine = ++preparing.current;
    const { scoring, gps } = simCourse.current;
    const onSample = gps === SAMPLE_GPS;
    setSeed(0); // nothing shows while the data is being prepared
    setPlayed([]);
    startMockScoring({ saveFails: false });
    startMockSharedRound(pretendRound(me, modes.current.myName, scoring, modes.current.attesting), me, null);
    startMockGps(ROUND_ID, gps, me, state === "none" ? [] : sampleGpsMarkers(gps, me));
    setMockGpsSignal(modes.current.signal);
    setMockGpsCourseReady(modes.current.courseReady);
    await clearPhone(me);
    if (preparing.current !== mine) return;
    // The ready-made drafts are drawn on the sample hole: never on a real course.
    if (onSample && state !== "none" && state !== "markers") await saveDrafts(ROUND_ID, withDraft({}, sampleGpsDraft(1, state)));
    // Straight to the round (the Start Round page is the Play simulator's).
    await AsyncStorage.setItem(`balata-start-round:${ROUND_ID}:${me}`, "1").catch(() => {});
    if (preparing.current === mine) setSeed(1);
  }, [me]);

  useEffect(() => { void prepare("none"); }, [prepare, myName]);
  // Tapping a finished hole on the card opens its shots in 3D, as on a real round (a real course with 3D holes only).
  const folder = useCourse3dFolder(courseChoice === SAMPLE ? null : courseChoice);
  useEffect(() => { setMockGpsFolder(folder); }, [folder, seed]);
  useEffect(() => () => {
    preparing.current++;
    stopMockScoring();
    forgetGpsNotReady(SAMPLE_REF);
    for (const c of REAL_COURSES) forgetGpsNotReady(c.ref);
    setSimLocationAnswer(null);
    setSimFlatMap(false);
    void clearPhone(me);
  }, [me]);

  const backToSample = (state: HoleState) => {
    simCourse.current = SAMPLE_SIM;
    setCourseChoice(SAMPLE);
    void prepare(state);
  };

  const pickCourseChoice = (choice: CourseChoice) => {
    setLoadProblem(null);
    const real = REAL_COURSES.find((c) => c.ref === choice);
    if (!real) { backToSample(holeState); return; }
    // Only tee-and-pin states work on a real course.
    const state: HoleState = holeState === "markers" ? "markers" : "none";
    setHoleState(state);
    setCourseChoice(real.ref);
    const mine = ++preparing.current;
    setSeed(0);
    // The download goes to the REAL server: the pretend server is off until the round is prepared again.
    stopMockScoring();
    forgetGpsNotReady(real.ref);
    void (async () => {
      const reply = await apiRaw<unknown>(`/api/courses/${encodeURIComponent(real.ref)}/gps-scoring`);
      if (preparing.current !== mine) return;
      const gps = downloadedGpsCourse(real.ref, reply);
      if (!gps) { setLoadProblem(couldNotLoad(real.name)); backToSample(state); return; }
      simCourse.current = { scoring: simScoringCourse(SAMPLE_COURSE, gps), gps };
      void prepare(state);
    })().catch(() => {
      if (preparing.current !== mine) return;
      setLoadProblem(couldNotLoad(real.name));
      backToSample(state);
    });
  };

  useEffect(() => {
    setMockGpsForward((hole) => {
      setPlayed((holes) => [...holes.filter((h) => h.hole !== hole.hole), hole]);
      if (!sendTo3d) return;
      const courseRef = simCourse.current.gps.ref;
      if (simCourse.current.gps === SAMPLE_GPS) { setSendNote("Pick Pete Dye Challenge first: the sample hole is not a real place."); return; }
      void apiRaw<{ ok?: boolean }>("/api/app/gps-sim", { method: "PUT", body: { courseRef, hole } }).then((reply) => {
        setSendNote(reply.status === 200 ? `Hole ${hole.hole} sent to the 3D course.` : reply.status === 503 ? "The server isn't set up for this yet (gps_sim_rounds.sql)." : reply.status === 401 ? "Sign in to send holes to the 3D course." : `Hole ${hole.hole} could not be sent. Submit it again.`);
      }).catch(() => setSendNote(`Hole ${hole.hole} could not be sent. Check your connection and submit it again.`));
    });
    return () => setMockGpsForward(null);
  }, [sendTo3d]);
  const clearSimRound = () => {
    void apiRaw<{ ok?: boolean }>("/api/app/gps-sim", { method: "DELETE" }).then((reply) => setSendNote(reply.status === 200 ? "Simulator round cleared on the 3D course." : "Could not clear the simulator round."))
      .catch(() => setSendNote("Could not clear the simulator round."));
  };

  const pickHole = (state: HoleState) => { setHoleState(state); void prepare(state); };
  const pickSignal = (on: boolean) => {
    setSignal(on);
    setMockGpsSignal(on);
    // Signal back: reopening the round sends the unsent holes, as the app coming back to the front does.
    if (on) reopen();
  };
  const pickReady = (ready: boolean) => {
    setCourseReady(ready);
    setMockGpsCourseReady(ready);
    forgetGpsNotReady(simCourse.current.gps.ref);
    reopen();
  };
  const pickLocation = (denied: boolean) => {
    setLocationDenied(denied);
    setSimLocationAnswer(denied ? false : null);
    reopen();
  };
  const pickMap = (flat: boolean) => {
    setFlatMap(flat);
    setSimFlatMap(flat);
    reopen();
  };
  const pickAttesting = (on: boolean) => { setAttesting(on); modes.current.attesting = on; void prepare(holeState); };
  const onReal = courseChoice !== SAMPLE;
  const stats = gpsStatsSoFar(played, simCourse.current.gps);
  const holeHint = onReal ? `${HINTS[holeState]} ${flatMap ? "On a real course, play the hole by hand." : "Drag the pin, then tap Submit Shot."}` : HINTS[holeState];
  const hint = !courseReady ? "Course not ready: the Plot Shots button is hidden, score on the card."
    : !signal ? "No signal: Submit Hole still moves on and the header shows how many are unsent. Pick Signal to send them."
    : locationDenied ? `${holeHint} No blue dot for you on the map.`
    : holeHint;

  return (
    <SimulatorShell ownsSafeArea background={colors.darkBackground} title="GPS Scoring simulator" controls={(
      <>
        <SimRow label="Course" items={COURSE_CHOICES} value={courseChoice} onChange={pickCourseChoice} />
        {loadProblem && <Text style={styles.problem}>{loadProblem}</Text>}
        <SimRow label="Hole" items={onReal ? REAL_HOLE_STATES : HOLE_STATES} value={holeState} onChange={pickHole} />
        <SimRow label="Attesting" items={[[false, "Off"], [true, "Cam (to attest)"]]} value={attesting} onChange={pickAttesting} />
        <SimRow label="Signal" items={[[true, "Signal"], [false, "No signal"]]} value={signal} onChange={pickSignal} />
        <SimRow label="Ready" items={[[true, "GPS-ready"], [false, "Course not ready"]]} value={courseReady} onChange={pickReady} />
        <SimRow label="Location" items={[[false, "Allowed"], [true, "Location denied"]]} value={locationDenied} onChange={pickLocation} />
        <SimRow label="Map" items={[[false, "3D"], [true, "Flat"]]} value={flatMap} onChange={pickMap} />
        <SimRow label="3D course" items={[[false, "Off"], [true, "Send to the 3D course"]]} value={sendTo3d} onChange={(on: boolean) => { setSendTo3d(on); setSendNote(on && !onReal ? "Pick Pete Dye Challenge above, then submit a hole." : on ? "On: every hole you submit is sent. Watch it in HQ, Graphics, Play a Round, Phone simulator." : null); }} />
        {sendTo3d && <SimButton label="Clear simulator round" onPress={clearSimRound} />}
        {sendNote && <Text style={styles.problem}>{sendNote}</Text>}
        <Text style={styles.hint}>{stats.holes === 0 ? "Stats so far: submit a hole to see them count." :
          `Stats so far, ${stats.holes} ${stats.holes === 1 ? "hole" : "holes"}: fairways ${stats.fairways.join("/")}, greens ${stats.greens.join("/")}, putts ${stats.putts}${stats.firstPutt === null ? "" : `, average first putt ${stats.firstPutt} ft`}${stats.longestMade === null ? "" : `, longest made ${stats.longestMade} ft`}.`}</Text>
        <SimButton label="New round" onPress={() => void prepare(holeState)} />
        <Text style={styles.hint}>{hint}</Text>
      </>
    )}>
      {seed > 0 && <SharedRoundScreen key={`gps:${seed}`} id={ROUND_ID} />}
    </SimulatorShell>
  );
}

const styles = StyleSheet.create({
  hint: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.cream, marginTop: 4 },
  problem: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.cream, marginTop: 2 },
});
