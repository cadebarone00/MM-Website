"use client";

import { useEffect, useRef, useState } from "react";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { CameraMode, CourseRenderer } from "./renderer";
import styles from "./courseKit.module.css";

/** Drop-in HQ adapter: no fetching, auth, mutations, or ownership of CourseView. */
export function CourseScene({ view, hole }: { view: CourseView; hole: number }) {
  const host=useRef<HTMLDivElement>(null),engine=useRef<CourseRenderer|null>(null),holeRef=useRef(hole);
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[mode,setMode]=useState<CameraMode>("orbit");
  useEffect(()=>{holeRef.current=hole;engine.current?.setHole(hole);},[hole]);
  useEffect(()=>{
    let cancelled=false;
    import("./renderer").then(({createCourseRenderer})=>{
      if(cancelled||!host.current)return;
      engine.current=createCourseRenderer(host.current,view,holeRef.current,()=>{setFailed(true);setReady(false);});
      setReady(true);setFailed(false);
    }).catch((error:unknown)=>{if(!cancelled){console.error("Course Kit initialization failed",error);setFailed(true);setReady(false);}});
    return()=>{cancelled=true;engine.current?.dispose();engine.current=null;};
  },[view]);
  const h=view.holes.find(h=>h.number===hole),yards=h?.tees.find(t=>t.yardage)?.yardage;
  const osm=view.showsOsm||view.holes.some(h=>h.features.some(f=>f.source==="osm"));
  return <section className={styles.scene} aria-label={`${view.name}, hole ${hole}, interactive 3D course`}>
    <div className={styles.canvas} ref={host} data-testid="course-canvas" aria-label="Drag to rotate. Scroll or pinch to zoom." />
    <div className={styles.shade}/>
    <div className={styles.holeInfo}><span className={styles.eyebrow}>{view.city??"COURSE COLLECTION"}{view.state?` · ${view.state}`:""}</span><h2>Hole {String(hole).padStart(2,"0")}</h2><p>{view.name}</p><div className={styles.numbers}><span><b>{h?.par??"—"}</b> PAR</span><span><b>{yards??"—"}</b> YARDS</span></div></div>
    {!ready&&!failed&&<div role="status" className={styles.message}>Preparing the course…</div>}
    {failed&&<div role="alert" className={styles.message}>3D is unavailable. Enable WebGL in your browser, then reload.</div>}
    <div className={styles.controls}>
      <div className={styles.hint}>DESERT COLLECTION <span>Fan palms · Date palms · Desert trees</span></div>
      <nav aria-label="Course camera">
        {([["tee","Tee view"],["green","Green"],["overhead","Overhead"],["orbit","Orbit"],["trees","Vegetation"]] as [CameraMode,string][]).map(([id,label])=><button key={id} disabled={!ready||failed} aria-pressed={mode===id} onClick={()=>{setMode(id);engine.current?.camera(id);}}>{label}</button>)}
      </nav>
      <div className={styles.credit}><span>DRAG TO EXPLORE <i>·</i> SCROLL TO GET CLOSER</span>{osm&&<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a>}</div>
    </div>
  </section>;
}
