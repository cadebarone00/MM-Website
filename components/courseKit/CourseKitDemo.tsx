"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {loadOfficialModel,type OfficialModel} from "@/lib/courseKit/officialModel";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { CourseScene } from "./CourseScene";
import styles from "./courseKit.module.css";
import {suggestTournamentLayout,type TournamentOptions} from "@/lib/courseKit/tournament";
import {loadTerrain,type TerrainTile} from "@/lib/courseKit/terrain";
import {parseSetupInput,type SetupInput,type TournamentSetup} from "@/lib/courseKit/tournamentSetup";
import type {SponsorArt} from "@/lib/courseKit/sponsors";
import {TournamentStudio} from "./TournamentStudio";
import studio from "./tournamentStudio.module.css";

export function CourseKitDemo({ view, realGround: allowGround = false }: { view: CourseView; realGround?: boolean }) {
  const [terrain,setTerrain]=useState<TerrainTile|null>(null);
  useEffect(()=>{let cancelled=false;if(allowGround)void loadTerrain(view.id).then(t=>{if(!cancelled)setTerrain(t);});return()=>{cancelled=true;};},[allowGround,view.id]);
  const [hole,setHole]=useState(view.holes[0]?.number??1);
  const [realGround,setRealGround]=useState(true);
  const [enabled,setEnabled]=useState(false),[theme,setTheme]=useState<"balata"|"maroonMasters">("balata");
  const tournament=useMemo<TournamentOptions|undefined>(()=>enabled?{theme,structures:suggestTournamentLayout(view,hole)}:undefined,[enabled,theme,view,hole]);
  return <main className={styles.demo}>
    <header className={styles.header}><a href="/dev/hole-style" className={styles.brand}>b<span>balata</span></a><div className={styles.collection}>THE COURSE COLLECTION<span>MISSION HILLS · PETE DYE</span></div><label className={styles.picker}>HOLE<select aria-label="Hole" value={hole} onChange={e=>setHole(Number(e.target.value))}>{view.holes.map(h=><option key={h.number} value={h.number}>{String(h.number).padStart(2,"0")}</option>)}</select></label></header>
    <div className={styles.tournamentControls}>{terrain&&<button role="switch" aria-checked={realGround} onClick={()=>setRealGround(on=>!on)}>Real ground <span>{realGround?"On":"Off"}</span></button>}<button role="switch" aria-checked={enabled} onClick={()=>setEnabled(on=>!on)}>Tournament <span>{enabled?"On":"Off"}</span></button>{enabled&&<select aria-label="Tournament theme" value={theme} onChange={e=>setTheme(e.target.value as typeof theme)}><option value="balata">Balata</option><option value="maroonMasters">The Maroon Masters</option></select>}</div>
    <CourseScene view={view} hole={hole} tournament={tournament} terrain={realGround&&terrain?terrain:undefined}/>
  </main>;
}

/**
 * Two made-up sponsors for trying sponsor spots without HQ: a wide wordmark on a see-through background and a roughly
 * square mark, both original placeholder pictures in public/dev/sponsors/.
 */
const SAMPLE_SPONSORS:SponsorArt[]=[
  {id:"0d5e7a10-5a4c-4c8e-9b1a-5a3b1e000001",name:"Sample Lager",artUrl:"/dev/sponsors/sample-lager.png",artWidth:1200,artHeight:300,panelColor:"#13233f"},
  {id:"0d5e7a10-5a4c-4c8e-9b1a-5a3b1e000002",name:"Sample Mark",artUrl:"/dev/sponsors/sample-mark.png",artWidth:560,artHeight:520,panelColor:"#ffffff"},
];

/**
 * The Tournament Builder on the dev course (/dev/course-kit?build=1), for trying it without signing in to HQ.
 * Layouts are kept in this browser only, with the same checks the server runs. Sponsors: the built-in choices plus the
 * two samples above.
 */
