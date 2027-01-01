"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GolfDayBoard } from "@/components/platform/GolfDayBoard";
import { MatchDetail, PublicTripProfileSheet } from "@/components/platform/GolfTripMatch";
import { GolfTripStats, type TripStatsView } from "@/components/platform/GolfTripStats";
import { halves } from "@/lib/platform/bigBoard";
import { competitionMatchOffset } from "@/lib/platform/competitionMatchNumber";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { resolveGolfFormat } from "@/lib/platform/formats";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { parColor, parLabel, playerPoints, teeTimeLabel, thruStartMark } from "@/lib/platform/golfTab";
import { plannedRounds } from "@/lib/platform/golfTripDraft";
import { matchScoring, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { standingsFormat as describeStandingsFormat } from "@/lib/platform/historicalTripStandings";
import { tvFromWatch } from "@/lib/platform/liveTvFromWatch";
import { matchBoxSummary, matchBoxView, type MatchBoxView } from "@/lib/platform/matchBoxView";
import { withHoleStandings } from "@/lib/platform/matchCenter";
import { selectionTeamsFrom } from "@/lib/platform/matchSelectionSetup";
import { matchSideStats, type MatchSideStats } from "@/lib/platform/matchSideStats";
import { roundTeamNames } from "@/lib/platform/matchTeamNames";
import type { PairRow } from "@/lib/platform/pairsStandings";
import { shownUsername } from "@/lib/platform/playerUsername";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { roundStatsOn } from "@/lib/platform/roundStatsSetting";
import { tapInStats } from "@/lib/platform/tapInStats";
import { playerBoardStats, teamPuttsPerGreen } from "@/lib/platform/teamCardStats";
import { teamPaint, type TeamPaint } from "@/lib/platform/teamPaint";
import { dayTeamPoints, teamPoints, toWinOf } from "@/lib/platform/teamPoints";
import { toParLabel } from "@/lib/platform/teamWin";
import { tripGolfView } from "@/lib/platform/tripHome";
import { engineTeamStrokes, teamStrokesLabel, type TeamStrokesShown } from "@/lib/platform/tripResults/preview";
import { sitOutCounts, sitOutLine } from "@/lib/platform/tripResults/sitOuts";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundFormatLine } from "@/lib/platform/tripTeeSheet";
import type { SpectatorTrip } from "@/lib/platform/watchView";
import type { WatchCountingRound, WatchTeamBoards } from "@/lib/platform/watchTeamBoards";
import home from "@/components/platform/GolfTripHome.module.css";
import styles from "./LiveBoard.module.css";

/**
 * Balata Live's Board on the website: the trip page's look (date tray, glowing gold words, gold outlined boxes) with
 * what the app's Golf tab → Board shows (project_specs.md "Balata Live website: the Board"). Only watchers see it.
 * Every number comes from the event's scores through the shared lib/platform rules; one we don't have is a dash or left out.
 */
