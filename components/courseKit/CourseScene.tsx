"use client";

import { useEffect, useRef, useState } from "react";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { CameraMode, CourseRenderer } from "./renderer";
import styles from "./courseKit.module.css";
import type {TournamentOptions} from "@/lib/courseKit/tournament";
import type {TerrainTile} from "@/lib/courseKit/terrain";

/** Drop-in HQ adapter: no fetching, auth, mutations, or ownership of CourseView. */
/** onRenderer hands the Tournament Builder the live 3D view (and null when it is torn down), so it can edit single pieces. */
export function CourseScene({ view, hole, tournament, terrain, puttTest = false, puttReplay = 0, onRenderer }: { view: CourseView; hole: number; tournament?:TournamentOptions; terrain?:TerrainTile; puttTest?:boolean; puttReplay?:number; onRenderer?:(renderer:CourseRenderer|null)=>void }) {
  const host=useRef<HTMLDivElement>(null),engine=useRef<CourseRenderer|null>(null),holeRef=useRef(hole),hand=useRef(onRenderer);
  useEffect(()=>{hand.current=onRenderer;},[onRenderer]);
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[mode,setMode]=useState<CameraMode>("orbit");
  const [tournamentError,setTournamentError]=useState(false);
  useEffect(()=>{holeRef.current=hole;engine.current?.setHole(hole);},[hole]);
  useEffect(()=>{
    let cancelled=false;
    import("./renderer").then(({createCourseRenderer})=>{
      if(cancelled||!host.current)return;
      engine.current=createCourseRenderer(host.current,view,holeRef.current,()=>{setFailed(true);setReady(false);},terrain);
      setReady(true);setFailed(false);hand.current?.(engine.current);
    }).catch((error:unknown)=>{if(!cancelled){console.error("Course Kit initialization failed",error);setFailed(true);setReady(false);}});
    return()=>{cancelled=true;hand.current?.(null);engine.current?.dispose();engine.current=null;setReady(false);};
  },[view,terrain]);
  useEffect(()=>{
    if(!ready||!engine.current)return;
    let cancelled=false;
    engine.current.setTournament(tournament).then(()=>{if(!cancelled)setTournamentError(false);}).catch(error=>{if(!cancelled){console.error("Tournament setup failed",error);setTournamentError(true);}});
    return()=>{cancelled=true;};
  },[ready,tournament,view]);
  useEffect(()=>{if(ready)engine.current?.setPuttTest(puttTest);},[ready,puttTest]);
  useEffect(()=>{if(ready&&puttReplay>0)engine.current?.replayPutt();},[ready,puttReplay]);
  const h=view.holes.find(h=>h.number===hole),yards=h?.tees.find(t=>t.yardage)?.yardage;
  const osm=view.showsOsm||view.holes.some(h=>h.features.some(f=>f.source==="osm"));
  return <section className={styles.scene} aria-label={`${view.name}, hole ${hole}, interactive 3D course`}>
    <div className={styles.canvas} ref={host} data-testid="course-canvas" aria-label="Drag to rotate. Scroll or pinch to zoom." />
    <div className={styles.shade}/>
    <div className={styles.holeInfo}><span className={styles.eyebrow}>{view.city??"COURSE COLLECTION"}{view.state?` · ${view.state}`:""}</span><h2>Hole {String(hole).padStart(2,"0")}</h2><p>{view.name}</p><div className={styles.numbers}><span><b>{h?.par??"—"}</b> PAR</span><span><b>{yards??"—"}</b> YARDS</span></div></div>
    {!ready&&!failed&&<div role="status" className={styles.message}>Preparing the course…</div>}
    {failed&&<div role="alert" className={styles.message}>3D is unavailable. Enable WebGL in your browser, then reload.</div>}
    {tournamentError&&<div role="alert" className={styles.message}>Tournament structures could not load. Turn Tournament off and on to retry.</div>}
    <div className={styles.controls}>
      <div className={styles.hint}>DESERT COLLECTION <span>Fan palms · Date palms · Desert trees</span></div>
      <nav aria-label="Course camera">
        {([["tee","Tee view"],["green","Green"],["overhead","Overhead"],["orbit","Orbit"],["trees","Vegetation"]] as [CameraMode,string][]).map(([id,label])=><button key={id} disabled={!ready||failed} aria-pressed={mode===id} onClick={()=>{setMode(id);engine.current?.camera(id);}}>{label}</button>)}
      </nav>
      <div className={styles.credit}><span>DRAG TO EXPLORE <i>·</i> SCROLL TO GET CLOSER</span><span>IMAGERY: USGS THE NATIONAL MAP</span>{osm&&<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a>}</div>
    </div>
  </section>;
}
