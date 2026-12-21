"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { grandstandSpec, standFloorUp, standSeat } from "@/lib/courseKit/grandstands";
import { loadOfficialModel, type OfficialModel } from "@/lib/courseKit/officialModel";
import type { SponsorArt } from "@/lib/courseKit/sponsors";
import { sampleApproachShots, sampleTeeShots, SCORE_BANDS, TEE_BALL_VIEWS, type TeeBallView } from "@/lib/courseKit/teeBallGraph";
import type { TournamentOptions } from "@/lib/courseKit/tournament";
import { holeMarks, markedLine, pieceStructure, type SetupPiece, type TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import type { StageTools } from "@/components/dev/scenery/scene";
import { SceneryStage } from "@/components/courseKit/SceneryStage";
import type { TeeBallSeat, TeeBallStage, TeeBallState } from "@/components/courseKit/teeBallStage";
import type { CourseStage } from "@/components/courseKit/stageTools";
import { RoundGraph } from "./RoundGraph";
import hq from "../hq.module.css";
import c from "./coursePage.module.css";
import g from "./graphics.module.css";

/** The showroom's list. Each graphic says what it shows and what it is made from, so we can see how it is put together. */
const GRAPHICS = [
  {
    key: "tee-ball",
    name: "Tee Ball Graph",
    shows: "Every player's tee shot on one hole, all at once. Each ball lands where it was plotted, colored by the score that player made on the hole.",
    madeFrom: "Made from: each player's plotted tee shot, club and ball flight, and their score on the hole.",
  },
  {
    key: "green-dispersion",
    name: "Green Dispersion Graph",
    shows: "Where every player's approach shot finished, on and around the green, seen from the green view. Balls only, each colored by the score that player made on the hole.",
    madeFrom: "Made from: where each player's approach shot finished, and their score on the hole.",
  },
  {
    key: "play-round",
    name: "Play a Round",
    shows: "One player's whole round, shot by shot, in the 3D course: every tracer, every putt, tee to green to the next tee, from the player's view, the green, the side, free roam or a seat in the grandstands.",
    madeFrom: "Made from: every shot the player plotted in the round (where it started and finished), the club and ball flight, and the hole scores.",
  },
] as const;
type GraphicKey = (typeof GRAPHICS)[number]["key"];
const STAND_KINDS = { bleacher: "Bleacher", pavilion: "Pavilion", suite: "Suite", marquee: "Marquee stand", twoDeck: "Two-deck hospitality" } as const;

/**
 * The Graphics tab: a showroom of the graphics we can make on a course's enhanced 3D (owner 2026-12-20; rules in
 * project_specs.md). Players here are made up ("Sample data"); real trip shots take the same shape later. The course's
 * saved tournament layout (grandstands, leaderboards) is drawn too, and its grandstands are seats to watch from.
 */
export function GraphicsTab({ view, hole, saved = null, sponsors = NO_SPONSORS }: { view: CourseView; hole: HoleView; saved?: TournamentSetup | null; sponsors?: readonly SponsorArt[] }) {
  const [answer, setAnswer] = useState<{ courseId: string; model: OfficialModel | null } | null>(null);
  const [open, setOpen] = useState<GraphicKey | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadOfficialModel(view.id).then((model) => { if (!cancelled) setAnswer({ courseId: view.id, model }); });
    return () => { cancelled = true; };
  }, [view.id]);
  const model = answer?.courseId === view.id ? answer.model : undefined;

  if (model === undefined) return <div className={c.editor}><p className={c.note} role="status">Loading the course…</p></div>;
  if (model === null) return <div className={c.editor}><p className={c.note} role="alert">The enhanced 3D for this course could not be loaded</p></div>;
  if (model.kind !== "scenery") return <div className={c.editor}><p className={c.note}>Graphics play on a course&apos;s enhanced 3D, and this course does not have one yet.</p></div>;

  return <div className={g.room}>
    <p className={g.intro}>The showroom: every graphic we can make on this course. Open one to watch it on the hole picked above.</p>
    <div className={g.cards}>
      {GRAPHICS.map((graphic) => <article key={graphic.key} className={g.card} data-open={open === graphic.key}>
        <h3>{graphic.name}</h3>
        <p>{graphic.shows}</p>
        <small>{graphic.madeFrom}</small>
        <button type="button" aria-pressed={open === graphic.key} onClick={() => setOpen(open === graphic.key ? null : graphic.key)}>{open === graphic.key ? "Close" : "Open"}</button>
      </article>)}
    </div>
    {open === "play-round" && <RoundGraph view={view} pageHole={hole} folder={model.folder} saved={saved} sponsors={sponsors} />}
    {open && open !== "play-round" && <TeeBallGraph key={open} kind={open === "green-dispersion" ? "green" : "tee"} view={view} hole={hole} folder={model.folder} saved={saved} sponsors={sponsors} />}
  </div>;
}
const NO_SPONSORS: readonly SponsorArt[] = [];

