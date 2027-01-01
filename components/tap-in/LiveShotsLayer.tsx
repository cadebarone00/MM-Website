"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { StageTools } from "@/components/dev/scenery/scene";
import { SceneryStage } from "@/components/courseKit/SceneryStage";
import { lineOf, seatIn, standRoundSpots, standsWatching } from "@/components/courseKit/roundSeats";
import { loadObstacles } from "@/components/courseKit/tvObstacles";
import { EYE_M, hitSpot, insidePolygon, pickSpot, tvSpots, type CourseObstacles, type TvSpot } from "@/lib/courseKit/tvCameras";
import type { RoundProgress, RoundStage } from "@/components/courseKit/roundStage";
import type { CourseStage } from "@/components/courseKit/stageTools";
import { scoreName, shotInfo } from "@/lib/courseKit/playRound";
import { holeMarks, markedLine, pieceStructure } from "@/lib/courseKit/tournamentSetup";
import type { TournamentOptions } from "@/lib/courseKit/tournament";
import { distanceMeters } from "@/lib/platform/golfGps/distance";
import { shotStart } from "@/lib/platform/golfGps/shots/model";
import { asHoleShots, boardContext, closeMatch, miniBoard, nextShots, passedShots, shotKey, type LiveShotPick, type LiveShots } from "@/lib/platform/liveShots";
import { tvScoreText, tvSideScore, type TvBoardData } from "@/lib/platform/liveTv";
import { nextPart, partDone, PART_SECONDS, startDirector, type TvPart } from "@/lib/platform/tvDirector";
import type { TvRound } from "@/lib/platform/tvRound";
import { shotIntro } from "@/lib/platform/tvShotIntro";
import { replays, tvStat, type TvStat } from "@/lib/platform/tvStats";
import type { BallTag } from "@/components/courseKit/groupStage";
import type { WatchCourse } from "@/lib/platform/watchCourseServer";
import styles from "./LiveShotsLayer.module.css";

/** The longest the board stays up while shots wait. */
const LONGEST_BOARD_MS = 40_000;
const POLL_MS = 5_000, ROUND_POLL_MS = 60_000, YARD = 0.9144;
/** Set while the 3D course is being built and cleared once it's up: a screen that died building it shows just the board next time. */
const BUILDING = "balata-3d-building";
const store = { get: () => { try { return localStorage.getItem(BUILDING); } catch { return null; } }, set: (v: string | null) => { try { if (v) localStorage.setItem(BUILDING, v); else localStorage.removeItem(BUILDING); } catch { /* private window */ } } };
/** Fewer pictures a second than this over a whole break = too slow for 3D: the leaderboard stays up from then on. */
const TOO_SLOW_FPS = 8;

export interface ShotsSample { shots: LiveShots; course: WatchCourse; round?: TvRound; /** Starts with this stat, once the course is up. */ firstStat?: number;
  /** The scores before these shots, so a putt can change them. */ before?: TvBoardData }
/** When the wipe between two parts covers the whole picture (LiveShotsLayer.module.css), and how long each hole is flown over. */
const WIPE_MS = 780, FLYOVER_SECONDS = 15, BACKDROP_SECONDS = 26;
const inWater = (o: CourseObstacles | null) => (p: { x: number; z: number }) => !!o?.water?.some((ring) => insidePolygon(p, ring));
/** What plays over the leaderboard; null = the leaderboard itself. */
type Showing = { kind: "shots"; picks: LiveShotPick[]; /** Not live: "Earlier Today" or "Shots of the Day". */ label: string | null } | { kind: "stat"; stat: TvStat } | { kind: "flyover"; holes: number[] };
const NO_STATS: TvStat[] = [];
const NOTHING_SEEN = { keys: new Set<string>(), names: new Set<string>() };
/** How long the score name is up ("Birdie") before the scores change. */
const REVEAL_MS = 1_300;
/** One row of the small leaderboard, the same as .miniRow. */
const ROW_CQH = 3.7;

