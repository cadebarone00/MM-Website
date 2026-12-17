"use client";

import { useEffect, useRef, useState } from "react";
import type { StyleScene } from "./scene";
import styles from "./style.module.css";

export function PebbleStyle() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<StyleScene | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [view, setView] = useState("signature");
  const [light, setLight] = useState("golden");
  const [playing, setPlaying] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [distance, setDistance] = useState(242);

  useEffect(() => {
    let stopped = false;
    import("./scene").then(({ createStyleScene }) => {
      if (stopped || !host.current) return;
      scene.current = createStyleScene(host.current, {
        onShotEnd: () => setPlaying(false),
        onPlace: (yards) => { setDistance(yards); setPlacing(false); },
        onError: () => setError(true),
      });
      setReady(true);
    }).catch(() => { if (!stopped) setError(true); });
    return () => { stopped = true; scene.current?.dispose(); scene.current = null; };
  }, []);

  function changeView(next: string) {
    setView(next);
    scene.current?.view(next);
  }

  return <main className={styles.page}>
    <div ref={host} className={styles.canvas} aria-label="Interactive Pebble Beach 18. Drag to orbit, pinch or scroll to zoom." />
    <header className={styles.header}>
      <a className={styles.brand} href="/dev/hole-3d" aria-label="Open original hole proof">b<span>balata</span></a>
      <div className={styles.edition}>THE COURSE COLLECTION <span>01 / PEBBLE BEACH</span></div>
      <span className={styles.location}>36°34′ N &nbsp; 121°56′ W</span>
    </header>
    <section className={styles.title}>
      <div className={styles.eyebrow}><span /> PACIFIC COAST, CALIFORNIA</div>
      <h1>The finishing hole.</h1>
      <p>Pebble Beach Golf Links <span>—</span> No. 18</p>
      <div className={styles.stats}><div><b>18</b><span>HOLE</span></div><div><b>5</b><span>PAR</span></div><div><b>538</b><span>YARDS</span></div></div>
    </section>
    <aside className={styles.lighting} aria-label="Lighting">
      <span>LIGHT & ATMOSPHERE</span>
      <div>{[["golden", "Golden hour"], ["day", "Coastal daylight"]].map(([id, name]) => <button key={id} disabled={!ready} aria-pressed={light === id} onClick={() => { setLight(id); scene.current?.light(id); }}>{name}</button>)}</div>
    </aside>
    {!ready && !error && <div className={styles.status} role="status">Preparing the coast…</div>}
    {error && <div className={styles.status} role="alert">The 3D scene could not start. Enable WebGL and reload this page.</div>}
    <footer className={styles.footer}>
      <div className={styles.shot}><span className={styles.shotNumber}>01</span><div><small>{placing ? "CHOOSE YOUR LANDING" : "TEE SHOT"}</small><strong>{placing ? "Tap the fairway" : `${distance} yards`} <span>{placing ? "" : "· Driver"}</span></strong></div>
        <button className={styles.play} disabled={!ready || playing || placing} onClick={() => { setPlaying(true); scene.current?.replay(); }} aria-label="Replay shot">{playing ? "Flying…" : "↗ Replay shot"}</button>
      </div>
      <nav className={styles.views} aria-label="Camera views">
        {[["signature", "Signature"], ["tree", "The cypress"], ["green", "Greenside"], ["above", "Overhead"]].map(([id, name]) => <button disabled={!ready} key={id} aria-pressed={view === id} onClick={() => changeView(id)}>{name}</button>)}
        <button disabled={!ready || playing} aria-pressed={placing} onClick={() => { const next = !placing; setPlacing(next); scene.current?.place(next); if (next) changeView("above"); }}>{placing ? "Cancel placement" : "+ Place a shot"}</button>
      </nav>
      <div className={styles.bottom}><span>DRAG TO EXPLORE <i>·</i> SCROLL TO GET CLOSER</span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Course geometry © OpenStreetMap contributors · ODbL</a></div>
    </footer>
  </main>;
}