/** One graphic playing on the hole: the Tee Ball Graph ("tee"), or the Green Dispersion Graph ("green": balls only, one view). */
function TeeBallGraph({ kind, view, hole, folder, saved, sponsors }: { kind: "tee" | "green"; view: CourseView; hole: HoleView; folder: string; saved: TournamentSetup | null; sponsors: readonly SponsorArt[] }) {
  const title = kind === "green" ? "Green Dispersion Graph" : "Tee Ball Graph";
  const box = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null), stage = useRef<TeeBallStage | null>(null);
  const [tools, setTools] = useState<StageTools | null>(null);
  const [engine, setEngine] = useState<CourseStage | null>(null);
  const [state, setState] = useState<TeeBallState | null>(null);
  // Slopes (the Green Dispersion Graph): the grid on the green that bends with the ground.
  const [slopes, setSlopes] = useState(false);
  useEffect(() => { engine?.tournamentEdit.greenSlopes(slopes); }, [engine, slopes]);
  // While the tee shots are in the air, shots are being hit on this hole: people wait at its crossings.
  useEffect(() => { engine?.tournamentEdit.inPlay(kind === "tee" && state === "playing" ? [hole.number] : []); }, [engine, kind, state, hole.number]);
  const [mode, setMode] = useState<TeeBallView>("traditional"), [standIndex, setStandIndex] = useState(0);
  // The hole's line, starting at the tee and ending at the pin set for it in the layout when there are any.
  const line = useMemo(() => {
    const feature = hole.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
    const drawn = feature?.geometry.type === "LineString" ? (feature.geometry.coordinates as [number, number][]) : [];
    return markedLine(drawn, holeMarks(saved?.pieces, hole.number));
  }, [hole, saved]);
  const shots = useMemo(() => (kind === "green" ? sampleApproachShots : sampleTeeShots)(line, hole.par, hole.number), [kind, line, hole.par, hole.number]);
  // The player's view starts right behind the tee: a grandstand placed there must not block it, so anything standing
  // between the camera and the tee is not drawn while the Traditional view is up (owner 2026-12-20).
  useEffect(() => {
    engine?.tournamentEdit.seeThrough(kind === "tee" && mode === "traditional" && line.length >= 2 ? line[0] : null);
    return () => engine?.tournamentEdit.seeThrough(null);
  }, [engine, kind, mode, line]);

  // The saved tournament layout, drawn around the graphic.
  const tournament = useMemo<TournamentOptions | undefined>(
    () => saved && saved.pieces.length > 0 ? { theme: saved.theme, structures: saved.pieces.map((p) => pieceStructure(p, saved.theme)), sponsors } : undefined,
    [saved, sponsors]);

  // The grandstands to watch from: the ones set to watch this hole, or, when none is, every stand within 450 m of the green.
  const stands = useMemo(() => {
    const all = (saved?.pieces ?? []).filter((p): p is SetupPiece & { stand: NonNullable<SetupPiece["stand"]> } => p.kind === "grandstand" && !!p.stand);
    const watching = all.filter((p) => p.views?.some((v) => v.hole === hole.number));
    if (watching.length > 0 || line.length < 2) return watching;
    const [glng, glat] = line[line.length - 1], meters = (Math.PI * 6371008.8) / 180, east = meters * Math.cos((glat * Math.PI) / 180);
    return all.filter((p) => Math.hypot((p.position[0] - glng) * east, (p.position[1] - glat) * meters) <= 450);
  }, [saved, hole.number, line]);
  const standAt = stands.length ? ((standIndex % stands.length) + stands.length) % stands.length : 0;
  /** The seat in the picked stand: eyes in the stand, looking at what it watches on this hole (or straight out its front). */
  const seat = useMemo<TeeBallSeat | null>(() => {
    const piece = stands[standAt];
    if (!tools || !piece || line.length < 2) return null;
    const [x, north] = tools.local(piece.position), turn = (piece.rotationDeg * Math.PI) / 180, where = standSeat(piece.stand);
    // A piece's front (its own +Z) points along (sin turn, cos turn) in the scene's x and z (z runs south).
    const ex = x + Math.sin(turn) * where.forward, ez = -north + Math.cos(turn) * where.forward;
    const eye = { x: ex, y: tools.groundAt(x, north) + standFloorUp(grandstandSpec(piece.stand), { x, z: -north }, turn, (sx, sz) => tools.groundAt(sx, -sz), piece.lift) + where.up, z: ez };
    const watches = piece.views?.find((v) => v.hole === hole.number)?.lookAt;
    const point = watches === "tee" ? line[0] : watches === "green" ? line[line.length - 1] : watches === "fairway" ? line[Math.floor((line.length - 1) / 2)] : null;
    if (!point) return { eye, lookAt: { x: ex + Math.sin(turn) * 100, y: eye.y - 12, z: ez + Math.cos(turn) * 100 } };
    const [tx, tn] = watches === "fairway" && line.length === 2 ? tools.local([(line[0][0] + line[1][0]) / 2, (line[0][1] + line[1][1]) / 2]) : tools.local(point);
    return { eye, lookAt: { x: tx, y: tools.groundAt(tx, tn) + 1, z: -tn } };
  }, [tools, stands, standAt, line, hole.number]);

  // What the stage should start with, read when it is (re)built; later changes go through setView below.
  const wanted = useRef<{ mode: TeeBallView; seat: TeeBallSeat | null }>({ mode, seat });
  useEffect(() => { wanted.current = { mode, seat }; }, [mode, seat]);
  useEffect(() => {
    if (!tools || !box.current || !overlay.current || line.length < 2) return;
    let cancelled = false, made: TeeBallStage | null = null;
    setState(null);
    const host = box.current, over = overlay.current;
    // three.js extras load only when a graphic is opened.
    void import("@/components/courseKit/teeBallStage").then(({ startTeeBallStage }) => {
      if (cancelled) return;
      made = startTeeBallStage({
        tools, host, overlay: over, tee: line[0], green: line[line.length - 1], par: hole.par, shots,
        classes: { mark: g.mark, tag: g.tag, name: g.name, arrow: g.arrow },
        graphic: kind,
        view: wanted.current.mode, seat: wanted.current.seat,
        onState: (next) => { if (!cancelled) setState(next); },
      });
      stage.current = made;
    }).catch((error) => console.error("Graphic failed to start", error));
    return () => { cancelled = true; made?.dispose(); if (stage.current === made) stage.current = null; };
  }, [tools, kind, line, hole.par, shots]);
  // Picking a view (or another stand) jumps to where that view starts.
  const pick = (next: TeeBallView, index = standAt) => {
    setMode(next); setStandIndex(index);
    const piece = stands.length ? stands[((index % stands.length) + stands.length) % stands.length] : null;
    // The seat for another stand is worked out on the next render; the effect below hands it over.
    if (next !== "stand" || !piece) stage.current?.setView(next, null);
  };
  useEffect(() => { if (mode === "stand" && seat) stage.current?.setView("stand", seat); }, [mode, seat]);

  const piece = stands[standAt];
  return <section className={c.editor} aria-label={title}>
    <div className={g.bar}>
      <h3>{title}, Hole {hole.number}</h3>
      <button type="button" disabled={state === null || state === "playing" || (mode === "stand" && !seat)} onClick={() => stage.current?.play()}>{state === "done" ? "Replay" : "Play"}</button>
      {kind === "green" && <button type="button" className={g.quiet} aria-pressed={slopes} onClick={() => setSlopes((on) => !on)}>Slopes {slopes ? "on" : "off"}</button>}
      <span className={g.sample}>Sample data</span>
    </div>
    {kind === "tee" && <div className={g.views} role="group" aria-label="View">
      {TEE_BALL_VIEWS.map((v) => <button key={v.key} type="button" aria-pressed={mode === v.key} disabled={state === null || state === "playing"} onClick={() => pick(v.key)}>{v.label}</button>)}
      {mode === "stand" && stands.length > 0 && <span className={g.standPick}>
        <button type="button" aria-label="Previous grandstand" disabled={stands.length < 2 || state === "playing"} onClick={() => pick("stand", standAt - 1)}>←</button>
        <b>Stand {standAt + 1} of {stands.length}, {piece ? STAND_KINDS[piece.stand.type] : ""}</b>
        <button type="button" aria-label="Next grandstand" disabled={stands.length < 2 || state === "playing"} onClick={() => pick("stand", standAt + 1)}>→</button>
      </span>}
    </div>}
    {kind === "tee" && mode === "stand" && stands.length === 0 && <p className={c.note}>No grandstand is saved near this hole yet. Place some in the 3D tab (Build), set what they watch, and press Save layout.</p>}
    {line.length < 2 ? <p className={c.note}>This hole has no hole line yet, so there is nowhere to fly the shots. Draw one on the Map tab.</p>
      : <div className={g.stageBox} ref={box}>
        <SceneryStage folder={folder} view={view} hole={hole.number} tournament={tournament} onStage={setEngine} onTools={setTools} />
        <div className={g.overlay} ref={overlay} />
        <ul className={g.legend} aria-label="Ball colors">
          {SCORE_BANDS.map((band) => <li key={band.band}><i style={{ background: band.color }} />{band.label}</li>)}
        </ul>
      </div>}
    {kind === "green" ? <p className={c.hint}>All {shots.length} approach shots, one ball each, where they finished on and around the green. Each ball takes the color of that player&apos;s score on the hole. Hover over a ball (or press it on a phone) for the player&apos;s name. A ball far from the green gets a pointer on the edge of the picture. When it settles, drag to look and scroll to move in.</p>
    : <p className={c.hint}>All {shots.length} tee shots fly together in white. Each ball lands where it was plotted and takes the color of that player&apos;s score on the hole. Hover over a ball (or press it on a phone) for the player&apos;s name. A ball out of view gets a pointer on the edge of the picture. In a grandstand you can only look around; in every other view, drag to look and scroll to move in once it settles.</p>}
  </section>;
}

/** The Graphics showroom on the dev course (/dev/course-kit?graphics=1), for trying it without signing in to HQ. It shows the layout the dev builder saved in this browser. */
export function GraphicsDemo({ view }: { view: CourseView }) {
  const [number, setNumber] = useState(18);
  const [saved, setSaved] = useState<TournamentSetup | null>(null);
  useEffect(() => {
    try { const text = window.localStorage.getItem(`tournament-setup:${view.id}`); setSaved(text ? JSON.parse(text) as TournamentSetup : null); } catch { setSaved(null); }
  }, [view.id]);
  const hole = view.holes.find((h) => h.number === number) ?? view.holes[0];
  return <main className={hq.look} style={{ padding: 16, minHeight: "100vh" }}>
    <label style={{ display: "inline-flex", gap: 8, alignItems: "center", marginBottom: 12 }}>Hole <select aria-label="Hole" value={hole.number} onChange={(e) => setNumber(Number(e.target.value))}>{view.holes.map((h) => <option key={h.number} value={h.number}>{h.number}</option>)}</select></label>
    <GraphicsTab view={view} hole={hole} saved={saved} />
  </main>;
}
