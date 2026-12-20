"use client";

import { useCallback, useEffect, useState } from "react";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { loadTerrain, type TerrainTile } from "@/lib/courseKit/terrain";
import type { SetupInput, TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import type { SponsorArt } from "@/lib/courseKit/sponsors";
import { TournamentStudio } from "@/components/courseKit/TournamentStudio";
import { courseApi } from "./courseApi";
import c from "./coursePage.module.css";
import { Hole3dPreview } from "./Hole3dPreview";

/**
 * The course's tournament layout as the 3D tab needs it: what is saved, whether saving is set up, any unsaved edits,
 * and the sponsor list (HQ → Sponsors) the pieces can show.
 */
export interface TournamentState { saved: TournamentSetup | null; setUp: boolean; draft: TournamentSetup | null; sponsors: SponsorArt[] }

/**
 * The 3D tab: the Balata course kit drawn from everything saved, on real ground where we have it, with the Tournament
 * Builder (grandstands and other pieces placed by hand). The old view stays one click away.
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
  const [puttTest, setPuttTest] = useState(false), [puttReplay, setPuttReplay] = useState(0);
  const [old, setOld] = useState(false), [realGround, setRealGround] = useState(true), [loaded, setLoaded] = useState<{ courseId: string; tile: TerrainTile | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadTerrain(view.id).then((tile) => { if (!cancelled) setLoaded({ courseId: view.id, tile }); });
    return () => { cancelled = true; };
  }, [view.id]);
  /** Wait for the ground before building, so the scene is built once and not flat first, then again. */
  const waiting = loaded?.courseId !== view.id, tile = waiting ? null : loaded!.tile;
  if (old) return <>
    <div className={c.toolbar} role="toolbar" aria-label="3D view"><button className={c.toolButton} onClick={() => setOld(false)}>Back to the Balata 3D view</button></div>
    <Hole3dPreview view={view} hole={hole} onNew3d={onNew3d} onEdit={onEdit} />
  </>;
  return <div className={c.editor}>
    <div className={c.toolbar} role="toolbar" aria-label="3D view">
      {tile && <button className={c.toolButton} aria-pressed={realGround} onClick={() => setRealGround((on) => !on)}>Real ground {realGround ? "on" : "off"}</button>}
      <button className={c.toolButton} aria-pressed={puttTest} onClick={() => setPuttTest((on) => !on)}>Putt test {puttTest ? "on" : "off"}</button>
      {puttTest && <button className={c.toolButton} onClick={() => setPuttReplay((n) => n + 1)}>Again</button>}
      <button className={c.toolButton} onClick={() => setOld(true)}>Old view</button>
      <button className={c.toolButton} onClick={onEdit}>Back to the map</button>
      <button className={c.new3d} onClick={onNew3d}>New 3D</button>
    </div>
    <p className={c.hint}>
      {tile ? "The hole you pick is shown on real measured ground (US government laser survey), with the real aerial photo around the course. Turn Real ground off to compare with flat." : waiting ? "Loading the ground." : "This course is flat for now: no measured ground has been added yet."}
      {" "}{puttTest ? "Putt test is on: click a spot on the green and a ball rolls from there into the cup. Dragging still looks around. Press Again to replay." : "Drag to look around, scroll to zoom. It takes a while to build. Press New 3D to rebuild it from everything saved since."}
      {" "}Press Build to place grandstands and other tournament pieces; the Tournament switch shows or hides them.
      {!tournament.setUp && " Run supabase/course_tournament_setups.sql before a layout can be saved."}
    </p>
    {waiting ? <div className={c.kitBox}><p className={c.note} role="status">Loading the ground…</p></div>
      : <TournamentStudio view={view} hole={hole.number} terrain={realGround && tile ? tile : undefined} puttTest={puttTest} puttReplay={puttReplay}
          saved={tournament.saved} resume={tournament.draft} onDraft={onTournamentDraft} save={saveTournament} sponsors={tournament.sponsors} />}
  </div>;
}
