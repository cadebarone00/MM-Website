import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StyleSheet, Text } from "react-native";
import type { PersonalRoundSetup } from "@/lib/platform/personalRound";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { setSimLocationAnswer } from "~/components/gps/HoleMap.tsx";
import { SharedRoundScreen } from "~/app/rounds/[id].tsx";
import { useAuth } from "~/lib/auth.tsx";
import { saveDrafts, saveRoundShots, withDraft } from "~/lib/gpsScoringStore.ts";
import {
  sampleGpsCourse, sampleGpsDraft, sampleGpsMarkers, setMockGpsCourseReady, setMockGpsSignal, startMockGps, startMockScoring, startMockSharedRound,
  stopMockScoring, type SampleGpsDraft,
} from "~/lib/mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE } from "~/lib/scoringSamples.ts";
import { forgetGpsNotReady } from "~/lib/useGpsRound.ts";
import { saveMyStats } from "~/lib/useRoundScoring.ts";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * Dev only (Building blocks → Simulators → GPS Scoring simulator, GPS scoring plan 3 Task 9): the REAL Play round
 * screen and GPS hole screen on a pretend GPS-ready course (18 copies of the shot-engine fixture hole). The course
 * shapes, tees, pins and shots are answered by the pretend server (lib/mockScoringServer.ts); every SIM state is set by
 * preparing that data (and the phone's own drafts), then reopening the round. The round has its own id and keys, so
 * the phone's real round and GPS data are never touched; they are cleared when the simulator closes.
 */
const ROUND_ID = "sim-gps-round";
const COURSE_REF = "simulator-gps-course";
const COURSE = { ...SAMPLE_SCORING_COURSE, ref: COURSE_REF };
const GPS_COURSE = sampleGpsCourse(COURSE_REF, COURSE.par);

type HoleState = "none" | "markers" | SampleGpsDraft;
const HOLE_STATES: [HoleState, string][] = [
  ["none", "No tee or pin yet"], ["markers", "Tee and pin saved"], ["on_green", "On the green"],
  ["penalty", "Penalty prompt"], ["rundown", "Rundown"], ["picked_up", "Picked up"],
];
const HINTS: Record<HoleState, string> = {
  none: "Tap GPS Scoring on hole 1, set the tee, then the pin.",
  markers: "Tap GPS Scoring on any hole: the tee and pin are already saved.",
  on_green: "Tap GPS Scoring on hole 1: two shots in, now putting.",
  penalty: "Tap GPS Scoring on hole 1, then drag your next shot onto the blue water to see Penalty Area, or tap Penalty to see Penalty.",
  rundown: "Tap GPS Scoring on hole 1: the rundown of a holed 4.",
  picked_up: "Tap GPS Scoring on hole 1: picked up, type a score in the rundown.",
};

/** A pretend round with only me in it (the host keeps score), on the GPS-ready sample course, stats on. */
function pretendRound(me: string): SharedRound {
  const tee = COURSE.tees[0];
  const setup: PersonalRoundSetup = { course: COURSE, tee: { name: tee.name, rating: tee.rating, slope: tee.slope }, holes: "18", stats: true, countForHandicap: true, datePlayed: new Date().toLocaleDateString("en-CA") };
  return {
    id: ROUND_ID, host: me, status: "live", setup, startedAt: new Date().toISOString(),
    players: [{ profileId: me, name: "You", position: 0, status: "joined" }], holes: [], guestHoles: [], picks: [], attestHoles: [],
  };
}

/** Everything this simulator keeps on the phone, forgotten. */
async function clearPhone(me: string): Promise<void> {
  await saveRoundShots(ROUND_ID, null); // the shots, unsent saves and drafts
  await saveMyStats(ROUND_ID, null);
  await AsyncStorage.multiRemove([`balata-gps-course:${COURSE_REF}`, `balata-start-round:${ROUND_ID}:${me}`]).catch(() => {});
}

export default function GpsScoringSimulator() {
  const me = useAuth().session?.user.id ?? "me";
  const [holeState, setHoleState] = useState<HoleState>("none");
  const [signal, setSignal] = useState(true);
  const [courseReady, setCourseReady] = useState(true);
  const [locationDenied, setLocationDenied] = useState(false);
  // Bumped to reopen the round screen (its GPS loads again from the pretend server and the phone).
  const [seed, setSeed] = useState(0);
  const reopen = () => setSeed((n) => (n > 0 ? n + 1 : n)); // while preparing, the prepare opens it
  // The Signal and Course picks, read by `prepare` (a new hole state keeps them).
  const modes = useRef({ signal, courseReady });
  modes.current = { signal, courseReady };
  // Only the newest prepare shows its round (picks tapped quickly one after another).
  const preparing = useRef(0);

  /** A fresh round in `state`: the pretend server's round, course, markers and shots, and the phone's draft for hole 1. */
  const prepare = useCallback(async (state: HoleState) => {
    const mine = ++preparing.current;
    setSeed(0); // nothing shows while the data is being prepared
    startMockScoring({ saveFails: false });
    startMockSharedRound(pretendRound(me), me, null);
    startMockGps(ROUND_ID, GPS_COURSE, me, state === "none" ? [] : sampleGpsMarkers(GPS_COURSE, me));
    setMockGpsSignal(modes.current.signal);
    setMockGpsCourseReady(modes.current.courseReady);
    await clearPhone(me);
    if (preparing.current !== mine) return;
    if (state !== "none" && state !== "markers") await saveDrafts(ROUND_ID, withDraft({}, sampleGpsDraft(1, state)));
    // Straight to the round (the Start Round page is the Play simulator's).
    await AsyncStorage.setItem(`balata-start-round:${ROUND_ID}:${me}`, "1").catch(() => {});
    if (preparing.current === mine) setSeed(1);
  }, [me]);

  useEffect(() => { void prepare("none"); }, [prepare]);
  useEffect(() => () => {
    stopMockScoring();
    forgetGpsNotReady(COURSE_REF);
    setSimLocationAnswer(null);
    void clearPhone(me);
  }, [me]);

  const pickHole = (state: HoleState) => { setHoleState(state); void prepare(state); };
  const pickSignal = (on: boolean) => {
    setSignal(on);
    setMockGpsSignal(on);
    // Signal back: reopening the round sends the unsent holes, as the app coming back to the front does.
    if (on) reopen();
  };
  const pickCourse = (ready: boolean) => {
    setCourseReady(ready);
    setMockGpsCourseReady(ready);
    forgetGpsNotReady(COURSE_REF);
    reopen();
  };
  const pickLocation = (denied: boolean) => {
    setLocationDenied(denied);
    setSimLocationAnswer(denied ? false : null);
    reopen();
  };
  const hint = !courseReady ? "Course not ready: the GPS Scoring button is hidden, score on the card."
    : !signal ? "No signal: Submit Hole still moves on and the header shows how many are unsent. Pick Signal to send them."
    : locationDenied ? `${HINTS[holeState]} No blue dot for you on the map.`
    : HINTS[holeState];

  return (
    <SimulatorShell ownsSafeArea background={colors.darkBackground} title="GPS Scoring simulator" controls={(
      <>
        <SimRow label="Hole" items={HOLE_STATES} value={holeState} onChange={pickHole} />
        <SimRow label="Signal" items={[[true, "Signal"], [false, "No signal"]]} value={signal} onChange={pickSignal} />
        <SimRow label="Course" items={[[true, "GPS-ready"], [false, "Course not ready"]]} value={courseReady} onChange={pickCourse} />
        <SimRow label="Location" items={[[false, "Allowed"], [true, "Location denied"]]} value={locationDenied} onChange={pickLocation} />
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
});