export function LiveBoard({ trip }: { trip: SpectatorTrip }) {
  const values = trip.setup.values as Record<string, unknown>;
  const golf = useMemo(() => tripGolfView(trip.savedTrip, values, trip.scoring, ""), [trip, values]);
  const source = trip.match ?? golf.match;
  const { structure } = golf;
  const tripStats = useMemo(() => tapInStats(trip), [trip]);
  const live = useMemo(() => { try { return tvFromWatch({ kind: "trip", trip }, new Date().toLocaleDateString("en-CA")).phase === "live"; } catch { return false; } }, [trip]);
  const paint = useMemo(() => teamPaint(values), [values]);

  const [section, setSection] = useState<"board" | "stats">("board");
  const [side, setSide] = useState<"team" | "indi">("team");
  const both = structure.individual && structure.team;
  const noComp = !structure.individual && !structure.team;
  const showTeam = structure.team && (!both || side === "team");

  const rounds = useMemo(() => plannedRounds(trip.draft), [trip.draft]);
  const [chosen, setChosen] = useState<number | null>(null);
  const selected = rounds.find((r) => r.number === chosen) ?? rounds.find((r) => r.number === source.round);
  // An earlier or later round shows its own saved standings and matches.
  const match = useMemo((): GolfMatchPreview => {
    if (!selected || selected.number === source.round) return source;
    const snapshot = source.roundStandings?.find((row) => row.round === selected.number);
    return { ...source, round: selected.number, roundDate: selected.date, course: trip.draft[`round${selected.number}Course`] || "Course TBD",
      format: trip.draft[`round${selected.number}Format`] || snapshot?.format || "Format not set", formatDef: undefined,
      matches: source.matches.filter((p) => p.round === selected.number), leaderboard: snapshot?.leaderboard ?? [], par: snapshot?.par ?? source.par };
  }, [source, selected, trip.draft]);
  const slotKeys = useMemo(() => new Map(tripSchedule(values, trip.setup.basis).slots.map((slot) => [slot.number, slot.key])), [values, trip.setup.basis]);
  const slotKey = slotKeys.get(match.round);
  const format = (slotKey && roundFormatLine(values, slotKey)) || trip.draft[`round${match.round}Format`] || match.format || "Format not set";
  const course = courseDisplayName(trip.draft[`round${match.round}Course`] || match.course) || "Course TBD";
  // The tray names each of the day's rounds with its full format, the same words as under the round picker.
  const daySchedule = useMemo(() => {
    const formats = rounds.flatMap((r) => { const key = slotKeys.get(r.number), line = key && roundFormatLine(values, key); return line ? [[`round${r.number}Format`, line] as const] : []; });
    return { ...trip.draft, ...Object.fromEntries(formats) };
  }, [rounds, slotKeys, trip.draft, values]);
  const today = rounds.find((r) => r.number === source.round)?.dayNumber;
  const todayRounds = today === undefined ? undefined : rounds.filter((r) => r.dayNumber === today).map((r) => r.number);

  const isPairs = (values.localCompetitionType as { team?: string | null } | undefined)?.team === "Pairs";
  const counting = trip.boards?.counting ?? [];
  const countingHere = counting.find((r) => r.round === match.round);
  // The engine's team score already holds the Counting Scores points; without it they're added here.
  const extra: [number, number] | undefined = source.teamResult ? undefined : [counting.reduce((a, r) => a + r.result.points[0], 0), counting.reduce((a, r) => a + r.result.points[1], 0)];
  const by = source.teamResult?.by;
  const strokes = !isPairs && by && by !== "points" ? engineTeamStrokes(source, { by, count: source.teamResult?.counted ?? 0 }) : null;
  const rosters = useMemo(() => {
    const members = trip.savedTrip.members, teams = selectionTeamsFrom(values, memberPlaceIds(members).map((id) => id ?? ""));
    return teams?.rosters.map((ids) => ids.flatMap((id) => members.find((m) => m.profileId === id)?.displayName ?? [])) ?? null;
  }, [trip.savedTrip.members, values]);
  const showStats = roundStatsOn(values, match.round);

  // Shared-ball rounds (scramble…): the individual board is the last round everyone played their own ball.
  const { label: sharedLabel, sharedBall } = describeStandingsFormat(source.format);
  const standingsRound = source.roundStandings?.find((row) => row.round === source.round)?.standingsRound ?? source.round;
  const indiMatch = sharedBall && standingsRound !== source.round
    ? { ...source, round: standingsRound, format: trip.draft[`round${standingsRound}Format`] ?? source.format, formatDef: undefined } : source;

  return <main className={styles.board}>
    <div className={styles.tray}><GolfDayBoard match={{ ...source, format: daySchedule[`round${source.round}Format`] || source.format }} schedule={daySchedule} structure={structure} spectator>
      {(handle) => <>
        <div className={`${home.slidingSelector} ${home.golfSectionSelector}`} style={{ "--count": 2, "--index": section === "board" ? 0 : 1 } as CSSProperties} role="tablist" aria-label="Golf sections">
          {(["board", "stats"] as const).map((id) => <button key={id} type="button" role="tab" aria-selected={section === id} className={`${home.tab} ${section === id ? home.tabActive : ""}`} onClick={() => setSection(id)}>{id === "board" ? "Board" : "Stats"}</button>)}
        </div>
        {handle}
      </>}
    </GolfDayBoard></div>
    {section === "stats" ? <div className={styles.stats}><GolfTripStats stats={tripStats} /></div> : <>
      {both && <div className={`${home.leaderboardBoard} ${styles.sides}`}><div className={`${home.slidingSelector} ${home.underlineSelector} ${home.bubbleUnderline} ${home.fullLineSelector}`} data-second={side === "indi"} role="group" aria-label="Leaderboard type">
        {(["team", "indi"] as const).map((id) => <button key={id} type="button" aria-pressed={side === id} className={`${home.tab} ${side === id ? home.tabActive : ""}`} onClick={() => setSide(id)}>{id === "team" ? "Team" : "Indi"}</button>)}
      </div></div>}
      {showTeam ? <>
        {isPairs ? <PairsBoard boards={trip.boards} photos={photosOf(source)} />
          : <TeamBox match={match} all={source} paint={paint} rosters={rosters} extra={extra} strokes={strokes} todayRounds={todayRounds} showStats={showStats} retain={values.teamTieBreaker === "retain"} winPct={trip.teamWin} />}
        {isPairs && trip.boards?.pairs?.mode !== "score" && rounds.length > 0 && <h2 className={styles.heading}>MATCHES</h2>}
        {rounds.length > 0 && <div className={styles.rounds}>
          <RoundPicker rounds={rounds.map((r) => r.number)} value={match.round} onPick={setChosen} />
          <p className={styles.course}>{course}</p>
          <p className={styles.format}>{format}</p>
        </div>}
        {countingHere ? <CountingBox view={countingHere} teamNames={[source.sides[0].name, source.sides[1].name]} />
          : isPairs && trip.boards?.pairs?.mode === "score" ? null
          : <Matches key={match.round} full={source} match={match} pairs={isPairs} paint={isPairs ? GOLD_PAINT : paint} showStats={showStats} roundStarted={live && match.round === source.round} />}
      </> : <>
        {!noComp && sharedBall && <div className={styles.notice} role="status"><strong>Standings after Round {standingsRound}</strong><span>{sharedLabel} being played in Round {source.round}</span></div>}
        <Leaderboard match={indiMatch} byToday={noComp} tripStats={tripStats} />
      </>}
    </>}
  </main>;
}

