"use client";

import { useCallback, useEffect, useState, type ReactElement } from "react";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { loadOfficialModel, type OfficialModel } from "@/lib/courseKit/officialModel";
import { loadTerrain, type TerrainTile } from "@/lib/courseKit/terrain";
import type { SetupInput, TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import type { SponsorArt } from "@/lib/courseKit/sponsors";
import { TournamentStudio } from "@/components/courseKit/TournamentStudio";
import { courseApi } from "./courseApi";
import c from "./coursePage.module.css";
import { Hole3dPreview } from "./Hole3dPreview";
import { tabButtons, tabHint, type ButtonId } from "./kit3dTabView";

/**
 * The course's tournament layout as the 3D tab needs it: what is saved, whether saving is set up, any unsaved edits,
 * and the sponsor list (HQ → Sponsors) the pieces can show.
 */
export interface TournamentState { saved: TournamentSetup | null; setUp: boolean; draft: TournamentSetup | null; sponsors: SponsorArt[] }

/**
 * The 3D tab. Each course has one official 3D model: the enhanced 3D (the one players see in the app) when the course is on
 * the website's list, otherwise the Balata course kit drawn from everything saved, on real ground where we have it. Either
 * way it carries the Tournament Builder (grandstands and other pieces placed by hand). Only the kit has an old view and a New 3D button.
 */
export function Kit3dTab({ view, hole, onNew3d, onEdit, tournament, onTournamentSaved, onTournamentDraft }: {
  view: CourseView; hole: HoleView; onNew3d: () => void; onEdit: () => void;
  tournament: TournamentState; onTournamentSaved: (saved: TournamentSetup) => void; onTournamentDraft: (draft: TournamentSetup | null) => void;
}) {
  const saveTournament = useCallback(async (input: SetupInput) => {
    const { tournament: stored } = await courseApi<{ tournament: TournamentSetup }>(`/${view.id}/tournament`, { method: "PUT", body: input });
    onTournamentSaved(stored);
    return stored;
  }, [view.id, onTournamentSaved]);
  const [puttTest, setPuttTest] = useState(false), [puttReplay, setPuttReplay] = useState(0), [shapes, setShapes] = useState(false);
  const [old, setOld] = useState(false), [realGround, setRealGround] = useState(true), [loaded, setLoaded] = useState<{ courseId: string; tile: TerrainTile | null } | null>(null);
  // The course's one official model, kept with the course it answers for so a stale answer for another course is never shown. null model = could not be loaded.
  const [answer, setAnswer] = useState<{ courseId: string; model: OfficialModel | null } | null>(null), [attempt, setAttempt] = useState(0);
  const [goOverview, setGoOverview] = useState<(() => void) | null>(null);
  const onOverview = useCallback((go: (() => void) | null) => setGoOverview(() => go), []);
  // A different course starts with these off. This relies on the loading render that comes before any model for the new course is shown (answer is for the old course until then).
  useEffect(() => { setPuttTest(false); setShapes(false); setOld(false); setGoOverview(null); }, [view.id]);
  useEffect(() => {
    let cancelled = false;
    void loadOfficialModel(view.id).then((model) => { if (!cancelled) setAnswer({ courseId: view.id, model }); });
    return () => { cancelled = true; };
  }, [view.id, attempt]);
  const answered = answer?.courseId === view.id, model = answered ? answer!.model : null, isKit = model?.kind === "kit";
  // The ground belongs to the course kit; the enhanced 3D has its own, so a top-tier course never fetches the kit's tile.
  useEffect(() => {
    if (!isKit) return;
    let cancelled = false;
    void loadTerrain(view.id).then((tile) => { if (!cancelled) setLoaded({ courseId: view.id, tile }); });
    return () => { cancelled = true; };
  }, [view.id, isKit]);
  /** Wait for the ground before building, so the scene is built once and not flat first, then again. */
  const waiting = loaded?.courseId !== view.id, tile = waiting ? null : loaded!.tile;

  if (!answered) return <div className={c.editor}><div className={c.kitBox}><p className={c.note} role="status">Loading the course…</p></div></div>;
  // A list that cannot be read never falls back to the course kit: that would show a second model for the course.
  if (!model) return <div className={c.editor}>
    <div className={c.kitBox} role="alert">
      <p className={c.note}>The enhanced 3D for this course could not be loaded</p>
      <button className={c.toolButton} onClick={() => { setAnswer(null); setAttempt((n) => n + 1); }}>Try Again</button>
    </div>
  </div>;
  // Both toolbars are drawn from tabButtons' list, so the tested order and the shipped order are the same thing.
  const buttons: Record<ButtonId, ReactElement> = {
    realGround: <button key="realGround" className={c.toolButton} aria-pressed={realGround} onClick={() => setRealGround((on) => !on)}>Real ground {realGround ? "on" : "off"}</button>,
    puttTest: <button key="puttTest" className={c.toolButton} aria-pressed={puttTest} onClick={() => setPuttTest((on) => !on)}>Putt test {puttTest ? "on" : "off"}</button>,
    again: <button key="again" className={c.toolButton} onClick={() => setPuttReplay((n) => n + 1)}>Again</button>,
    shapes: <button key="shapes" className={c.toolButton} aria-pressed={shapes} onClick={() => setShapes((on) => !on)}>Show drawn shapes {shapes ? "on" : "off"}</button>,
    wholeCourse: <button key="wholeCourse" className={c.toolButton} disabled={!goOverview} onClick={() => goOverview?.()}>Whole course</button>,
    oldView: <button key="oldView" className={c.toolButton} onClick={() => setOld(true)}>Old view</button>,
    backToMap: <button key="backToMap" className={c.toolButton} onClick={onEdit}>Back to the map</button>,
    new3d: <button key="new3d" className={c.new3d} onClick={onNew3d}>New 3D</button>,
  };
  const toolbar = <div className={c.toolbar} role="toolbar" aria-label="3D view">{tabButtons(model, { puttTest, hasTile: !!tile }).map((id) => buttons[id])}</div>;
  if (model.kind === "scenery") return <div className={c.editor}>
    {toolbar}
    <p className={c.hint}>{tabHint(model, { puttTest, setUp: tournament.setUp })}</p>
    <TournamentStudio view={view} hole={hole.number} model={model} showShapes={shapes} onOverview={onOverview} puttTest={puttTest} puttReplay={puttReplay}
      saved={tournament.saved} resume={tournament.draft} onDraft={onTournamentDraft} save={saveTournament} sponsors={tournament.sponsors} />
  </div>;

  // The course kit: today's tab.
  if (old) return <>
    <div className={c.toolbar} role="toolbar" aria-label="3D view"><button className={c.toolButton} onClick={() => setOld(false)}>Back to the Balata 3D view</button></div>
    <Hole3dPreview view={view} hole={hole} onNew3d={onNew3d} onEdit={onEdit} />
  </>;
  const ground = tile ? "The hole you pick is shown on real measured ground (US government laser survey), with the real aerial photo around the course. Turn Real ground off to compare with flat." : waiting ? "Loading the ground." : "This course is flat for now: no measured ground has been added yet.";
  return <div className={c.editor}>
    {toolbar}
    <p className={c.hint}>{tabHint(model, { puttTest, setUp: tournament.setUp, ground })}</p>
    {waiting ? <div className={c.kitBox}><p className={c.note} role="status">Loading the ground…</p></div>
      : <TournamentStudio view={view} hole={hole.number} model={{ kind: "kit" }} terrain={realGround && tile ? tile : undefined} puttTest={puttTest} puttReplay={puttReplay}
          saved={tournament.saved} resume={tournament.draft} onDraft={onTournamentDraft} save={saveTournament} sponsors={tournament.sponsors} />}
  </div>;
}