export function TournamentBuilderDemo({ view, forceKit = false }: { view: CourseView; forceKit?: boolean }) {
  const key=`tournament-setup:${view.id}`;
  const [terrain,setTerrain]=useState<TerrainTile|null>(null),[realGround,setRealGround]=useState(true);
  const [hole,setHole]=useState(view.holes[0]?.number??1);
  const [loaded,setLoaded]=useState<{saved:TournamentSetup|null}|null>(null);
  // The course's one official model, as HQ finds it (?model=kit forces the course kit, on this dev page only). undefined = still loading, null = could not be loaded.
  const [model,setModel]=useState<OfficialModel|null|undefined>(undefined),[attempt,setAttempt]=useState(0);
  const [puttTest,setPuttTest]=useState(false),[puttReplay,setPuttReplay]=useState(0),[shapes,setShapes]=useState(false);
  const [goOverview,setGoOverview]=useState<(()=>void)|null>(null);
  const onOverview=useCallback((go:(()=>void)|null)=>setGoOverview(()=>go),[]);
  useEffect(()=>{
    let cancelled=false;setModel(undefined);
    if(forceKit)setModel({kind:"kit"});else void loadOfficialModel(view.id).then(m=>{if(!cancelled)setModel(m);});
    return()=>{cancelled=true;};
  },[view.id,forceKit,attempt]);
  // The ground (course kit only: the enhanced 3D has its own) and the saved layout arrive together, so the 3D view is built once.
  useEffect(()=>{
    if(!model)return;
    let cancelled=false;
    const readSaved=()=>{let saved:TournamentSetup|null=null;try{const text=window.localStorage.getItem(key);if(text)saved=JSON.parse(text) as TournamentSetup;}catch{saved=null;}return saved;};
    if(model.kind==="scenery"){setTerrain(null);setLoaded({saved:readSaved()});return;}
    void loadTerrain(view.id).then(t=>{if(!cancelled){setTerrain(t);setLoaded({saved:readSaved()});}});
    return()=>{cancelled=true;};
  },[model,view.id,key]);
  const save=useMemo(()=>async(input:SetupInput)=>{
    const {expectedVersion,...layout}=parseSetupInput(input);
    let current=0;try{current=(JSON.parse(window.localStorage.getItem(key)??"null") as TournamentSetup|null)?.version??0;}catch{current=0;}
    if(current!==expectedVersion)throw new Error("This layout changed. Reload.");
    const stored:TournamentSetup={...layout,version:current+1};window.localStorage.setItem(key,JSON.stringify(stored));
    return stored;
  },[key]);
  // A list that cannot be read never falls back to the course kit: that would show a second model for the course.
  if(model===null)return <main className={studio.demoPage}><div role="alert">The enhanced 3D for this course could not be loaded<div><button type="button" onClick={()=>{setLoaded(null);setAttempt(n=>n+1);}}>Try Again</button></div></div></main>;
  if(model===undefined||!loaded)return <main className={studio.demoPage}><p role="status">Loading the course…</p></main>;
  const top=model.kind==="scenery";
  return <main className={studio.demoPage}>
    <div className={studio.demoBar}>
      <h1>Tournament Builder, {view.name}</h1>
      {!top&&terrain&&<button aria-pressed={realGround} onClick={()=>setRealGround(on=>!on)}>Real ground {realGround?"on":"off"}</button>}
      <button aria-pressed={puttTest} onClick={()=>setPuttTest(on=>!on)}>Putt test {puttTest?"on":"off"}</button>
      {puttTest&&<button onClick={()=>setPuttReplay(n=>n+1)}>Again</button>}
      {top&&<button aria-pressed={shapes} onClick={()=>setShapes(on=>!on)}>Show drawn shapes {shapes?"on":"off"}</button>}
      {top&&<button disabled={!goOverview} onClick={()=>goOverview?.()}>Whole course</button>}
      <label>Hole <select aria-label="Hole" value={hole} onChange={e=>setHole(Number(e.target.value))}>{view.holes.map(h=><option key={h.number} value={h.number}>{h.number}</option>)}</select></label>
    </div>
    <TournamentStudio view={view} hole={hole} model={model} showShapes={shapes} onOverview={onOverview} terrain={!top&&realGround&&terrain?terrain:undefined} puttTest={puttTest} puttReplay={puttReplay} saved={loaded.saved} save={save} sponsors={SAMPLE_SPONSORS}/>
  </main>;
}