/** Pairs aren't teams: both sides of a match box are our neutral gold. */
const GOLD_PAINT: [TeamPaint, TeamPaint] = [{ glow: "#dcc495", onDark: "#dcc495", base: "#dcc495", text: "#240001" }, { glow: "#dcc495", onDark: "#dcc495", base: "#dcc495", text: "#240001" }];
const photosOf = (match: GolfMatchPreview) => new Map(match.leaderboard.map((e) => [e.golfer.name, e.golfer.avatarUrl ?? null]));
/** "-2" → "−2" on screen (a real minus sign). */
const minus = (label: string) => label.replace(/^-(?=\d)/, "−");
/** "Thru 12" → "12"; F stays F. */
const holesThru = (thru: string) => thru.replace(/^Thru\s*/i, "");
const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

function Avatar({ name, photo, size = 30 }: { name: string; photo?: string | null; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <span className={styles.avatar} style={{ width: size, height: size, fontSize: size * 0.37 }} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {photo && photo !== failed ? <img src={photo} alt="" onError={() => setFailed(photo)} /> : initials(name)}</span>;
}

/** The rounds as plain words, the picked one glowing gold, scrolling sideways. */
function RoundPicker({ rounds, value, onPick }: { rounds: number[]; value: number; onPick: (round: number) => void }) {
  // The picked round stays in view (Round 8 would start off the edge); only the strip moves, never the page.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = strip.current, on = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box && on) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  }, [value]);
  return <div className={home.roundSelector}><div ref={strip} className={home.roundPills} role="group" aria-label="Rounds">
    {rounds.map((n) => <button key={n} type="button" aria-pressed={n === value} className={`${home.roundPill} ${n === value ? home.roundPillActive : ""}`} onClick={() => onPick(n)}>Round {n}</button>)}
  </div></div>;
}

/** A soft light in a team's color from a box's upper corner. */
const CornerGlow = ({ color, side }: { color: string; side: "left" | "right" }) => <span className={styles.glow} data-side={side} style={{ "--glow": color } as CSSProperties} aria-hidden="true" />;

const Empty = ({ children }: { children: ReactNode }) => <p className={`${styles.lifted} ${styles.empty}`}>{children}</p>;

/** POS · player · (HCP) · TOT / PTS · THRU · TDY, exactly as the app's Leaderboard fills them. */
function Leaderboard({ match, byToday, tripStats }: { match: GolfMatchPreview; byToday: boolean; tripStats: TripStatsView }) {
  const [net, setNet] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const stableford = resolveGolfFormat(match.formatDef?.key ?? match.format).scoringMethod === "stableford";
  const scoring = matchScoring(match);
  const showNet = scoring === "Net" || (scoring === "Both" && net);
  const ranked = rankLeaderboard(match.leaderboard, { net: showNet, stableford, today: byToday });
  // Before anyone has a score: places 1 to n, TOT E (0 points for Stableford), THRU and TDY blank.
  const fresh = ranked.every((r) => r.position === "—");
  const rows = fresh ? match.leaderboard.map((r, i) => ({ ...r, position: String(i + 1) })) : ranked;
  const holeCount = match.par.length || 18, parTotal = match.par.length ? match.par.reduce((a, b) => a + b, 0) : null;
  // A finished round's THRU is its score: the strokes on the card, or par plus the net score when net shows.
  const roundScore = (holes: (number | null)[], toPar: string): string | null => {
    const played = holes.filter((h): h is number => typeof h === "number");
    if (played.length < holeCount) return null;
    const gross = played.reduce((a, b) => a + b, 0);
    if (!showNet || parTotal === null) return String(gross);
    const shown = /^e$/i.test(toPar.trim()) ? 0 : Number(toPar.replace("−", "-"));
    return String(Number.isFinite(shown) ? parTotal + shown : gross);
  };
  // Handicaps stay private: the column only shows when the event sends real ones.
  const showHcp = showNet && match.leaderboard.some((r) => r.golfer.hcp);
  if (!rows.length) return <Empty>The leaderboard and round scores will show here</Empty>;
  return <section className={styles.leaderboard} aria-label="Leaderboard">
    {scoring !== "Gross" && <div className={styles.scoring}><GrossNet only={scoring === "Net"} net={net} onNet={setNet} /></div>}
    <div className={`${styles.row} ${styles.head}`} aria-hidden="true">
      <span className={styles.pos}>POS</span><span className={styles.playerHead}>PLAYER</span>{showHcp && <span className={styles.hcp}>HCP</span>}
      <span className={styles.num}>{stableford ? "PTS" : "TOT"}</span><span className={styles.num}>THRU</span><span className={styles.num}>TDY</span>
    </div>
    <ul>{rows.map((row, i) => {
      const { golfer } = row;
      const tot = fresh ? (stableford ? "0" : "E") : stableford ? (row.pointsTotal !== undefined ? `${row.pointsTotal}` : row.total) : parLabel(showNet ? row.netTotal : row.total);
      const day = parLabel(showNet ? row.netToday : row.today);
      const tdy = fresh ? "" : stableford ? (row.pointsToday !== undefined ? `${row.pointsToday}` : row.today) : day;
      const finished = fresh ? null : roundScore(row.holes, day);
      const thru = fresh ? "" : finished ?? holesThru(row.thru);
      const mark = !fresh && !finished && /\d/.test(thru) ? thruStartMark(row.startHole) : "";
      const firstOut = row.inContention === false && rows[i - 1]?.inContention !== false;
      const user = shownUsername(golfer.name, golfer.username);
      return <Fragment key={golfer.name}>
        {firstOut && (row.dnf ? <li className={styles.dnf} aria-label="Did not finish" /> : <li className={styles.out}>NOT IN CONTENTION</li>)}
        <li className={styles.row}>
          <span className={styles.chip}>{row.position}</span>
          <button type="button" className={styles.player} aria-haspopup="dialog" aria-label={`${golfer.name} public trip profile`} onClick={() => setPicked(golfer.name)}>
            <Avatar name={golfer.name} photo={golfer.avatarUrl} />
            <span className={styles.names}><span className={styles.name}>{golfer.name}</span>{user && <span className={styles.user}>{user}</span>}</span>
          </button>
          {showHcp && <span className={styles.hcp} aria-label={`Handicap ${golfer.hcp}`}>{golfer.hcp}</span>}
          <span className={styles.num} data-par={stableford ? undefined : parColor(tot)} aria-label={`Total ${tot}`}>{minus(tot)}</span>
          <span className={styles.num} aria-label={fresh ? "Not started" : finished ? `Round score ${finished}` : `Thru ${thru}${mark ? mark === "*" ? ", started on hole 10" : ", shotgun start" : ""}`}><span className={styles.thru}>{thru}{mark && <sup data-mark={mark}>{mark}</sup>}</span></span>
          <span className={styles.num} data-par={stableford ? undefined : parColor(tdy)} aria-label={`Today ${tdy}`}>{minus(tdy)}</span>
        </li>
      </Fragment>;
    })}</ul>
    {picked && <PublicTripProfileSheet key={match.round + picked} match={match} name={picked} net={showNet} tripStats={tripStats} onClose={() => setPicked(null)} />}
  </section>;
}

function GrossNet({ only, net, onNet }: { only: boolean; net: boolean; onNet: (net: boolean) => void }) {
  if (only) return <span className={styles.netLabel}>NET SCORING</span>;
  return <div className={styles.grossNet} role="group" aria-label="Scoring">
    <button type="button" aria-pressed={!net} onClick={() => onNet(false)}>Gross</button><button type="button" aria-pressed={net} onClick={() => onNet(true)}>Net</button>
  </div>;
}

/** Each team's chance of winning, from the trip's saved Predict odds; the bar fills toward the favorite. */
function WinBar({ pct: [left, right] }: { pct: [number, number] }) {
  const fill = (n: number) => `${Math.min(Math.max((n - 50) * 2, 0), 100)}%`;
  return <span className={styles.win} role="img" aria-label={`Chance to win ${left}% to ${right}%`}>
    <b>{left > right ? `‹ ${left}%` : right > left ? `${right}% ›` : `${left}%`}</b>
    <span className={styles.winBar}><i data-side="left"><i style={{ width: fill(left) }} /></i><i data-side="right"><i style={{ width: fill(right) }} /></i></span>
  </span>;
}

/** Labels over values; nothing recorded yet is a dash. */
const StatCells = ({ cells, side }: { cells: [string, string][]; side: "left" | "right" }) => <dl className={styles.statSide} data-side={side}>
  {(side === "right" ? [...cells].reverse() : cells).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{!value.trim() || /^(?:[-—–?]|\?%)$/.test(value.trim()) ? "—" : value}</dd></div>)}
