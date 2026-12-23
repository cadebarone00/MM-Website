import { useEffect, useMemo, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "~/components/AppHeader.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { PlayBoardView, type PlayBox } from "~/components/play/ActiveBoard.tsx";
import type { BoardSkin } from "~/lib/boardSkin.ts";
import { balataBoardSponsors } from "~/components/play/BalataBoardBanner.tsx";
import { BOARD_VIDEO_AVAILABLE, useBoardVideo, type MemberBoardVideo } from "~/components/play/BoardVideo.tsx";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { apiGet } from "~/lib/api.ts";
import type { BoardData, PageId } from "~/lib/boardPages.ts";
import { useScreenFocused } from "~/lib/motion.ts";
import { colors, fonts, lift } from "~/lib/theme.ts";

/** 20 seconds cut from "MM 2024 Hype" so the look can be tried without the server. */
const SAMPLE = require("../../../assets/video/board-sim-sample.mp4");

type Point = "none" | "playing" | "final";
type VideoChoice = "off" | "sample" | "server";
type Sponsors = "balata" | "off" | "text" | "color";
type Ticker = "off" | "scores" | "sponsor" | "long";

const TICKERS: Record<Ticker, string[]> = {
  off: [],
  scores: ["Cam birdied 7", "Jake −1 thru 9", "Tom made par on 12", "Maroon Masters · Round 2 underway"],
  sponsor: ["The Maroon Masters 2027 presented by Balata", "Pinehurst · April 22–26"],
  long: ["Team Cade leads 6½ – 5½", "Cam birdied 7", "Jake −1 thru 9", "Tom made par on 12", "Longest drive: Cade 312 yds on 14", "Closest to the pin: Jake 4 ft on 6", "Round 3 tomorrow 8:10 AM"],
};

const PAGES: [PageId | "auto", string][] = [["auto", "Auto"], ["leaderboard", "Leaderboard"], ["round", "My round"], ["live", "Live now"], ["final", "Final"], ["stats", "Stats"], ["christmas", "Christmas"]];

/** Pretend board: a Maroon Masters trip round (or no round). */
function simBoard(ticker: Ticker): Omit<BoardData, "round"> {
  return {
    nine: [4, 5, 3, 4, 4, 3, 5, 4, 4].map((par, i) => ({ hole: i + 1, par, strokes: i < 7 ? par + [0, -1, 0, 1, 0, 0, -1][i] : null })),
    leaderboard: { team: true, rows: [{ place: "1", name: "Team Cade", score: "6½", me: true }, { place: "2", name: "Team Jake", score: "5½", me: false }] },
    liveNow: [{ name: "Jake M.", score: "−1", thru: "thru 9" }, { name: "Tom R.", score: "+3", thru: "thru 12" }],
    next: "Round 3 · Tomorrow 8:10 AM",
    ticker: TICKERS[ticker],
    idle: { lastRound: { course: "Pinehurst No. 2", score: "84 (+12)", when: "2 days ago" }, upNext: { name: "The Maroon Masters 2027", when: "Starts Apr 22" }, stats: { avg: "84.6", hcp: "11.2", rounds: "23" } },
  };
}

function simBox(point: Point): PlayBox {
  if (point === "none") return { status: "none" };
  const base = { kind: "trip" as const, event: "The Maroon Masters", roundLabel: "Round 2", match: null, place: null };
  return point === "playing"
    ? { status: "round", round: { ...base, point: "playing", toPar: -1, thru: 7, hole: 8 } }
    : { status: "round", round: { ...base, point: "final", toPar: 2, strokes: 74, result: null } };
}

/** A word written up the narrow side panel. */
function Vertical({ text, color, bg, side }: { text: string; color: string; bg?: string; side: "left" | "right" }) {
  return (
    <View style={[styles.panel, bg ? { backgroundColor: bg } : null]}>
      <Text numberOfLines={1} style={[styles.vertical, { color, transform: [{ rotate: side === "left" ? "-90deg" : "90deg" }] }]}>{text}</Text>
    </View>
  );
}

function simSponsors(choice: Sponsors): { left?: ReactNode; right?: ReactNode } | undefined {
  if (choice === "balata") return balataBoardSponsors();
  if (choice === "text") return { left: <Vertical side="left" text="BALATA" color={colors.cream} />, right: <Vertical side="right" text="MAROON" color={colors.goldBright} /> };
  if (choice === "color") return { left: <Vertical side="left" text="MM 2027" color={colors.goldBright} bg={colors.page} />, right: <Vertical side="right" text="PINEHURST" color={colors.page} bg={colors.goldBright} /> };
  return undefined;
}

/**
 * Dev only (Building blocks → Simulators → Play Tab Leaderboard Sim; project_specs.md "Maroon Masters board video",
 * owner 2026-12-08): the REAL Play tab top, for trying what goes on the course video board: videos (with the real
 * Play / Pause / Stop / sound buttons), sponsor panels and the ticker. Separate from the Play tab simulator.
 */
export default function LeaderboardSim() {
  const [point, setPoint] = useState<Point>("playing");
  const [page, setPage] = useState<PageId | "auto">("auto");
  const [videoChoice, setVideoChoice] = useState<VideoChoice>("sample");
  const [firstPlay, setFirstPlay] = useState(true);
  const [lock, setLock] = useState(10);
  const [sponsors, setSponsors] = useState<Sponsors>("balata");
  const [ticker, setTicker] = useState<Ticker>("sponsor");
  const [run, setRun] = useState(0);
  const [skin, setSkin] = useState<BoardSkin>("christmas-1");
  const [santaKick, setSantaKick] = useState(0);
  const [skyTop, setSkyTop] = useState<string>(lift.shineTop);
  const top = Math.max(0, useSafeAreaInsets().top - 10);
  // Any video switch starts the video over (so the first play + lock can be tried again).
  const restart = <T,>(set: (v: T) => void) => (value: T) => { set(value); setRun((n) => n + 1); };
  return (
    <SimulatorShell ownsSafeArea title="Play Tab Leaderboard Sim" background={lift.shineTop} controls={(
      <>
        <SimRow label="Video" items={[["off", "Off"], ["sample", "Sample (20 s)"], ["server", "Real (server)"]]} value={videoChoice} onChange={restart(setVideoChoice)} />
        <SimRow label="First play" items={[[true, "Auto-play (first time)"], [false, "Already seen"]]} value={firstPlay} onChange={restart(setFirstPlay)} />
        <SimRow label="Lock on first play" items={[[120, "2 min (real)"], [10, "10 s (demo)"], [0, "None"]]} value={lock} onChange={restart(setLock)} />
        <SimRow label="Replay" items={[[run, "Start over"]]} value={-1} onChange={() => setRun((n) => n + 1)} />
        <SimRow label="Sponsors" items={[["balata", "Balata"], ["off", "Blank"], ["text", "Words"], ["color", "Color panels"]]} value={sponsors} onChange={setSponsors} />
        <SimRow label="Ticker" items={[["off", "Off"], ["scores", "Scores"], ["sponsor", "Sponsor"], ["long", "Long"]]} value={ticker} onChange={setTicker} />
        <SimRow label="Skin" items={[["general", "General"], ["christmas-1", "Christmas"]]} value={skin} onChange={setSkin} />
        <SimRow label="Santa" items={[[santaKick + 1, "Send Santa now"]]} value={-1} onChange={() => { setSkin("christmas-1"); setSantaKick((n) => n + 1); }} />
        <SimRow label="Point" items={[["none", "No round"], ["playing", "Mid-round"], ["final", "Finished today"]]} value={point} onChange={setPoint} />
        <SimRow label="Page" items={PAGES} value={page} onChange={setPage} />
      </>
    )}>
      <View style={styles.page}>
        <View pointerEvents="none" style={[styles.skyBackdrop, { backgroundColor: skyTop }]} />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <SimBoard key={run} topInset={top} point={point} page={page} videoChoice={videoChoice} firstPlay={firstPlay} lock={lock} sponsors={sponsors} ticker={ticker} onSkyTop={setSkyTop} skin={skin} santaKick={santaKick} />
          {!BOARD_VIDEO_AVAILABLE && <Text style={styles.note}>This app build has no video player yet: install the new TestFlight build to see videos.</Text>}
        </ScrollView>
      </View>
    </SimulatorShell>
  );
}

/** The board + its video; remounted by "Start over" so the player begins fresh. */
function SimBoard({ topInset, point, page, videoChoice, firstPlay, lock, sponsors, ticker, onSkyTop, skin, santaKick }: {
  topInset: number; point: Point; page: PageId | "auto"; videoChoice: VideoChoice; firstPlay: boolean; lock: number; sponsors: Sponsors; ticker: Ticker; onSkyTop: (color: string) => void;
  skin: BoardSkin; santaKick: number;
}) {
  const focused = useScreenFocused();
  const [server, setServer] = useState<MemberBoardVideo | "loading" | "none">("loading");
  useEffect(() => {
    if (videoChoice !== "server") return;
    let live = true;
    void apiGet<{ video?: MemberBoardVideo }>("/api/app/board-video").then((r) => { if (live) setServer(r.ok && r.data.video ? r.data.video : "none"); });
    return () => { live = false; };
  }, [videoChoice]);
  const serverUrl = typeof server === "object" && server ? server.url : null;
  const source = useMemo(() => (videoChoice === "sample" ? SAMPLE : videoChoice === "server" && serverUrl ? { uri: serverUrl } : null), [videoChoice, serverUrl]);
  const video = useBoardVideo({ source, autoPlay: firstPlay, lockSeconds: lock, active: focused });
  return (
    <>
      <PlayBoardView topInset={topInset} header={<AppHeader onBox />} stats={{ average: 84.6, handicap: 11.2, rounds: 23 }} box={simBox(point)} onPlay={() => {}} onImport={() => {}}
        board={simBoard(ticker)} pin={page === "auto" ? null : page} video={video} sponsors={simSponsors(sponsors)} onSkyTop={onSkyTop} skin={skin} santaKick={santaKick} />
      {videoChoice === "server" && server !== "loading" && !serverUrl && (
        <Text style={styles.note}>No video from the server for this account. You need: website deployed, board_videos.sql run, the video uploaded, and this account in The Maroon Masters 2027.</Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  scroll: { backgroundColor: "transparent" },
  skyBackdrop: { position: "absolute", top: 0, left: 0, right: 0, height: "50%" },
  content: { paddingBottom: 32, backgroundColor: colors.darkBackground },
  note: { marginHorizontal: 16, marginTop: 8, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, opacity: 0.8 },
  panel: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Turned to read bottom → top up the panel; wider than the panel so the word never squeezes.
  vertical: { width: 150, textAlign: "center", transform: [{ rotate: "-90deg" }], fontFamily: fonts.bold, fontSize: 13, letterSpacing: 3 },
});
