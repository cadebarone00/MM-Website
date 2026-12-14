import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "~/components/AppHeader.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { PlayBoardView, type PlayBox } from "~/components/play/ActiveBoard.tsx";
import type { BoardSkin } from "~/lib/boardSkin.ts";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import type { BoardData, HoleResult, LiveNowRow, PageId } from "~/lib/boardPages.ts";
import type { TickerFeed, TickerFriendRound, TickerRound } from "@/lib/platform/boardTicker";
import { comingUp, dailyRows, type DailyRound } from "@/lib/platform/dailyBoard";
import type { BoardEventChoice } from "@/lib/platform/boardEvent";
import type { PlayBoxKind, PlayBoxRound } from "~/lib/playBoxLook.ts";
import { placeFromClock, sunTimes } from "~/lib/sun.ts";
import { moonPhase } from "~/lib/astro.ts";
import { sceneFor, type WeatherKind } from "~/lib/weatherScene.ts";
import { colors, lift } from "~/lib/theme.ts";

type Point = "none" | "before" | "playing" | "attest" | "final" | "loading" | "error";
type MatchSide = "up" | "down" | "square";
type MatchSize = "1v1" | "2v2";

/** Pretend friends playing right now, for the board's "Live now" page. */
const LIVE_NOW: LiveNowRow[] = [{ name: "Jake M.", score: "−1", thru: "thru 9" }, { name: "Tom R.", score: "+3", thru: "thru 12" }, { name: "Cam L.", score: "E", thru: "thru 4" }];
const TICKER = ["Cam birdied 7", "Jake −1 thru 9", "Tom made par on 12", "Cabo Trip Round 2 underway"];