</dl>;

/** The two teams: names, TO WIN (RETAIN), the big points with TODAY between them, then FWY / GIR / PPG. Tap for points by player. */
function TeamBox({ match, all, paint, rosters, extra, strokes, todayRounds, showStats, retain, winPct }: { match: GolfMatchPreview; all: GolfMatchPreview; paint: [TeamPaint, TeamPaint]; rosters: string[][] | null;
  extra?: [number, number]; strokes: TeamStrokesShown | null; todayRounds?: number[]; showStats: boolean; retain: boolean; winPct?: [number, number] }) {
  const [open, setOpen] = useState(false);
  const team = teamPoints(match);
  const putts = useMemo(() => [teamPuttsPerGreen(all, 0, rosters?.[0]), teamPuttsPerGreen(all, 1, rosters?.[1])], [all, rosters]);
  const score = (i: 0 | 1) => strokes ? toParLabel(strokes.total[i]) : team ? halves(team.points[i] + (extra?.[i] ?? 0)) : match.sides[i].score || "—";
  const today = !strokes && team && todayRounds ? dayTeamPoints(all, todayRounds) : null;
  const stats = (i: 0 | 1): [string, string][] => [["FWY", match.sides[i].fairwayPct || ""], ["GIR", match.sides[i].greenPct || ""], ["PPG", putts[i]]];
  const showRetain = retain && !strokes && !!team;
  return <section className={styles.teamWrap} aria-label="Team standings">
    <button type="button" className={`${styles.lifted} ${styles.teamBox}`} aria-expanded={strokes ? undefined : open} aria-label={`${match.sides[0].name} ${score(0)}, ${match.sides[1].name} ${score(1)}. ${strokes ? "Team strokes" : "Points by player"}`}
      disabled={!!strokes} onClick={() => setOpen(!open)}>
      <CornerGlow color={paint[0].glow} side="left" /><CornerGlow color={paint[1].glow} side="right" />
      <span className={styles.teamTop}>
        <span className={styles.teamName}>{match.sides[0].name}</span>
        {strokes ? <span className={styles.toWin}><small>{teamStrokesLabel(strokes)}</small></span>
          : <><span className={styles.toWin}><small>TO WIN</small><b>{toWinOf(team) !== null ? halves(toWinOf(team)!) : "—"}</b></span>
            {showRetain && !team?.pending && <span className={styles.toWin}><small>RETAIN</small><b>{halves(team.available / 2)}</b></span>}</>}
        <span className={styles.teamName}>{match.sides[1].name}</span>
      </span>
      <span className={styles.teamScores}>
        <strong>{minus(score(0))}</strong>
        <span className={styles.today}>{today && <><b>{halves(today[0])}</b><small>TODAY</small><b>{halves(today[1])}</b></>}</span>
        <strong>{minus(score(1))}</strong>
      </span>
      {winPct && <WinBar pct={winPct} />}
      {showStats && <span className={styles.teamStats}><StatCells cells={stats(0)} side="left" /><StatCells cells={stats(1)} side="right" /></span>}
    </button>
    {open && !strokes && <TeamPlayers match={match} all={all} paint={paint} rosters={rosters} showStats={showStats} />}
  </section>;
}