/** The shots a TV may show, checked every 5 seconds, and which ones have played here. `played` starts with everything already there but the newest few. */
export function useLiveShots(code: string, enabled: boolean, sample?: ShotsSample) {
  const [polled, setPolled] = useState<LiveShots | null>(null), [round, setRound] = useState<TvRound | null>(null);
  const [played, setPlayed] = useState<ReadonlySet<string>>(() => new Set());
  /** The 3D course is up and playing shots: only then does the board wait for a shot. */
  const [running, setRunning] = useState(false), [breaks, setBreaks] = useState(0);
  useEffect(() => {
    if (!enabled || sample) return;
    let live = true;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      const reply = await fetch(`/api/watch/${encodeURIComponent(code)}/shots`, { cache: "no-store" }).then((r) => r.json() as Promise<{ ok?: boolean; shots?: LiveShots | null }>).catch(() => null);
      if (live && reply?.ok) setPolled(reply.shots ?? null);
    };
    const first = window.setTimeout(look, 0), timer = window.setInterval(() => void look(), POLL_MS);
    return () => { live = false; window.clearTimeout(first); window.clearInterval(timer); };
  }, [code, enabled, sample]);
  // The round's finished holes, for stats and replays: only on events with GPS shots.
  const gps = !!polled;
  useEffect(() => {
    if (!gps || sample) return;
    let live = true;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      const reply = await fetch(`/api/watch/${encodeURIComponent(code)}/round-shots`, { cache: "no-store" }).then((r) => r.json() as Promise<{ ok?: boolean; round?: TvRound | null }>).catch(() => null);
      if (live && reply?.ok) setRound(reply.round ?? null);
    };
    const first = window.setTimeout(look, 0), timer = window.setInterval(() => void look(), ROUND_POLL_MS);
    return () => { live = false; window.clearTimeout(first); window.clearInterval(timer); };
  }, [code, gps, sample]);
  /** What to do when a board's turn is over (set by the layer). True = something plays over it now. */
  const turnRef = useRef<(() => boolean) | null>(null);
  const onTurn = useCallback(() => turnRef.current?.() ?? false, []);
  /** Finished holes seen on screen whose scores the board may show now (tvReveal.ts); forgotten once the whole board is up to date. */
  const [seen, setSeen] = useState<{ keys: ReadonlySet<string>; names: ReadonlySet<string> }>(NOTHING_SEEN);
  const reveal = useCallback((key: string, name: string) => setSeen((s) => ({ keys: new Set([...s.keys, key]), names: new Set([...s.names, name]) })), []);
  const upToDate = useCallback(() => setSeen(NOTHING_SEEN), []);
  const endBreak = useCallback(() => setBreaks((n) => n + 1), []);
  const markPlayed = useCallback((picks: LiveShotPick[], shots: LiveShots) => setPlayed((was) => new Set([...was, ...picks.map((p) => p.key), ...passedShots(shots, picks)])), []);
  const shots = sample?.shots ?? polled, whole = sample?.round ?? round;
  return { shots, round: whole && whole.course === shots?.course ? whole : null, played, markPlayed, running, setRunning, breaks, turnRef, onTurn, endBreak, seen, reveal, upToDate };
}
export type LiveShotsFeed = ReturnType<typeof useLiveShots>;

/**
 * Balata Live TV as a golf broadcast (project_specs.md, owner 2026-12-31): sits over the leaderboard, hidden, and runs
 * the loop. Shots on the 3D course (new ones first, then good ones from earlier), a leaderboard, more shots, the other
 * leaderboard, one stat. Before play it flies over the holes. No 3D course, a slow screen or a failed load = the
 * leaderboards and the number stats only.
 */