type TickerChoice = "event" | "both" | "mine" | "friends" | "off";
/** A day `ago` days before today, "YYYY-MM-DD" (pretend round dates stay recent whenever the simulator is opened). */
const daysAgo = (ago: number) => { const d = new Date(Date.now() - ago * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** Pretend ticker rounds (boardTicker.ts): mine + 7 friends, one too old to show. */
function simTickerFeed(choice: TickerChoice, stats: boolean): TickerFeed | null {
  if (choice === "event" || choice === "off") return null;
  const tracked = (fwy: number, grn: number, putts: number) => stats ? { fwy: { hit: fwy, of: 13 }, grn: { hit: grn, of: 18 }, putts } : { fwy: null, grn: null, putts: null };
  const me: TickerRound = { date: daysAgo(2), course: "Balata GC", holes: 18, total: 84, par: 72, ...tracked(9, 8, 31) };
  const friend = (key: string, name: string, ago: number, course: string, total: number, holes: 9 | 18 = 18): TickerFriendRound =>
    ({ key, name, date: daysAgo(ago), course, holes, total, par: holes === 9 ? 36 : 72, ...tracked(7, 6, holes === 9 ? 16 : 33) });
  const friends = [friend("cr", "Collin Ross", 0, "Arnold Palmer", 78), friend("cl", "Cam Latto", 1, "Pinehurst No. 2", 81), friend("jm", "Jake Moore", 3, "TPC Sawgrass", 88),
    friend("tr", "Tom Reed", 5, "Bandon Dunes", 75), friend("aw", "Andy Weisser", 8, "Balata GC", 41, 9), friend("bk", "Ben Kim", 12, "Torrey Pines South", 92), friend("old", "Old Round", 20, "Too Old CC", 80)];
  return { me: choice === "friends" ? null : me, friends: choice === "mine" ? [] : friends };
}
const PARS = [4, 5, 3, 4, 4, 3, 5, 4, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
/** Strokes vs par for each hole of the pretend round. */
const VS_PAR = [0, -1, 0, 1, 0, 0, -1, 1, 0, 2, 0, -1, 0, 1, 0, -2, 0, 1];
const MATCH_HOLES: HoleResult[] = ["us", "halved", "them", "us", "us", "halved", "them", "us", "halved", "them", "us", "halved", "us", "them", "halved", "us", "them", "us"];
const TEAM_COLORS = { a: { us: "#e04848", them: "#4f8df0" }, b: { us: "#e3b341", them: "#3fbf7f" } } as const;

/** Pretend events, one per kind. */
const EVENTS: Record<PlayBoxKind, { event: string; roundLabel: string | null; place: string | null }> = {
  play: { event: "Balata GC", roundLabel: null, place: null },
  trip: { event: "Cabo Trip", roundLabel: "Round 2", place: null },
  league: { event: "Spring League", roundLabel: "Week 4", place: "4th" },
  tourney: { event: "Member-Guest", roundLabel: "Round 1", place: "T3" },
};

type Switches = { kind: PlayBoxKind; point: Exclude<Point, "none" | "loading" | "error">; matchPlay: boolean; size: MatchSize; side: MatchSide; hole: number; toPar: number };

/** The pretend round for the chosen switches (nothing saved, no server calls). */
function simRound(o: Switches): PlayBoxRound {
  const { event, roundLabel, place } = EVENTS[o.kind];
  const base = { kind: o.kind, event, roundLabel };
  const holesUp = o.side === "up" ? 2 : o.side === "down" ? -1 : 0;
  const sides = o.size === "2v2" ? { us: ["Cade", "Cam"], them: ["Jake", "Tom"] } : { us: ["Cade"], them: ["Jake"] };
  const match = (up: number) => (o.matchPlay ? { ...sides, up } : null);
  switch (o.point) {
    case "before": return { ...base, point: "before", teeTime: o.kind === "play" ? null : "9:40 AM", match: match(0) };
    case "playing": return { ...base, point: "playing", toPar: o.toPar, thru: o.hole - 1, hole: o.hole, match: match(holesUp), place: o.matchPlay ? null : place };
    case "attest": return { ...base, point: "attest", waitingOn: 2, match: match(holesUp) };
    case "final": return { ...base, point: "final", toPar: o.toPar, strokes: 72 + o.toPar, match: match(holesUp), result: o.matchPlay ? (o.side === "up" ? "Won 3&2" : o.side === "down" ? "Lost 2&1" : "Halved") : null, place: o.matchPlay ? null : place };
  }
}

/** Everything else on the board for the chosen switches. */
function simBoard(o: Switches & { liveNow: boolean; colors: "a" | "b"; ticker: TickerChoice; lastRound: boolean; upNext: ComingChoice; newPlayer: boolean; daily: number }): Omit<BoardData, "round"> {
  const played = o.point === "playing" ? o.hole - 1 : o.point === "before" ? 0 : 18;
  const start = o.point === "playing" && o.hole <= 9 ? 1 : 10;
  const nine = PARS.slice(start - 1, start + 8).map((par, i) => {
    const hole = start + i;
    return { hole, par, strokes: hole <= played ? par + VS_PAR[hole - 1] : null };
  });
  const group = o.size === "2v2" ? ["Cade", "Cam", "Jake", "Tom"] : ["Cade", "Jake"];
  return {
    nine,
    leaderboard: o.kind === "trip"
      ? { team: true, rows: [{ place: "1", name: "Team Cade", score: "6½", me: true }, { place: "2", name: "Team Jake", score: "5½", me: false }] }
      : { team: false, rows: [{ place: "1", name: "Jake M.", score: "−4", me: false }, { place: "2", name: "Cade", score: "−2", me: true }, { place: "T3", name: "Tom R.", score: "−1", me: false }] },
    liveNow: o.liveNow ? LIVE_NOW : [],
    teeOff: { countdown: o.kind === "play" ? null : "Tees off in 42 min", group },
    attest: [{ name: "Cam", done: true }, { name: "Jake", done: false }, { name: "Tom", done: false }],
    next: o.kind === "trip" || o.kind === "tourney" ? "Round 3 · Tomorrow 8:10 AM" : null,
    matchHoles: MATCH_HOLES.map((won, i) => (i < played ? won : null)),
    teamColors: TEAM_COLORS[o.colors],
    ticker: o.ticker === "off" ? [] : TICKER,
    daily: dailyRows(DAILY_ROUNDS.slice(0, o.daily)),
    idle: o.newPlayer
      ? { lastRound: null, upNext: null, stats: null }
      : {
        lastRound: o.lastRound ? { course: "Balata GC", score: "84 (+12)", when: "2 days ago" } : null,
        upNext: simComingUp(o.upNext),
        stats: { avg: "84.6", hcp: "11.2", rounds: "23" },
      },
  };
}

/**
 * Time of day choices for today (owner 2026-12-08): named moments from today's sunrise / sunset for this phone's rough place,
 * then every hour. Values are clock times (ms); "live" = the real clock.
 */
function timeChoices(): { moments: [number | "live", string][]; hours: [number, string][] } {
  const today = new Date();
  const { sunrise, sunset } = sunTimes(today, placeFromClock(today));
  const at = (base: Date | null, minutes: number, fallbackHour: number) => (base ? base.getTime() + minutes * 60000 : new Date(today.getFullYear(), today.getMonth(), today.getDate(), fallbackHour).getTime());
  const noon = sunrise && sunset ? (sunrise.getTime() + sunset.getTime()) / 2 : at(null, 0, 12);
  const moments: [number | "live", string][] = [["live", "Live"], [at(sunrise, -20, 6), "Dawn"], [at(sunrise, 120, 9), "Morning"], [noon, "Midday"],
    [at(sunset, -50, 18), "Golden hour"], [at(sunset, 0, 19), "Sunset"], [at(sunset, 30, 20), "Dusk"], [at(sunset, 180, 22), "Night"]];
  const hours = Array.from({ length: 20 }, (_, i) => i + 4).map((h): [number, string] => [new Date(today.getFullYear(), today.getMonth(), today.getDate(), h).getTime(), h === 12 ? "12p" : h > 12 ? `${h - 12}p` : `${h}a`]);
  return { moments, hours };
}

type DayChoice = "today" | "full" | "new" | "summer" | "winter";

/** Midnight of the chosen day: today, the next full / new moon (searched day by day), or this year's longest / shortest day. */
function dayStart(day: DayChoice): number {
  const now = new Date();
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (day === "summer") return new Date(now.getFullYear(), 5, 21).getTime();
  if (day === "winter") return new Date(now.getFullYear(), 11, 21).getTime();
  if (day === "today") return midnight(now);
  // The next 30 nights: the one whose midnight moon is most (full) or least (new) lit.
  let best = midnight(now);
  let bestScore = -1;
  for (let i = 0; i < 30; i++) {
    const at = midnight(now) + i * 86400000;
    const lit = moonPhase(new Date(at + 86400000)).fraction;
    const score = day === "full" ? lit : 1 - lit;
    if (score > bestScore) { bestScore = score; best = at; }
  }
  return best;
}

/** Pretend rounds posted today (owner 2026-12-13 Daily Leaderboard), incl. a 9-hole round, a tie and me. */
const DAILY_ROUNDS: DailyRound[] = [
  { key: "a", name: "Collin Ross", me: false, total: 76, par: 72 }, { key: "me", name: "Cade Barone", me: true, total: 79, par: 72 },
  { key: "b", name: "Ty Fox", me: false, total: 40, par: 36 }, { key: "c", name: "Sam Lee", me: false, total: 88, par: 71 },
  { key: "d", name: "Jake Miller", me: false, total: 74, par: 72 }, { key: "e", name: "Tom Reyes", me: false, total: 83, par: 72 },
  { key: "f", name: "Cam Latto", me: false, total: 46, par: 36 }, { key: "g", name: "Ben Hartley", me: false, total: 95, par: 72 },
];
/** Coming Up switch: off, or an event a number of days out, run through the real window rule (League 2 / Tourney 4 / Trip 7). */
type ComingChoice = "off" | "league-2" | "league-3" | "tourney-4" | "tourney-5" | "trip-1" | "trip-7" | "trip-8";
function simComingUp(choice: ComingChoice) {
  if (choice === "off") return null;
  const [kind, days] = choice.split("-") as [BoardEventChoice["kind"], string];
  const today = new Date();
  const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const start = day(new Date(today.getFullYear(), today.getMonth(), today.getDate() + Number(days)));
  const name = kind === "trip" ? "The Maroon Masters 2027" : kind === "league" ? "Tuesday Night League" : "Member-Guest";
  return comingUp({ kind, id: "sim", name, start, end: start, ended: false, phase: "upcoming" }, day(today));
}

const PAGES: [PageId | "auto", string][] = [["auto", "Auto"], ["round", "My round"], ["match", "Match"], ["leaderboard", "Leaderboard"], ["live", "Live now"], ["teeoff", "Tee off"], ["attest", "Attest"], ["final", "Final"], ["last", "Last round"], ["daily", "Daily leaderboard"], ["upnext", "Coming up"], ["stats", "Stats"], ["christmas", "Christmas"], ["welcome", "Welcome"]];

/**
 * Dev only (Building blocks → Simulators → Play tab: during a round; project_specs.md "Play box during a round + Play tab
 * round simulator", owner 2026-12-08): the REAL Play tab top with pretend data for every kind, point and board page.
 * Page = Auto rotates like the real board; picking a page holds it (only if it applies to the chosen point).
 */
export default function PlayTabSimulator() {
  const [kind, setKind] = useState<PlayBoxKind>("trip");
  const [point, setPoint] = useState<Point>("playing");
  const [page, setPage] = useState<PageId | "auto">("auto");
  const [matchPlay, setMatchPlay] = useState(true);
  const [size, setSize] = useState<MatchSize>("2v2");
  const [side, setSide] = useState<MatchSide>("up");
  const [teamColors, setTeamColors] = useState<"a" | "b">("a");
  const [hole, setHole] = useState(8);
  const [toPar, setToPar] = useState(-2);
  const [liveNow, setLiveNow] = useState(true);
  const [ticker, setTicker] = useState<TickerChoice>("both");
  const [tickerStats, setTickerStats] = useState(true);
  const [lastRound, setLastRound] = useState(true);
  const [upNext, setUpNext] = useState<ComingChoice>("trip-7");
  const [daily, setDaily] = useState(8);
  const [newPlayer, setNewPlayer] = useState(false);
  const [skin, setSkin] = useState<BoardSkin>("christmas-1");
  const [santaKick, setSantaKick] = useState(0);
  // The sky's clock (earth-sky simulator): null = the real time. Picking a time / day sets it; Time speed runs it fast.
  const [simNow, setSimNow] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | "live">("live");
  const [day, setDay] = useState<DayChoice>("today");
  const [speed, setSpeed] = useState(1);
  const [skyTop, setSkyTop] = useState<string>(lift.shineTop);
  const [weather, setWeather] = useState<WeatherKind>("few");
  const [windMph, setWindMph] = useState(6);
  const [windFrom, setWindFrom] = useState("W");
  const [times] = useState(timeChoices);
  const top = Math.max(0, useSafeAreaInsets().top - 10);
  const todayStart = dayStart("today");
  // A picked clock time (made for today) moved onto the chosen day.
  const onDay = (ms: number, d: DayChoice) => dayStart(d) + (ms - todayStart);
  const pickTime = (value: number | "live") => {
    setPicked(value);
    if (value === "live") { setSimNow(null); setDay("today"); setSpeed(1); } else setSimNow(onDay(value, day));
  };
  const pickDay = (d: DayChoice) => {
    setDay(d);
    const current = simNow ?? Date.now();
    const sinceMidnight = current - new Date(new Date(current).getFullYear(), new Date(current).getMonth(), new Date(current).getDate()).getTime();
    setSimNow(dayStart(d) + sinceMidnight);
  };
  // Time speed: the clock runs `speed` × real time (updated 10 times a second).
  useEffect(() => {
    if (speed === 1) return;
    const timer = setInterval(() => setSimNow(v => (v ?? Date.now()) + speed * 100), 100);
    return () => clearInterval(timer);
  }, [speed]);
  const inRound = point !== "none" && point !== "loading" && point !== "error";
  const switches: Switches = { kind, point: inRound ? point : "playing", matchPlay, size, side, hole, toPar };
  const box: PlayBox = point === "none" || point === "loading" ? { status: point }
    : point === "error" ? { status: "error", onRetry: () => setPoint("loading") }
    : { status: "round", round: simRound(switches) };
  const tickerFeed = useMemo(() => simTickerFeed(ticker, tickerStats), [ticker, tickerStats]);
  const board = simBoard({ ...switches, liveNow, colors: teamColors, ticker, lastRound, upNext, newPlayer, daily });
  const holes = Array.from({ length: 18 }, (_, i) => [i + 1, String(i + 1)] as [number, string]);
  const onOff: [boolean, string][] = [[true, "On"], [false, "Off"]];
  return (
    <SimulatorShell ownsSafeArea title="Play tab: during a round" background={lift.shineTop} controls={(
      <>
        <SimRow label="Time of day" items={times.moments} value={picked} onChange={pickTime} />
        <SimRow label="Hour" items={times.hours} value={picked === "live" ? -1 : picked} onChange={pickTime} />
        <SimRow label="Time speed" items={[[1, "Real"], [60, "1 min/sec"], [600, "10 min/sec"], [3600, "1 hr/sec"]]} value={speed} onChange={setSpeed} />
        <SimRow label="Date" items={[["today", "Today"], ["full", "Full moon"], ["new", "New moon"], ["summer", "Summer"], ["winter", "Winter"]]} value={day} onChange={pickDay} />
        <SimRow label="Weather" items={[["clear", "Clear"], ["few", "Few clouds"], ["partly", "Partly cloudy"], ["mostly", "Mostly cloudy"], ["overcast", "Overcast"], ["rain", "Rain"], ["heavyRain", "Heavy rain"], ["thunder", "Thunderstorm"], ["snow", "Snow"], ["fog", "Fog"]]} value={weather} onChange={setWeather} />
        <SimRow label="Wind" items={[[0, "Calm"], [6, "Light 6"], [15, "Breezy 15"], [25, "Windy 25"], [38, "Gusty 38"]]} value={windMph} onChange={setWindMph} />
        {/* Labeled by where the clouds go. Weather reports name where wind comes FROM, so "Away" = a south wind, etc. */}
        <SimRow label="Clouds move" items={[["S", "Away ↑"], ["N", "Toward ↓"], ["W", "Right →"], ["E", "Left ←"], ["SW", "Away + right"], ["NE", "Toward + left"]]} value={windFrom} onChange={setWindFrom} />
        <SimRow label="Skin" items={[["general", "General"], ["christmas-1", "Christmas"]]} value={skin} onChange={setSkin} />
        <SimRow label="Santa" items={[[santaKick + 1, "Send Santa now"]]} value={-1} onChange={() => { setSkin("christmas-1"); setSantaKick((n) => n + 1); }} />
        <SimRow label="Point" items={[["none", "No round"], ["before", "Before tee off"], ["playing", "Mid-round"], ["attest", "Waiting to attest"], ["final", "Finished today"], ["loading", "Loading"], ["error", "Error"]]} value={point} onChange={setPoint} />
        <SimRow label="Kind" items={[["play", "Play"], ["trip", "Trip"], ["league", "League"], ["tourney", "Tourney"]]} value={kind} onChange={setKind} />
        <SimRow label="Page" items={PAGES} value={page} onChange={setPage} />
        <SimRow label="Match play" items={onOff} value={matchPlay} onChange={setMatchPlay} />
        <SimRow label="Match size" items={[["1v1", "1 v 1"], ["2v2", "2 v 2"]]} value={size} onChange={setSize} />
        <SimRow label="Match" items={[["up", "Up"], ["down", "Down"], ["square", "All square"]]} value={side} onChange={setSide} />
        <SimRow label="Team colors" items={[["a", "Red / Blue"], ["b", "Gold / Green"]]} value={teamColors} onChange={setTeamColors} />
        <SimRow label="Hole" items={holes} value={hole} onChange={setHole} />
        <SimRow label="Score" items={[[-4, "−4"], [-2, "−2"], [0, "E"], [3, "+3"], [8, "+8"]]} value={toPar} onChange={setToPar} />
        <SimRow label="Live now" items={onOff} value={liveNow} onChange={setLiveNow} />
        {/* Event = a Trip / Tourney / League round's ticker; the others = my previous round + friends (shows when Kind is Play or No round). */}
        <SimRow label="Ticker" items={[["event", "Event"], ["both", "Mine + friends"], ["mine", "Only mine"], ["friends", "Only friends"], ["off", "Nothing"]]} value={ticker} onChange={setTicker} />
        <SimRow label="Ticker: stats tracked" items={onOff} value={tickerStats} onChange={setTickerStats} />
        <SimRow label="No round: last round" items={onOff} value={lastRound} onChange={setLastRound} />
        <SimRow label="No round: daily leaderboard" items={[[0, "Nobody today"], [3, "3 rounds"], [8, "8 rounds (scrolls)"]]} value={daily} onChange={setDaily} />
        <SimRow label="No round: coming up" items={[["off", "Off"], ["league-2", "League 2 days"], ["league-3", "League 3 days (hidden)"], ["tourney-4", "Tourney 4 days"], ["tourney-5", "Tourney 5 days (hidden)"], ["trip-1", "Trip tomorrow"], ["trip-7", "Trip 7 days"], ["trip-8", "Trip 8 days (hidden)"]]} value={upNext} onChange={setUpNext} />
        <SimRow label="Brand-new player" items={onOff} value={newPlayer} onChange={setNewPlayer} />
      </>
    )}>
      <View style={styles.page}>
        {/* Same as the real Play tab: sky behind the see-through scroll area, so pulling down shows sky. */}
        <View pointerEvents="none" style={[styles.skyBackdrop, { backgroundColor: skyTop }]} />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Buttons do nothing here: it's a look-only simulator. */}
          <PlayBoardView key={`${ticker}-${tickerStats}`} topInset={top} header={<AppHeader onBox />} stats={newPlayer ? { average: null, handicap: null, rounds: 0 } : { average: 84.6, handicap: 11.2, rounds: 23 }}
            box={box} onPlay={() => {}} onImport={() => {}} board={board} pin={page === "auto" ? null : page} now={simNow === null ? null : new Date(simNow)} scene={sceneFor(weather, windMph, windFrom)} onSkyTop={setSkyTop} tickerFeed={tickerFeed} skin={skin} santaKick={santaKick} />
        </ScrollView>
      </View>
    </SimulatorShell>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  scroll: { backgroundColor: "transparent" },
  skyBackdrop: { position: "absolute", top: 0, left: 0, right: 0, height: "50%" },
  content: { paddingBottom: 32, backgroundColor: colors.darkBackground },
});