type PlayerStat = "pts" | "fwy" | "gir" | "ppg";
/** The team box's players: points earned, FWY, GIR or PPG (putts per green, fewest first), best first. */
function TeamPlayers({ match, all, paint, rosters, showStats }: { match: GolfMatchPreview; all: GolfMatchPreview; paint: [TeamPaint, TeamPaint]; rosters: string[][] | null; showStats: boolean }) {
  const [stat, setStat] = useState<PlayerStat>("pts");
  const earned = useMemo(() => playerPoints(withHoleStandings(match)), [match]);
  const tripStats = useMemo(() => playerBoardStats(all), [all]);
  const photos = photosOf(all);
  const valueOf = (name: string): number | null => {
    if (stat === "pts") return earned.find((e) => e.name === name)?.points ?? 0;
    return tripStats.get(name)?.[stat] ?? null;
  };
  const shown = (value: number | null) => value === null ? "—" : stat === "pts" ? halves(value) : stat === "ppg" ? value.toFixed(2) : `${Math.round(value)}%`;
  const tabs = ([["pts", "Pts Ern"], ["fwy", "FWY"], ["gir", "GIR"], ["ppg", "PPG"]] as [PlayerStat, string][]).filter(([id]) => showStats || id === "pts");
  return <div className={styles.popup}>
    <div className={styles.popupTabs} role="group" aria-label="Stat">{tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={stat === id} onClick={() => setStat(id)}>{label}</button>)}</div>
    <div className={styles.popupTeams}>{([0, 1] as const).map((i) => {
      const names = new Set([...(rosters?.[i] ?? []), ...earned.filter((e) => e.side === (i ? "right" : "left") && !rosters?.some((r) => r.includes(e.name))).map((e) => e.name)]);
      const rows = [...names].map((name) => ({ name, value: valueOf(name) })).sort((a, b) => (stat === "ppg" ? (a.value ?? 99) - (b.value ?? 99) : (b.value ?? -1) - (a.value ?? -1)) || a.name.localeCompare(b.name));
      return <div key={i}><h3 style={{ color: paint[i].onDark, borderColor: paint[i].onDark }}>{match.sides[i].name}</h3>
        {rows.length ? <ul>{rows.map((r) => <li key={r.name}><Avatar name={r.name} photo={photos.get(r.name)} size={24} /><span>{r.name}</span><b data-zero={!r.value || undefined}>{shown(r.value)}</b></li>)}</ul> : <p>No players yet</p>}</div>;
    })}</div>
  </div>;
}

