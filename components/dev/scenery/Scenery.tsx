"use client";

import { useEffect, useRef, useState } from "react";
import type { HoleInfo, SceneryData, TapInfo, TracedShapes } from "./scene";

/** 3D scenery demo page (owner 2026-12-18): real trees and buildings around one hole, from the USGS laser scan. */
const arrow = { width: 26, height: 26, borderRadius: 6, border: 0, background: "#ffffff22", color: "white", fontSize: 16, cursor: "pointer" } as const;

export function Scenery() {
  const host = useRef<HTMLDivElement>(null);
  const [counts, setCounts] = useState<{ buildings: number; trees: number; palms: number; shapes: number } | null>(null);
  const [shapesOn, setShapesOn] = useState(false);
  const toggle = useRef<((on: boolean) => void) | null>(null);
  const pick = useRef<((n: number) => HoleInfo | null) | null>(null);
  const [holes, setHoles] = useState<number[]>([]);
  const [info, setInfo] = useState<HoleInfo | null>(null);
  const [tap, setTap] = useState<TapInfo>(null);
  const [gemini, setGemini] = useState(0);
  const [geminiOn, setGeminiOn] = useState(true);
  const geminiToggle = useRef<((on: boolean) => void) | null>(null);
  const goTo = (n: number) => { setTap(null); setInfo(pick.current?.(n) ?? null); };
  useEffect(() => {
    let stop: (() => void) | undefined, gone = false;
    // ?course=dye shows the Pete Dye Challenge build; otherwise the Palm Desert demo hole.
    const dye = new URLSearchParams(window.location.search).get("course") === "dye";
    void Promise.all([import("./scene"), dye ? import("@/lib/dev/sceneryDye.json") : import("@/lib/dev/sceneryDemo.json"),
      dye ? import("@/lib/dev/sceneryDyeShapes.json") : Promise.resolve(null)]).then(([{ startScenery }, data, shapes]) => {
      if (gone || !host.current) return;
      const scene = startScenery(host.current, data.default as SceneryData, (shapes?.default ?? undefined) as TracedShapes | undefined);
      toggle.current = scene.showShapes;
      pick.current = scene.selectHole;
      geminiToggle.current = scene.showGemini;
      scene.onGemini(setGemini);
      scene.onTap(setTap);
      setHoles(scene.holes);
      // ?hole=7 opens that hole straight away.
      const start = Number(new URLSearchParams(window.location.search).get("hole"));
      if (scene.holes.includes(start)) setInfo(scene.selectHole(start));
      setCounts(scene.counts);
      stop = () => scene.dispose();
    });
    return () => { gone = true; stop?.(); };
  }, []);
  return <main style={{ position: "fixed", inset: 0, zIndex: 2147483000, background: "#bcd6ea" }}>
    <div ref={host} style={{ position: "absolute", inset: 0 }} />
    <div style={{ position: "absolute", left: 16, top: 16, padding: "10px 14px", borderRadius: 8, background: "#ffffffd9", font: "500 13px system-ui", color: "#17321f", lineHeight: 1.5 }}>
      <strong>Scenery Demo</strong><br />
      {counts ? `${counts.buildings} buildings, ${counts.trees} trees (${counts.palms} palms)${counts.shapes ? `, ${counts.shapes} course shapes` : ""}` : "Loading"}<br />
      {!!counts?.shapes && <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0" }}>
        <input type="checkbox" checked={shapesOn} onChange={(e) => { setShapesOn(e.target.checked); toggle.current?.(e.target.checked); }} />Video Game Look</label>}
      {gemini > 0 && <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0" }}>
        <input type="checkbox" checked={geminiOn} onChange={(e) => { setGeminiOn(e.target.checked); geminiToggle.current?.(e.target.checked); }} />Gemini Look ({gemini} {gemini === 1 ? "Picture" : "Pictures"})</label>}
      <span style={{ color: "#5d6b62", fontSize: 11 }}>Drag to turn, scroll to zoom. USGS lidar and photo (public domain).</span>
    </div>
    {holes.length > 0 && <aside style={{ position: "absolute", right: 16, top: 16, width: 230, padding: "12px 14px", borderRadius: 10, background: "#0f2a1ee6", color: "white", font: "500 13px system-ui" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 4 }}>
        {holes.map((n) => <button key={n} onClick={() => goTo(n)} style={{ padding: "5px 0", borderRadius: 6, border: 0, cursor: "pointer",
          background: info?.hole === n ? "#ffffff" : "#ffffff22", color: info?.hole === n ? "#0f2a1e" : "white", font: "600 12px system-ui" }}>{n}</button>)}
      </div>
      {info && <>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 12 }}>
          <strong style={{ fontSize: 15 }}>Hole {info.hole}</strong>
          <span style={{ display: "flex", gap: 6 }}>
            <button onClick={() => goTo(holes[(holes.indexOf(info.hole) - 1 + holes.length) % holes.length])} style={arrow}>‹</button>
            <button onClick={() => goTo(holes[(holes.indexOf(info.hole) + 1) % holes.length])} style={arrow}>›</button>
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", textAlign: "center", marginTop: 10 }}>
          {([["Front", info.front], ["Middle", info.middle], ["Back", info.back]] as const).map(([label, y]) =>
            <div key={label}><div style={{ fontSize: label === "Middle" ? 30 : 20, fontWeight: 700 }}>{y}</div><div style={{ fontSize: 11, opacity: 0.7 }}>{label}</div></div>)}
        </div>
        {info.hazards.length > 0 && <div style={{ marginTop: 12, display: "grid", gap: 4 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 44px 44px", fontSize: 11, opacity: 0.6 }}><span /><span>Reach</span><span>Carry</span></div>
          {info.hazards.map((h, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 44px 44px" }}>
            <span style={{ color: h.kind === "Water" ? "#8cc8e6" : "#eadfbf" }}>{h.kind}</span><span>{h.reach}</span><span>{h.carry}</span></div>)}
        </div>}
        {tap && <div style={{ marginTop: 12, padding: "8px 10px", borderRadius: 8, background: "#ffcc3326", color: "#ffd65c" }}>
          {tap.toTarget} to spot <span style={{ opacity: 0.6 }}>then</span> {tap.targetToGreen} to green</div>}
      </>}
      {!info && <p style={{ marginTop: 10, fontSize: 12, opacity: 0.75 }}>Pick a hole.</p>}
    </aside>}
  </main>;
}
