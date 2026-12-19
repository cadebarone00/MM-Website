"use client";

import { useEffect, useMemo, useState } from "react";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { CourseScene } from "./CourseScene";
import styles from "./courseKit.module.css";
import {suggestTournamentLayout,type TournamentOptions} from "@/lib/courseKit/tournament";
import {loadTerrain,type TerrainTile} from "@/lib/courseKit/terrain";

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