/** The round's matches in the app's glass boxes; tapping one opens its scorecard and stats. */
function Matches({ full, match, pairs, paint, showStats, roundStarted }: { full: GolfMatchPreview; match: GolfMatchPreview; pairs: boolean; paint: [TeamPaint, TeamPaint]; showStats: boolean; roundStarted: boolean }) {
  const [net, setNet] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);
  const scoring = matchScoring(match);
  const showNet = scoring === "Net" || (scoring === "Both" && net);
  const inRound = (p: { round?: number }) => (p.round ?? full.round) === match.round;
  const scored = useMemo(() => withHoleStandings(full), [full]);
  const pairings = scored.matches.filter(inRound);
  const offset = competitionMatchOffset(full, match.round);
  const teamNames = roundTeamNames({ ...scored, sides: match.sides }, match.round);
  const sitOut = pairs ? null : sitOutLine(sitOutCounts(full.sitOuts, match.round), teamNames);
  if (!pairings.length) return <p className={styles.noMatches}><strong>No matches have been set yet.</strong><span>Ask Your Organizer</span></p>;
  const open = opened === null ? undefined : pairings[opened];
  /** Both sides' FWY / GIR / PPG; null when stats are off or neither side has one recorded. */
  const statsOf = (view: MatchBoxView): [MatchSideStats, MatchSideStats] | null => {
    if (!showStats) return null;
    const both: [MatchSideStats, MatchSideStats] = [matchSideStats(view.left.names, match.leaderboard), matchSideStats(view.right.names, match.leaderboard)];
    return both.some((s) => s.fwy || s.gir || s.ppg) ? both : null;
  };
  const firstNames = (s: (typeof pairings)[number]["left"] | undefined) => (s && "golfers" in s ? s.golfers.map((g) => g.name.split(" ")[0]).join(" / ") : "") || s?.name || "Pair";
  return <section className={styles.matches} aria-label="Matches">
    {scoring !== "Gross" && <div><GrossNet only={scoring === "Net"} net={net} onNet={setNet} /></div>}
    {sitOut && <p className={styles.sitOut}>{sitOut}</p>}
    {pairings.map((pairing, i) => {
      const view = matchBoxView(pairing, { net: showNet, roundStarted, predictOn: false, showStats });
      return <MatchBox key={i} number={offset + i + 1} view={view} paint={paint} onOpen={() => setOpened(i)}
        stats={statsOf(view)} />;
    })}
    {open && opened !== null && <MatchDetail watching={{ stats: statsOf(matchBoxView(open, { net: showNet, roundStarted, predictOn: false, showStats })) }} match={match} pairing={open} number={offset + opened + 1} round={match.round} net={showNet} teamNames={pairs ? [firstNames(open.left), firstNames(open.right)] : teamNames} onClose={() => setOpened(null)} />}
  </section>;
}