export function LiveShotsLayer({ code, board, feed, sample, extra = NO_STATS }: { code: string; board: TvBoardData; feed: LiveShotsFeed; sample?: ShotsSample;
  /** Number stats from the scorecards, for rounds without GPS shots. */ extra?: TvStat[] }) {
  const { shots, round, played, markPlayed, setRunning, turnRef, endBreak, reveal } = feed;
  const [course, setCourse] = useState<WatchCourse | null>(sample?.course ?? null);
  const [tools, setTools] = useState<StageTools | null>(null), [engine, setEngine] = useState<CourseStage | null>(null);
  const [off, setOff] = useState(() => typeof window !== "undefined" && !!store.get());
  const [showing, setShowing] = useState<Showing | null>(null), [wipe, setWipe] = useState(0), [tags, setTags] = useState<BallTag[]>([]), [flying, setFlying] = useState(0), [progress, setProgress] = useState<RoundProgress | null>(null);
  /** The leaderboard is small, over a slow flight down the holes (owner 2026-12-31): from the first board after the course is up, so a board never changes size while it is being read. */
  const [small, setSmall] = useState(false), [backHole, setBackHole] = useState<number | null>(null), backed = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const folder = shots?.course ?? null, any = !!shots?.holes.length || !!round?.holes.length || round?.stage === "before";

  // The course loads once there is a shot to show, behind the board.
  useEffect(() => {
    if (off || sample || !any || !folder || course?.folder === folder) return;
    let live = true;
    void fetch(`/api/watch/${encodeURIComponent(code)}/course`).then((r) => r.json() as Promise<{ course?: WatchCourse | null }>).then((r) => { if (live && r.course) { setTools(null); setEngine(null); setCourse(r.course); } }).catch(() => {});
    return () => { live = false; };
  }, [off, sample, any, folder, course?.folder, code]);
  const building = !!course && !off && !tools;
  useEffect(() => { if (building && !sample) store.set("1"); else if (tools) store.set(null); }, [building, tools, sample]);
  // Closing or refreshing the page while it loads is not a crash.
  useEffect(() => {
    const leave = () => store.set(null);
    leave();
    window.addEventListener("pagehide", leave);
    return () => { leave(); window.removeEventListener("pagehide", leave); };
  }, []);
  // What's in the way on this course, so the camera only goes where a person could be and can see.
  const [obstacles, setObstacles] = useState<CourseObstacles | null>(null), usedSpots = useRef(new Map<string, number>()), greenSpots = useRef(new Map<string, TvSpot>());
  useEffect(() => {
    if (!tools || !course) return;
    let live = true;
    void loadObstacles(course.folder, tools, course.layout).then((o) => { if (live) setObstacles(o); }).catch((error) => { console.error("Live shot cameras failed", error); if (live) setOff(true); });
    return () => { live = false; };
  }, [tools, course]);
  const ready = !!tools && !!engine && !!obstacles && !off && course?.folder === folder;
  useEffect(() => { setRunning(ready); }, [ready, setRunning]);

  // The broadcast's loop (owner 2026-12-31, tvDirector.ts): 70% shots, 20% the two leaderboards, 10% stats.
  const latest = useRef({ shots, played, board, round, ready, extra, obstacles, holes: [] as number[] });
  useEffect(() => { latest.current = { shots, played, board, round, ready, extra, obstacles, holes: course?.view.holes.map((h) => h.number) ?? [] }; }, [shots, played, board, round, ready, extra, obstacles, course]);
  const director = useRef(sample?.firstStat === undefined ? startDirector() : { ...startDirector(), slot: 3 }), since = useRef(0), statTurn = useRef(sample?.firstStat ?? 0), flown = useRef(0), replayed = useRef(new Set<string>());
  const on = useRef<Showing | null>(null), moving = useRef(0);
  const swap = useCallback((next: Showing | null) => {
    moving.current = 0; on.current = next;
    setProgress(null); setTags([]); setFlying(0); setShowing(next); setSmall(!next && latest.current.ready);
    if (!next) endBreak();
  }, [endBreak]);
  /** A part is over: what's next. True = something plays over the board now. */
  const advance = useCallback((from: TvPart): boolean => {
    // The simulator waits on the boards until the course is up.
    if (sample && from === "board" && !latest.current.ready) return false;
    const now = latest.current, time = performance.now(), d = partDone(director.current, from, Math.min(90, (time - since.current) / 1000));
    since.current = time;
    const before = now.ready && now.round?.stage === "before", holes = before ? [] : now.round?.holes ?? [];
    const named = new Map(now.shots?.holes.map((h) => [h.player, h.name]) ?? []);
    const fresh = (limit: number) => (now.ready && !before && now.shots ? nextShots(now.shots, now.played, (player) => boardContext(now.board, named.get(player) ?? ""), limit) : []);
    const older = (limit: number) => (now.ready ? replays(holes, replayed.current, limit) : { picks: [], again: false });
    const stat = tvStat(holes, statTurn.current, now.ready, now.extra), seen = document.visibilityState === "visible";
    const next = nextPart(d, { shots: seen && (before ? now.holes.length > 0 : fresh(1).length > 0 || older(1).picks.length > 0), stat: seen && !!stat });
    director.current = next.director;
    let show: Showing | null = null;
    if (next.part === "stat" && stat) { statTurn.current++; show = { kind: "stat", stat }; }
    else if (next.part === "shots" && before) {
      show = { kind: "flyover", holes: Array.from({ length: Math.min(next.limit, now.holes.length) }, (_, i) => now.holes[(flown.current + i) % now.holes.length]) };
      flown.current += next.limit;
    } else if (next.part === "shots") {
      const live = fresh(next.limit), again = live.length ? null : older(next.limit), picks = again?.picks ?? live;
      // Gone round them all: they start over.
      if (again?.again) replayed.current = new Set();
      picks.forEach((p) => replayed.current.add(p.key));
      show = { kind: "shots", picks, label: !again ? null : now.board.phase === "final" || now.board.phase === "between" ? "Shots of the Day" : "Earlier Today" };
    }
    if (from === "board" && !show) return false;
    window.clearTimeout(moving.current);
    // More shots straight after shots: no wipe, the broadcast just carries on.
    if (from === "shots" && show && show.kind !== "stat") { swap(show); return true; }
    setWipe((n) => n + 1);
    moving.current = window.setTimeout(() => swap(show), WIPE_MS);
    return true;
  }, [swap, sample]);
  useEffect(() => {
    since.current = performance.now();
    const start = () => (on.current || moving.current ? true : advance("board"));
    turnRef.current = start;
    // A board that never finishes a pass (the mouse resting on it, or no rows yet) still gives way in the end.
    const timer = window.setInterval(() => { if (performance.now() - since.current > LONGEST_BOARD_MS) start(); }, 5_000);
    return () => { if (turnRef.current === start) turnRef.current = null; window.clearInterval(timer); window.clearTimeout(moving.current); moving.current = 0; };
  }, [advance, turnRef]);
  // The 3D course went away while it was showing (a new round's course, or it was too slow): back to the board.
  const lost = !ready && !!showing && (showing.kind !== "stat" || !!showing.stat.scene);
  useEffect(() => { if (!lost) return; const timer = window.setTimeout(() => { if (on.current && !moving.current) swap(null); }, 1_500); return () => window.clearTimeout(timer); }, [lost, swap]);
  const picks = showing?.kind === "shots" ? showing.picks : null;
  /** Counts pictures a second while 3D plays; too few = no more 3D here. Returns what to call at the end. */
  const watchSpeed = useCallback(() => {
    let frames = 0, raf = 0; const from = performance.now();
    const count = () => { frames++; raf = requestAnimationFrame(count); };
    raf = requestAnimationFrame(count);
    return () => { cancelAnimationFrame(raf); if (frames > 0 && (frames * 1000) / (performance.now() - from) < TOO_SLOW_FPS) { latest.current.ready = false; setOff(true); } };
  }, []);

  // One break: the shots' holes, each once, in the order they play.
  const holes = useMemo(() => [...new Set((picks ?? []).map((p) => p.at))], [picks]);
  const played3d = useMemo(() => holes.map(asHoleShots), [holes]);
  const lines = useMemo(() => new Map((course?.view.holes ?? []).map((h) => [h.number, markedLine(lineOf(h), holeMarks(course?.layout?.pieces, h.number))])), [course]);
  useEffect(() => {
    if (!picks || !tools || !engine || !obstacles || !box.current) return;
    let over = false, stage: RoundStage | null = null, speed: (() => void) | null = null;
    const host = box.current, edit = engine.tournamentEdit, keys = new Set(picks.map((p) => p.key));
    const clearSpots = standRoundSpots(edit, course?.layout ?? null, played3d, true);
    const finish = () => {
      if (over) return;
      over = true;
      speed?.();
      const { shots: all, played: was } = latest.current;
      if (all) { markPlayed(picks, all); latest.current.played = new Set([...was, ...picks.map((p) => p.key), ...passedShots(all, picks)]); }
      advance("shots");
    };
    // Nothing may keep the board away: a break is over after 26 seconds a shot, whatever happens.
    const limit = window.setTimeout(finish, picks.length * 26_000);
    void import("@/components/courseKit/roundStage").then(({ startRoundStage }) => {
      if (over) return;
      stage = startRoundStage({
        tools, host, round: played3d,
        tv: {
          water: inWater(obstacles),
          plays: (h, i) => keys.has(shotKey(holes[h], i)),
          camera: (shot, h) => {
            const at = holes[h], watching = { hole: at.hole, line: lines.get(at.hole) ?? [] }, greenKey = `${at.player}:${at.hole}`;
            // Chips and putts are watched from where the shot to the green was, even when that was before the last leaderboard.
            const kept = shot.kind === "putt" ? greenSpots.current.get(greenKey) : undefined;
            if (kept) return kept;
            const seats = standsWatching(course?.layout ?? null, watching.hole, watching.line).map((s) => seatIn(tools, s, watching.hole, watching.line).eye);
            const ground = (x: number, z: number) => tools.groundAt(x, -z);
            const best = pickSpot(tvSpots(shot, seats, obstacles, ground), shot.kind, usedSpots.current), hit = shot.kind === "putt" ? null : hitSpot(shot, obstacles, ground);
            if (best && shot.kind !== "long" && best.key !== "player") greenSpots.current.set(greenKey, best);
            // A full shot: from behind the player, then cut to where it lands (owner 2026-12-31).
            if (hit) return best ? { ...hit, then: best } : hit;
            if (best) return best;
            // Nowhere has a clear view: stand behind the player.
            const dx = shot.end.x - shot.start.x, dz = shot.end.z - shot.start.z, length = Math.hypot(dx, dz) || 1, x = shot.start.x - (dx / length) * 5, z = shot.start.z - (dz / length) * 5;
            return { key: "player", eye: { x, y: ground(x, z) + EYE_M, z }, near: true };
          },
        },
        onProgress: (next) => { if (over) return; setProgress(next); if (next.phase === "done") window.setTimeout(finish, 300); },
      });
      if (!played3d.some((h, n) => h.shots.some((s, i) => s.end && keys.has(shotKey(holes[n], i))))) { finish(); return; }
      speed = watchSpeed();
      stage.play();
    }).catch((error) => { console.error("Live shots failed", error); latest.current.ready = false; setOff(true); finish(); });
    return () => { over = true; window.clearTimeout(limit); stage?.dispose(); clearSpots(); };
  }, [picks, tools, engine, obstacles, course, played3d, holes, lines, markPlayed, advance, watchSpeed]);

  // A stat, or the holes before play.
  const stat = showing?.kind === "stat" ? showing.stat : null, tour = showing?.kind === "flyover" ? showing.holes : null;
  useEffect(() => {
    if (!stat && !tour) return;
    let over = false, stop: (() => void) | null = null, speed: (() => void) | null = null;
    const finish = () => { if (over) return; over = true; speed?.(); advance(stat ? "stat" : "shots"); };
    const seconds = stat ? PART_SECONDS.stat : FLYOVER_SECONDS * tour!.length, scene = stat?.scene, host = box.current;
    const in3d = !!tools && !!host && (!!scene || !!tour);
    // Numbers alone are up for exactly their turn; 3D gets a little longer in case it stumbles.
    const limit = window.setTimeout(finish, (seconds + (in3d ? 8 : 0)) * 1000);
    if (in3d) void import("@/components/courseKit/groupStage").then(({ startFlyover, startGroupStage }) => {
      if (over) return;
      stop = scene ? startGroupStage({ tools, host, scene, seconds, water: inWater(latest.current.obstacles), onTags: setTags, onDone: finish })
        : startFlyover({ tools, lines: tour!.map((n) => lines.get(n) ?? []), seconds: FLYOVER_SECONDS, onHole: setFlying, onDone: finish });
      speed = watchSpeed();
    }).catch((error) => { console.error("Live stat failed", error); latest.current.ready = false; setOff(true); finish(); });
    return () => { over = true; window.clearTimeout(limit); stop?.(); };
  }, [stat, tour, tools, lines, advance, watchSpeed]);

  // Behind a small leaderboard: slowly down one hole after another, carrying on with the next hole each time.
  const behind = small && !showing && ready;
  useEffect(() => {
    if (!behind || !tools || !course) return;
    let over = false, stop: (() => void) | null = null;
    const all = course.view.holes.map((h) => h.number).filter((n) => (lines.get(n)?.length ?? 0) > 1);
    if (!all.length) return;
    const fly = () => void import("@/components/courseKit/groupStage").then(({ startFlyover }) => {
      if (over) return;
      stop?.();
      const from = backed.current, order = all.map((_, i) => all[(from + i) % all.length]);
      stop = startFlyover({ tools, lines: order.map((n) => lines.get(n)!), seconds: BACKDROP_SECONDS, onHole: (i) => { backed.current = (from + i + 1) % all.length; setBackHole(order[i]); }, onDone: () => window.setTimeout(fly, 0) });
    }).catch((error) => { console.error("Live flyover failed", error); if (!over) setSmall(false); });
    fly();
    return () => { over = true; stop?.(); setBackHole(null); };
  }, [behind, tools, course, lines]);

  const at = progress ? holes[progress.holeIndex] : null, shotIndex = progress?.shotIndex ?? 0, phase = progress?.phase ?? null;
  const info = at ? shotInfo(asHoleShots(at), shotIndex) : null;
  // People near the hole, its crossings clear while a ball is in the air, nothing standing in the player's view.
  const holeNumber = at?.hole ?? stat?.scene?.flights[0]?.at.hole ?? tour?.[flying] ?? (behind ? backHole : null), inTheAir = phase === "fly" && !!info && !info.putt;
  useEffect(() => { if (holeNumber !== null) engine?.tournamentEdit.focusHole(holeNumber); }, [engine, holeNumber]);
  useEffect(() => { engine?.tournamentEdit.inPlay(holeNumber !== null && inTheAir ? [holeNumber] : []); }, [engine, holeNumber, inTheAir]);
  useEffect(() => {
    const from = at ? shotStart(asHoleShots(at), shotIndex).point : null;
    engine?.tournamentEdit.seeThrough(from ? [from.lng, from.lat] : null);
  }, [engine, at, shotIndex]);
  const layout = course?.layout ?? null;
  const tournament = useMemo<TournamentOptions>(() => ({ theme: layout?.theme ?? "maroonMasters", structures: (layout?.pieces ?? []).map((p) => pieceStructure(p, layout!.theme)), sponsors: [] }), [layout]);

  const yardsOf = (hole: number) => { const line = lines.get(hole) ?? []; return Math.round(line.slice(1).reduce((sum, p, i) => sum + distanceMeters({ lng: line[i][0], lat: line[i][1] }, { lng: p[0], lat: p[1] }), 0) / YARD); };
  const yards = at ? yardsOf(at.hole) : 0;
  // The pause before a shot: who, what and why, gone once the ball is hit.
  const intro = at && phase === "aim" ? shotIntro(asHoleShots(at), at.par, shotIndex, yards) : null;
  const landed = phase === "rest" || phase === "done";
  const toHole = at ? distanceMeters(shotStart(asHoleShots(at), shotIndex).point, at.pin) : 0;
  const strip = !at || !info ? "" : landed && info.holed ? scoreName(info.strokes, at.par)
    : landed ? (info.putt ? `${info.distance} ${info.distance === 1 ? "Foot" : "Feet"}` : `${info.club}, ${info.distance} Yards`)
    : info.putt ? `To Hole: ${Math.max(1, Math.round(toHole * 3.28084))} ${Math.round(toHole * 3.28084) <= 1 ? "Foot" : "Feet"}` : `To Hole: ${Math.round(toHole / YARD)} Yards`;
  // A live hole just finished: say what it was, then change the player's score and slide them to their new place (owner 2026-12-31).
  const holedKey = at && phase === "rest" && info?.holed && showing?.kind === "shots" && !showing.label ? shotKey(at, shotIndex) : null, holedBy = at?.name;
  useEffect(() => { if (!holedKey || !holedBy) return; const timer = window.setTimeout(() => reveal(holedKey, holedBy), REVEAL_MS); return () => window.clearTimeout(timer); }, [holedKey, holedBy, reveal]);
  const teams = board.match?.teams ?? board.headerTeams?.teams;
  // The leaderboard takes over from a close match for that moment, so the move can be seen.
  const match = at && !((holedKey || (landed && info?.holed)) && board.individual?.length) ? closeMatch(board, at.name) : null;
  const row = at ? board.individual?.find((r) => r.name === at.name) : undefined;
  const colors = teams ? { "--trip": teams[0].color, "--trip-2": teams[1].color } as CSSProperties : undefined;
  const tourHole = tour ? course?.view.holes.find((h) => h.number === tour[flying]) : undefined, tourYards = tourHole ? yardsOf(tourHole.number) : 0;
  return <><div className={styles.layer} data-on={showing ? "" : undefined} data-behind={behind ? "" : undefined} aria-hidden={!showing} style={colors}>
    {course && !off && <div className={styles.stage} ref={box} data-off={stat && !stat.scene ? "" : undefined}><SceneryStage folder={course.folder} view={course.view} hole={course.view.holes[0].number} tournament={tournament} onStage={setEngine} onTools={setTools} /></div>}
    {showing?.kind === "shots" && showing.label && <p className={styles.label}>{showing.label}</p>}
    {stat && <>
      {stat.scene && tags.map((t) => <span key={t.id} className={styles.tag} style={{ left: t.x, top: t.y, "--tag": t.color } as CSSProperties}>{t.label}</span>)}
      <section key={stat.key} className={styles.stat} data-alone={stat.scene ? undefined : ""} aria-label={stat.title}>
        <p className={styles.statEvent}>{board.eventName}</p>
        <h2>{stat.title}</h2>
        {stat.sub && <p className={styles.statSub}>{stat.sub}</p>}
        <ol>{stat.rows.map((r, i) => <li key={`${r.name}-${i}`}>{r.color ? <i style={{ background: r.color }} aria-hidden /> : <span>{i + 1}</span>}<strong>{r.name}</strong><b>{r.value}</b></li>)}</ol>
      </section>
    </>}
    {tourHole && <>
      <section className={styles.card} aria-label={`Hole ${tourHole.number}`}>
        <div className={styles.cardTop}><strong>Hole {tourHole.number}</strong></div>
        <p className={styles.strip}>Par {tourHole.par}{tourYards > 0 ? `, ${tourYards} Yards` : ""}</p>
      </section>
      {!!board.match?.matches.length && <section className={styles.stat} aria-label="Matches">
        <p className={styles.statEvent}>{board.eventName}</p>
        <h2>Matches</h2>
        {board.roundLabel && <p className={styles.statSub}>{board.roundLabel}</p>}
        <ol className={styles.pairings}>{board.match.matches.slice(0, 8).map((m) => <li key={m.number}><strong>{m.leftPlayers ?? m.left}<br />{m.rightPlayers ?? m.right}</strong><b>{m.middle}</b></li>)}</ol>
      </section>}
    </>}
    {at && intro && <section key={`${shotKey(at, shotIndex)}`} className={styles.intro} aria-label="Up next">
      <p>{at.name}, Hole {at.hole}</p>
      <h2>{intro.title}</h2>
      <p className={styles.introDetail}>{intro.detail}</p>
      {intro.meaning && <p className={styles.introMeaning}>{intro.meaning}</p>}
    </section>}
    {at && info && <>
      <section className={styles.card} aria-label={`${at.name}, hole ${at.hole}`}>
        <div className={styles.cardTop}><strong>{at.name.split(/\s+/).at(-1)}</strong><b data-under={!board.stableford && (row?.total ?? 0) < 0 ? "" : undefined}><span key={`${at.name}:${row?.total}`} className={styles.score}>{tvScoreText(board, row?.total ?? null)}</span></b></div>
        <div className={styles.cardMid}>
          <span className={styles.hole}><b>{at.hole}</b><small>Par {at.par}{yards > 0 ? <><br />{yards} Yds</> : null}</small></span>
          <ol aria-label={`Shot ${info.shot}`}>{Array.from({ length: Math.max(at.par, info.shot) }, (_, i) => <li key={i} data-now={i + 1 === info.shot ? "" : undefined} data-done={i + 1 < info.shot ? "" : undefined}>{i + 1}</li>)}</ol>
        </div>
        <p className={styles.strip}>{strip}</p>
      </section>
      {match ? <section className={styles.mini} data-match="" aria-label={`Match ${match.number}`}>
        <p className={styles.miniName}>{board.eventName}</p>
        <p className={styles.miniRound}>Match {match.number}, {match.middle}</p>
        {(["left", "right"] as const).map((side, i) => <div key={side} className={styles.matchRow} data-up={match.leader === side ? "" : undefined}
          style={{ "--team": match[`${side}Color`] ?? board.match!.teams[i].color } as CSSProperties}>
          <span>{(match[`${side}Players`] ?? match[side]).split(/ \/ |, /).map((name) => <strong key={name} data-now={name === at.name ? "" : undefined}>{name.split(/\s+/).at(-1)}</strong>)}</span>
          <b>{tvSideScore(match, side)}</b>
        </div>)}
      </section> : !!board.individual?.length && <section className={styles.mini} aria-label="Leaderboard">
        <p className={styles.miniName}>{board.eventName}</p>
        {board.phase !== "between" && <p className={styles.miniRound}>{board.roundLabel}</p>}
        <MiniRows board={board} name={at.name} />
      </section>}
    </>}
  </div>
    {/* The wipe between two parts, in the trip's colours. */}
    {wipe > 0 && <div key={wipe} className={styles.wipe} style={colors} aria-hidden><i /><i /><p><span>{board.eventName}</span></p></div>}
  </>;
}

/** The small leaderboard's rows. Each sits at its place and slides when that changes; the page order stays the same (by name) so the slide is never cut off. */
function MiniRows({ board, name }: { board: TvBoardData; name: string }) {
  const rows = miniBoard(board, name);
  return <div className={styles.miniRows} style={{ height: `${rows.length * ROW_CQH}cqh` }}>
    {[...rows].sort((a, b) => a.name.localeCompare(b.name)).map((r) => <div key={r.name} className={styles.miniRow} data-now={r.name === name ? "" : undefined} style={{ transform: `translateY(${rows.indexOf(r) * ROW_CQH}cqh)` }}>
      <span>{r.position}</span><strong>{r.name.split(/\s+/).at(-1)}</strong><b data-under={!board.stableford && (r.total ?? 0) < 0 ? "" : undefined}><span key={r.total} className={styles.score}>{tvScoreText(board, r.total)}</span></b><em>{r.thru}</em>
    </div>)}
  </div>;
}
