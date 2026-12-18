"use client";

import { useState } from "react";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { CourseScene } from "./CourseScene";
import styles from "./courseKit.module.css";

export function CourseKitDemo({ view }: { view: CourseView }) {
  const [hole,setHole]=useState(view.holes[0]?.number??1);
  return <main className={styles.demo}>
    <header className={styles.header}><a href="/dev/hole-style" className={styles.brand}>b<span>balata</span></a><div className={styles.collection}>THE COURSE COLLECTION<span>MISSION HILLS · PETE DYE</span></div><label className={styles.picker}>HOLE<select aria-label="Hole" value={hole} onChange={e=>setHole(Number(e.target.value))}>{view.holes.map(h=><option key={h.number} value={h.number}>{String(h.number).padStart(2,"0")}</option>)}</select></label></header>
    <CourseScene view={view} hole={hole}/>
  </main>;
}