function MatchBox({ number, view, paint, stats, onOpen }: { number: number; view: MatchBoxView; paint: [TeamPaint, TeamPaint]; stats: [MatchSideStats, MatchSideStats] | null; onOpen: () => void }) {
  const { status, leader } = view;
  const half = (side: "left" | "right") => {
    const { names, fallback, score } = view[side];
    return <span className={styles.half} data-side={side} data-lead={leader === side || undefined}><span className={styles.matchNames}>{(names.length ? names : [fallback ?? "TBD"]).map((n) => <span key={n} data-one={names.length > 1 || undefined}>{n}</span>)}</span><b>{score}</b></span>;
  };
  const cells = (s: MatchSideStats): [string, string][] => [["FWY", s.fwy], ["GIR", s.gir], ["PPG", s.ppg]];
  return <button type="button" className={styles.matchBox} aria-haspopup="dialog" aria-label={matchBoxSummary(view, number)} onClick={onOpen}>
    {leader && <CornerGlow color={paint[leader === "left" ? 0 : 1].glow} side={leader} />}
    <span className={styles.matchNumber}>MATCH {number}</span>
    <span className={styles.matchRow}>
      {half("left")}
      <span className={styles.middle} data-final={status.kind === "final" || undefined}>
        {status.kind === "final" ? <b>F</b> : status.kind === "thru" ? <><small>THRU</small><b>{status.holes || "\u00a0"}</b></> : <><small>TEE TIME</small><b>{teeTimeLabel(status.time) || "TBD"}</b></>}
      </span>
      {half("right")}
    </span>
    {stats && <span className={styles.matchStats}><StatCells cells={cells(stats[0])} side="left" /><StatCells cells={cells(stats[1])} side="right" /></span>}
  </button>;
}

