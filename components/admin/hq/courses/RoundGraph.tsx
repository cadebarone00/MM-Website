"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { shotStart, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import { parseHoleShots } from "@/lib/platform/golfGps/shots/parse";
import { distanceMeters } from "@/lib/platform/golfGps/distance";
import { partLengths } from "@/lib/courseKit/crowd";
import { grandstandSpec, standFloorUp, standSeat } from "@/lib/courseKit/grandstands";
import { roundMoment, SAMPLE_ROUND_PLAYER, sampleRound, shotInfo, toParThrough, type RoundHole } from "@/lib/courseKit/playRound";
import type { SponsorArt } from "@/lib/courseKit/sponsors";
import { TEE_BALL_VIEWS, type TeeBallView } from "@/lib/courseKit/teeBallGraph";
import { golfScore, type TournamentOptions } from "@/lib/courseKit/tournament";
import { holeMarks, markedLine, pieceStructure, type SetupPiece, type TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import type { StageTools } from "@/components/dev/scenery/scene";
import { SceneryStage } from "@/components/courseKit/SceneryStage";
import type { RoundProgress, RoundStage } from "@/components/courseKit/roundStage";
import type { CourseStage } from "@/components/courseKit/stageTools";
import type { TeeBallSeat } from "@/components/courseKit/teeBallStage";
import c from "./coursePage.module.css";
import g from "./graphics.module.css";

type Stand = SetupPiece & { stand: NonNullable<SetupPiece["stand"]> };
const STAND_KINDS = { bleacher: "Bleacher", pavilion: "Pavilion", suite: "Suite", marquee: "Marquee stand", twoDeck: "Two-deck hospitality" } as const;
const SPEEDS = [1, 2, 4] as const;
/** The view picker's words here: the Tee Ball Graph's "Traditional" is the player's view. */
/** Where the round being watched comes from: the made-up one, or the holes sent from the app's GPS Scoring simulator. */
type Source = "sample" | "sim";
/** How often the page looks for new simulator holes, and for how long without one before it stops looking by itself. */
const SIM_LOOK_MS = 5000, SIM_GIVE_UP_MS = 20 * 60 * 1000;
const sameCourse = (ref: string, id: string) => ref.replace(/^maroon:/, "") === id.replace(/^maroon:/, "");
const VIEW_LABELS: Record<TeeBallView, string> = { traditional: "Player", green: "Green view", side: "Side view", free: "Free roam", stand: "Grandstands" };

const lineOf = (hole: HoleView): [number, number][] => {
  const feature = hole.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
  return feature?.geometry.type === "LineString" ? (feature.geometry.coordinates as [number, number][]) : [];
};
/** The grandstands to watch a hole from: the ones set to watch it, or, when none is, every stand within 450 m of its green. */
function standsWatching(saved: TournamentSetup | null, hole: number, line: [number, number][]): Stand[] {
  const all = (saved?.pieces ?? []).filter((p): p is Stand => p.kind === "grandstand" && !!p.stand);
  const watching = all.filter((p) => p.views?.some((v) => v.hole === hole));
  if (watching.length > 0 || line.length < 2) return watching;
  const [glng, glat] = line[line.length - 1], meters = (Math.PI * 6371008.8) / 180, east = meters * Math.cos((glat * Math.PI) / 180);
  return all.filter((p) => Math.hypot((p.position[0] - glng) * east, (p.position[1] - glat) * meters) <= 450);
}
/** A seat in a stand: eyes in the stand, looking at what it watches on this hole (or straight out its front). */
function seatIn(tools: StageTools, piece: Stand, hole: number, line: [number, number][]): TeeBallSeat {
  const [x, north] = tools.local(piece.position), turn = (piece.rotationDeg * Math.PI) / 180, where = standSeat(piece.stand);
  // A piece's front (its own +Z) points along (sin turn, cos turn) in the scene's x and z (z runs south).
  const ex = x + Math.sin(turn) * where.forward, ez = -north + Math.cos(turn) * where.forward;
  const eye = { x: ex, y: tools.groundAt(x, north) + standFloorUp(grandstandSpec(piece.stand), { x, z: -north }, turn, (sx, sz) => tools.groundAt(sx, -sz), piece.lift) + where.up, z: ez };
  const watches = piece.views?.find((v) => v.hole === hole)?.lookAt;
  const point = watches === "tee" ? line[0] : watches === "green" ? line[line.length - 1] : watches === "fairway" ? line[Math.floor((line.length - 1) / 2)] : null;
  if (!point) return { eye, lookAt: { x: ex + Math.sin(turn) * 100, y: eye.y - 12, z: ez + Math.cos(turn) * 100 } };
  const [tx, tn] = tools.local(point);
  return { eye, lookAt: { x: tx, y: tools.groundAt(tx, tn) + 1, z: -tn } };
}

/**
 * Play a Round (graphic 3, owner 2026-12-20; rules in project_specs.md): one player's round shot by shot on the
 * enhanced 3D, with the saved tournament layout around it. The round here is made up ("Sample data") but has the same
 * shape the phone saves for a GPS-scored round, so a real one plugs straight in. `pageHole` is the hole picked on the
 * page's own strip: picking one jumps the round to that hole's tee shot.
 */
export function RoundGraph({ view, pageHole, folder, saved, sponsors }: { view: CourseView; pageHole: HoleView; folder: string; saved: TournamentSetup | null; sponsors: readonly SponsorArt[] }) {
  const box = useRef<HTMLDivElement>(null), stage = useRef<RoundStage | null>(null);
  const [tools, setTools] = useState<StageTools | null>(null);
  const [engine, setEngine] = useState<CourseStage | null>(null);
  const [progress, setProgress] = useState<RoundProgress | null>(null);
  // Slopes: the grid on the green being watched that bends with the ground.
  const [slopes, setSlopes] = useState(false);
  useEffect(() => { engine?.tournamentEdit.greenSlopes(slopes); }, [engine, slopes]);
  const [mode, setMode] = useState<TeeBallView>("traditional"), [standIndex, setStandIndex] = useState(0), [speed, setSpeed] = useState<number>(1);

  // Each hole is played from the tee, and to the pin, set for it in the layout (else the ends of its drawn line).
  const courseHoles = useMemo<RoundHole[]>(() => view.holes.map((h) => ({ number: h.number, par: h.par, line: markedLine(lineOf(h), holeMarks(saved?.pieces, h.number)) })).filter((h) => h.line.length >= 2), [view, saved]);

  // ---- Which round: the sample, or the one coming from the phone simulator (looked for every few seconds while picked).
  const [source, setSource] = useState<Source>("sample"), [follow, setFollow] = useState(true);
  const [sim, setSim] = useState<{ holes: HoleShots[]; key: string; note: string | null; looking: boolean }>({ holes: [], key: "", note: null, looking: false });
  const [lookAgain, setLookAgain] = useState(0);
  useEffect(() => {
    if (source !== "sim") return;
    let stopped = false, lastChange = Date.now(), lastKey = "";
    const look = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      if (Date.now() - lastChange > SIM_GIVE_UP_MS) { stopped = true; setSim((now) => ({ ...now, looking: false, note: "Stopped looking after 20 minutes with nothing new. Press Look again." })); return; }
      try {
        const reply = await fetch("/api/app/gps-sim", { cache: "no-store" }), body = await reply.json().catch(() => null) as { ok?: boolean; error?: string; round?: { courseRef?: unknown; holes?: unknown } | null } | null;
        if (stopped) return;
        if (!reply.ok || !body?.ok) { setSim((now) => ({ ...now, looking: true, note: body?.error ?? (reply.status === 401 ? "Sign in to see your simulator round." : "Could not read the simulator round.") })); return; }
        const from = body.round, here = from && typeof from.courseRef === "string" && sameCourse(from.courseRef, view.id);
        const holes = here && Array.isArray(from.holes) ? from.holes.flatMap((h) => { const hole = parseHoleShots(h); return hole && hole.shots.some((shot) => shot.end) ? [hole] : []; }) : [];
        const key = JSON.stringify(holes);
        if (key !== lastKey) { lastKey = key; lastChange = Date.now(); }
        setSim((now) => now.key === key && now.looking && now.note === null ? now : {
          holes: now.key === key ? now.holes : holes, key, looking: true,
          note: from && !here ? "Your simulator round is on another course. On the phone, pick this course and submit a hole." : null,
        });
      } catch { if (!stopped) setSim((now) => ({ ...now, looking: true, note: "Could not reach the server." })); }
    };
    void look();
    const timer = setInterval(() => void look(), SIM_LOOK_MS);
    return () => { stopped = true; clearInterval(timer); };
  }, [source, view.id, lookAgain]);

  // The round and its holes, side by side: the same index in both is the same hole.
  const sample = useMemo(() => sampleRound(courseHoles), [courseHoles]);
  const round = useMemo(() => source === "sample" ? sample : sim.holes.filter((h) => courseHoles.some((c) => c.number === h.hole)), [source, sample, sim.holes, courseHoles]);
  const holes = useMemo(() => source === "sample" ? courseHoles : round.map((h) => courseHoles.find((c) => c.number === h.hole)!), [source, courseHoles, round]);
  const pars = useMemo(() => holes.map((h) => h.par), [holes]);
  const player = source === "sample" ? SAMPLE_ROUND_PLAYER : "You";
  const holeIndex = progress?.holeIndex ?? 0, hole = holes[holeIndex], played = round[holeIndex];
  const info = played && progress ? shotInfo(played, progress.shotIndex) : null;
  const holedNow = !!info?.holed && (progress?.phase === "rest" || progress?.phase === "done");
  const toPar = toParThrough(round, pars, holeIndex, holedNow);

  // The saved layout around the round. A course with no layout still gets an (empty) one, so the round's own tee
  // markers and flagsticks have somewhere to stand.
  const tournament = useMemo<TournamentOptions>(
    () => saved && saved.pieces.length > 0 ? { theme: saved.theme, structures: saved.pieces.map((p) => pieceStructure(p, saved.theme)), sponsors }
      : { theme: saved?.theme ?? "maroonMasters", structures: [], sponsors },
    [saved, sponsors]);
  // A phone round brings its own tee and pin for every hole it has (owner 2026-12-20): on those holes the tee markers
  // and the flagstick stand where the PHONE set them, not where the layout preset them. Back on the sample round (or on
  // a hole the phone has not played) the layout's own are shown again.
  // The sample round plays to the layout's presets; where a hole has no preset, its own tee and pin are stood up, so
  // there is always a cup and a flag to putt at.
  useEffect(() => {
    if (!engine || round.length === 0) return;
    const theme = saved?.theme ?? "maroonMasters", edit = engine.tournamentEdit;
    const spots = (saved?.pieces ?? []).filter((p) => (p.kind === "tee_spot" || p.kind === "pin_spot") && round.some((h) => h.hole === p.hole));
    const preset = source === "sim" ? spots : [];
    preset.forEach((p) => edit.remove(p.id));
    const mine: string[] = [];
    for (const h of round) {
      const meters = (Math.PI * 6371008.8) / 180, east = meters * Math.cos((h.tee.lat * Math.PI) / 180);
      // The tee's two markers stand square to the way the hole plays: its front faces the pin.
      const turn = ((Math.atan2((h.pin.lng - h.tee.lng) * east, -(h.pin.lat - h.tee.lat) * meters) * 180) / Math.PI + 360) % 360;
      for (const [type, at, rotationDeg] of [["tee_spot", h.tee, turn], ["pin_spot", h.pin, 0]] as const) {
        if (source !== "sim" && spots.some((p) => p.kind === type && p.hole === h.hole)) continue;
        const id = `phone-${type}-${h.hole}`;
        mine.push(id);
        void edit.commit({ id, type, hole: h.hole, position: [at.lng, at.lat], rotationDeg, lift: 0, placed: true }).catch((error) => console.error("Phone tee or pin could not be drawn", error));
      }
    }
    return () => {
      mine.forEach((id) => edit.remove(id));
      preset.forEach((p) => void edit.commit(pieceStructure(p, theme)).catch(() => {}));
    };
  }, [engine, source, round, saved]);
  const stands = useMemo(() => hole ? standsWatching(saved, hole.number, hole.line) : [], [saved, hole]);
  const standAt = stands.length ? ((standIndex % stands.length) + stands.length) % stands.length : 0;
  const seat = useMemo(() => tools && hole && stands[standAt] ? seatIn(tools, stands[standAt], hole.number, hole.line) : null, [tools, hole, stands, standAt]);

  const following = useRef(false);
  useEffect(() => { following.current = source === "sim" && follow; }, [source, follow]);
  // The stage is built once the course is up; what view it starts in is read then.
  const wanted = useRef<{ mode: TeeBallView; seat: TeeBallSeat | null }>({ mode, seat });
  useEffect(() => { wanted.current = { mode, seat }; }, [mode, seat]);
  useEffect(() => {
    if (!tools || !box.current || round.length === 0) return;
    let cancelled = false, made: RoundStage | null = null;
    const host = box.current;
    void import("@/components/courseKit/roundStage").then(({ startRoundStage }) => {
      if (cancelled) return;
      made = startRoundStage({ tools, host, round, view: wanted.current.mode, seat: wanted.current.seat, onProgress: (next) => { if (!cancelled) setProgress(next); } });
      stage.current = made;
      // The phone simulator with Follow on: straight to the newest hole, playing.
      if (following.current) { made.goToHole(round.length - 1); made.play(); }
    }).catch((error) => console.error("Play a Round failed to start", error));
    return () => { cancelled = true; made?.dispose(); if (stage.current === made) stage.current = null; setProgress(null); };
  }, [tools, round]);

  // The course follows the round: people near the hole being played, its crossings closed while a shot is in the air,
  // nothing in the way of the player's view, and the player's moment on every video leaderboard.
  const holeNumber = hole?.number ?? null, phase = progress?.phase ?? null, shotIndex = progress?.shotIndex ?? 0;
  useEffect(() => { if (holeNumber !== null) engine?.tournamentEdit.focusHole(holeNumber); }, [engine, holeNumber]);
  const inTheAir = phase === "fly" && !!info && !info.putt;
  useEffect(() => {
    engine?.tournamentEdit.inPlay(holeNumber !== null && inTheAir ? [holeNumber] : []);
    return () => engine?.tournamentEdit.inPlay([]);
  }, [engine, holeNumber, inTheAir]);
  useEffect(() => {
    const from = played && mode === "traditional" ? shotStart(played, shotIndex).point : null;
    engine?.tournamentEdit.seeThrough(from ? [from.lng, from.lat] : null);
    return () => engine?.tournamentEdit.seeThrough(null);
  }, [engine, played, shotIndex, mode]);
  useEffect(() => {
    if (!engine || !played || !hole) return;
    const done = phase === "rest" || phase === "done";
    engine.tournamentEdit.boardShows({ kind: "player", name: player, today: toPar, total: toPar, position: "T4", moment: roundMoment(played, hole.par, shotIndex, done ? "after" : "before") });
  }, [engine, played, hole, shotIndex, phase, toPar, player]);
  useEffect(() => () => engine?.tournamentEdit.boardShows(null), [engine]);

  // A new seat (another stand, or the round moved to another hole) while sitting in the grandstands.
  useEffect(() => { if (mode === "stand" && seat) stage.current?.setView("stand", seat); }, [mode, seat]);
  // Picking a hole on the page's own strip jumps the round there (not on the first render).
  const firstHole = useRef(true);
  useEffect(() => {
    if (firstHole.current) { firstHole.current = false; return; }
    const index = holes.findIndex((h) => h?.number === pageHole.number);
    if (index >= 0) stage.current?.goToHole(index);
  }, [pageHole.number, holes]);

  const pick = (next: TeeBallView, index = standAt) => {
    setMode(next); setStandIndex(index);
    if (next !== "stand") stage.current?.setView(next, null);
  };
  const ready = progress !== null, playing = !!progress?.playing, piece = stands[standAt];
  if (courseHoles.length === 0) return <section className={c.editor} aria-label="Play a Round"><p className={c.note}>No hole on this course has a hole line yet, so there is nowhere to play the shots. Draw them on the Map tab.</p></section>;
  return <section className={c.editor} aria-label="Play a Round">
    <div className={g.bar}>
      <h3>Play a Round</h3>
      <button type="button" disabled={!ready} onClick={() => playing ? stage.current?.pause() : stage.current?.play()}>{playing ? "Pause" : progress?.phase === "done" ? "Play again" : "Play"}</button>
      <button type="button" className={g.quiet} disabled={!ready} onClick={() => stage.current?.previous()}>Previous shot</button>
      <button type="button" className={g.quiet} disabled={!ready} onClick={() => stage.current?.next()}>Next shot</button>
      <span className={g.speeds} role="group" aria-label="Speed">
        {SPEEDS.map((times) => <button key={times} type="button" className={g.quiet} aria-pressed={speed === times} onClick={() => { setSpeed(times); stage.current?.setSpeed(times); }}>{times}x</button>)}
      </span>
      <button type="button" className={g.quiet} aria-pressed={slopes} onClick={() => setSlopes((on) => !on)}>Slopes {slopes ? "on" : "off"}</button>
      <span className={g.sample}>{source === "sample" ? "Sample data" : "Phone simulator"}</span>
    </div>
    <div className={g.views} role="group" aria-label="Round">
      <b className={g.rowName}>Round</b>
      <button type="button" aria-pressed={source === "sample"} onClick={() => setSource("sample")}>Sample round</button>
      <button type="button" aria-pressed={source === "sim"} onClick={() => setSource("sim")}>Phone simulator</button>
      {source === "sim" && <>
        <button type="button" aria-pressed={follow} onClick={() => setFollow((on) => !on)}>Follow {follow ? "on" : "off"}</button>
        {!sim.looking && sim.note && <button type="button" onClick={() => { setSim((now) => ({ ...now, note: null })); setLookAgain((n) => n + 1); }}>Look again</button>}
        <span className={g.simNote} role="status">{sim.note ?? (round.length === 0 ? "Waiting for a hole from your phone." : `${round.length === 1 ? "1 hole" : `${round.length} holes`} received.`)}</span>
      </>}
    </div>
    {source === "sim" && round.length === 0 && <p className={c.note}>Nothing from the phone yet. In the app: Building blocks, Simulators, GPS Scoring simulator. Set Course to {view.name}, turn on <b>Send to the 3D course</b>, then set a tee and a pin, drop the shots and press Submit Hole. It shows up here within a few seconds.</p>}
    <div className={g.views} role="group" aria-label="View">
      {TEE_BALL_VIEWS.map((v) => <button key={v.key} type="button" aria-pressed={mode === v.key} disabled={!ready} onClick={() => pick(v.key)}>{VIEW_LABELS[v.key]}</button>)}
      {mode === "stand" && stands.length > 0 && <span className={g.standPick}>
        <button type="button" aria-label="Previous grandstand" disabled={stands.length < 2} onClick={() => pick("stand", standAt - 1)}>←</button>
        <b>Stand {standAt + 1} of {stands.length}, {piece ? STAND_KINDS[piece.stand.type] : ""}</b>
        <button type="button" aria-label="Next grandstand" disabled={stands.length < 2} onClick={() => pick("stand", standAt + 1)}>→</button>
      </span>}
    </div>
    {mode === "stand" && stands.length === 0 && <p className={c.note}>No grandstand is saved near hole {hole?.number} yet, so this hole is shown from where the view already is. Place stands in the 3D tab (Build) and set what they watch.</p>}
    <div className={g.stageBox} ref={box}>
      <SceneryStage folder={folder} view={view} hole={courseHoles[0].number} tournament={tournament} onStage={setEngine} onTools={setTools} />
      {hole && info && (() => {
        // The player card (owner 2026-12-20, from a TV broadcast card): hole box, name with a pip for every shot of the
        // hole, position and score; then the shot, club and distance; then what the shot is for and how far through the round.
        const thru = holeIndex + (holedNow ? 1 : 0), yards = Math.round(partLengths(hole.line).reduce((a, b) => a + b, 0) / .9144);
        const moment = roundMoment(played, hole.par, progress?.shotIndex ?? 0, holedNow ? "after" : "before");
        return <div className={g.playerCard} data-look={saved?.theme === "maroonMasters" ? "maroon" : "balata"} role="status" aria-live="off">
          <div className={g.cardTop}>
            <div className={g.cardHole}><b>{hole.number}</b><span>P{hole.par} {yards}</span></div>
            <div className={g.cardName}>
              <strong>{player.split(" ").slice(-1)[0]}</strong>
              <ol aria-label={`Shot ${info.shot} of ${played.shots.length}`}>{played.shots.map((_, i) => <li key={i} data-now={i === info.shot - 1} data-done={i < info.shot - 1 || holedNow}>{i + 1}</li>)}</ol>
            </div>
            <div className={g.cardScore}><span>T4</span><b>{golfScore(toPar)}</b></div>
          </div>
          <div className={g.cardShot}>
            <span>{info.shot === 1 && !info.putt ? "Tee shot" : `Shot ${info.shot}`}</span>
            <span>{info.club}</span>
            <span>{info.distance} {info.unit === "ft" ? (info.distance === 1 ? "foot" : "feet") : "yards"}</span>
          </div>
          <div className={g.cardFoot}>
            <span>{info.putt || holedNow ? `${moment[0]}${holedNow ? `, ${moment[1].toLowerCase()}` : ""}` : `${Math.round(distanceMeters(shotStart(played, progress?.shotIndex ?? 0).point, played.pin) / .9144)} yards to the pin`}</span>
            <span>{thru === 0 ? "Starting" : `Thru ${thru}`}</span>
            <i style={{ width: `${(thru / Math.max(1, holes.length)) * 100}%` }} />
          </div>
        </div>;
      })()}
    </div>
    <p className={c.hint}>One player&apos;s round, shot by shot: a white tracer for each shot, putts that roll in, then on to the next tee. Pick a hole above to jump to its tee shot. The video leaderboards on the course show the player&apos;s moment, and people wait at a hole&apos;s crossings while a shot is in the air. Paused, drag to look around and scroll to move in.</p>
  </section>;
}
