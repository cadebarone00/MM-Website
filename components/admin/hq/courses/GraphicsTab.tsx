"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { loadOfficialModel, type OfficialModel } from "@/lib/courseKit/officialModel";
import { sampleTeeShots, SCORE_BANDS } from "@/lib/courseKit/teeBallGraph";
import type { StageTools } from "@/components/dev/scenery/scene";
import { SceneryStage } from "@/components/courseKit/SceneryStage";
import type { TeeBallStage, TeeBallState } from "@/components/courseKit/teeBallStage";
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
] as const;
type GraphicKey = (typeof GRAPHICS)[number]["key"];

/**
 * The Graphics tab: a showroom of the graphics we can make on a course's enhanced 3D (owner 2026-12-20; rules in
 * project_specs.md). Players here are made up ("Sample data"); real trip shots take the same shape later.
 */
export function GraphicsTab({ view, hole }: { view: CourseView; hole: HoleView }) {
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
    {open === "tee-ball" && <TeeBallGraph view={view} hole={hole} folder={model.folder} />}
  </div>;
}

function TeeBallGraph({ view, hole, folder }: { view: CourseView; hole: HoleView; folder: string }) {
  const box = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null), stage = useRef<TeeBallStage | null>(null);
  const [tools, setTools] = useState<StageTools | null>(null);
  const [state, setState] = useState<TeeBallState | null>(null);
  const line = useMemo(() => {
    const feature = hole.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
    return feature?.geometry.type === "LineString" ? (feature.geometry.coordinates as [number, number][]) : [];
  }, [hole]);
  const shots = useMemo(() => sampleTeeShots(line, hole.par, hole.number), [line, hole.par, hole.number]);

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
        onState: (next) => { if (!cancelled) setState(next); },
      });
      stage.current = made;
    }).catch((error) => console.error("Tee Ball Graph failed to start", error));
    return () => { cancelled = true; made?.dispose(); if (stage.current === made) stage.current = null; };
  }, [tools, line, hole.par, shots]);

  return <section className={c.editor} aria-label="Tee Ball Graph">
    <div className={g.bar}>
      <h3>Tee Ball Graph, Hole {hole.number}</h3>
      <button type="button" disabled={state === null || state === "playing"} onClick={() => stage.current?.play()}>{state === "done" ? "Replay" : "Play"}</button>
      <span className={g.sample}>Sample data</span>
    </div>
    {line.length < 2 ? <p className={c.note}>This hole has no hole line yet, so there is nowhere to fly the shots. Draw one on the Map tab.</p>
      : <div className={g.stageBox} ref={box}>
        <SceneryStage folder={folder} view={view} hole={hole.number} onTools={setTools} />
        <div className={g.overlay} ref={overlay} />
        <ul className={g.legend} aria-label="Ball colors">
          {SCORE_BANDS.map((band) => <li key={band.band}><i style={{ background: band.color }} />{band.label}</li>)}
        </ul>
      </div>}
    <p className={c.hint}>All {shots.length} tee shots fly together in white. Each ball lands where it was plotted and takes the color of that player&apos;s score on the hole. Hover over a ball (or press it on a phone) for the player&apos;s name. A ball out of view gets a pointer on the edge of the picture. When it settles, drag to look around.</p>
  </section>;
}

/** The Graphics showroom on the dev course (/dev/course-kit?graphics=1), for trying it without signing in to HQ. */
export function GraphicsDemo({ view }: { view: CourseView }) {
  const [number, setNumber] = useState(18);
  const hole = view.holes.find((h) => h.number === number) ?? view.holes[0];
  return <main className={hq.look} style={{ padding: 16, minHeight: "100vh" }}>
    <label style={{ display: "inline-flex", gap: 8, alignItems: "center", marginBottom: 12 }}>Hole <select aria-label="Hole" value={hole.number} onChange={(e) => setNumber(Number(e.target.value))}>{view.holes.map((h) => <option key={h.number} value={h.number}>{h.number}</option>)}</select></label>
    <GraphicsTab view={view} hole={hole} />
  </main>;
}