/** Pairs: POS · PAIR · PTS · W-L-H (match play) or TOT · THRU · TDY (score). */
function PairsBoard({ boards, photos }: { boards?: WatchTeamBoards; photos: Map<string, string | null> }) {
  const standings = boards?.pairs;
  if (!standings?.rows.length) return <Empty>The pairs will show here</Empty>;
  const byMatch = standings.mode === "match";
  const label = (n: number | null) => n === null ? "" : toParLabel(n);
  const values = (row: PairRow) => byMatch ? <><span className={styles.num}>{halves(row.points)}</span><span className={styles.record}>{`${row.won}-${row.lost}-${row.halved}`}</span></>
    : <><span className={styles.num} data-par={parOf(row.toPar)}>{label(row.toPar)}</span><span className={styles.num}>{row.thru === null ? "" : row.thru === 18 ? "F" : row.thru}</span><span className={styles.num} data-par={parOf(row.today)}>{label(row.today)}</span></>;
  return <section className={styles.leaderboard} aria-label="Pairs leaderboard">
    <div className={`${styles.row} ${styles.head}`} aria-hidden="true"><span className={styles.pos}>POS</span><span className={styles.playerHead}>PAIR</span>
      {byMatch ? <><span className={styles.num}>PTS</span><span className={styles.record}>W-L-H</span></> : <><span className={styles.num}>TOT</span><span className={styles.num}>THRU</span><span className={styles.num}>TDY</span></>}</div>
    <ul>{standings.rows.map((row) => <li key={row.pair} className={styles.row}>
      <span className={styles.chip}>{row.place ?? "—"}</span>
      <span className={styles.player}><span className={styles.pairPhotos}>{row.names.map((n) => <Avatar key={n} name={n} photo={photos.get(n)} size={24} />)}</span>
        <span className={styles.names}>{row.names.map((n) => <span key={n} className={styles.name}>{n}</span>)}</span></span>
      {values(row)}
    </li>)}</ul>
  </section>;
}
const parOf = (n: number | null) => n === null ? undefined : n < 0 ? "under" : n === 0 ? "even" : "over";

/** A Counting Scores round: each team's score from its best N players, the dropped ones faded. */
function CountingBox({ view, teamNames }: { view: WatchCountingRound; teamNames: [string, string] }) {
  const { result } = view, stableford = result.by === "stableford";
  const shown = (s: { toPar: number | null; points: number | null }) => stableford ? (s.points === null ? "—" : `${s.points} pts`) : toParLabel(s.toPar);
  const started = result.teams.some((t) => t.players.some((p) => p.thru > 0));
  const status = !started ? "No scores yet" : !result.final ? "Live" : result.points[0] === result.points[1] ? "Final · Tied" : `Final · ${teamNames[result.points[0] > result.points[1] ? 0 : 1]} +${halves(Math.max(...result.points))}`;
  return <section className={`${styles.lifted} ${styles.counting}`} aria-label="Counting scores">
    <header><b>Best {view.count} count{stableford ? " · Stableford" : ""}{view.net ? " · Net" : ""}</b><span>{status}</span></header>
    <div>{result.teams.map((team, t) => <div key={t}><h3>{teamNames[t]}</h3><strong>{shown(team)}</strong>
      <ul>{[...team.players].sort((a, b) => Number(b.counted) - Number(a.counted) || (stableford ? (b.points ?? -1) - (a.points ?? -1) : (a.toPar ?? 999) - (b.toPar ?? 999)))
        .map((p) => <li key={p.name} data-dropped={!p.counted || undefined}><span>{p.name}</span><b>{shown(p)}{p.thru > 0 && p.thru < 18 ? ` (${p.thru})` : ""}</b></li>)}</ul></div>)}</div>
  </section>;
}
