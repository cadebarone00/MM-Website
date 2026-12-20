"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GRANDSTAND_PRESETS, grandstandSpec, standDims, standRadius, STAND_CREAM, STAND_LIMITS, STAND_MAROON, type GrandstandSpec, type StandBrand, type StandType } from "@/lib/courseKit/grandstands";
import { placeGrandstand, type GrandstandPart } from "./grandstands";

/**
 * LOOK TEST (dev only): every grandstand in the kit on a practice hillside beside a green, with sliders for length,
 * rows, bend, size and the slope of the ground. Nothing here is saved or placed on a real course.
 */

type Engine = { show: (specs: { spec: GrandstandSpec; x: number }[], slope: number, refit: boolean) => { seats: number; people: number; triangles: number }; dispose: () => void };

const WALLS = [["Maroon", STAND_MAROON], ["Cream", STAND_CREAM], ["Green", "#163b2d"], ["Black", "#15171a"]] as const;

function createEngine(host: HTMLDivElement): Engine {
  const scene = new T.Scene(); scene.background = new T.Color("#bcd6e6"); scene.fog = new T.Fog("#bcd6e6", 260, 620);
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .98; host.appendChild(renderer.domElement);
  const camera = new T.PerspectiveCamera(43, 1, .3, 1500), controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .075; controls.maxPolarAngle = Math.PI * .49; controls.minDistance = 3; controls.maxDistance = 420;
  scene.add(new T.HemisphereLight("#dbe9e9", "#aa885b", 1.6));
  const sun = new T.DirectionalLight("#ffe5b4", 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.00015; sun.shadow.normalBias = .18; scene.add(sun, sun.target);
  let parts: GrandstandPart[] = [], ground: T.Mesh | null = null, pin: T.Group | null = null, frame = 0, disposed = false;
  const paint = new T.Color();

  function show(specs: { spec: GrandstandSpec; x: number }[], slope: number, refit: boolean) {
    for (const p of parts) { scene.remove(p.group); p.dispose(); } parts = [];
    if (ground) { scene.remove(ground); ground.geometry.dispose(); (ground.material as T.Material).dispose(); }
    if (pin) { scene.remove(pin); pin.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); }
    // A practice hillside: a steady tilt across the stand (the Hill slider) with gentle rolls on top.
    const heightAt = (x: number, z: number) => x * slope + .35 * Math.sin(x / 11) * Math.cos(z / 13);
    const reach = Math.max(...specs.map(s => Math.abs(s.x) + standRadius(s.spec))), deepest = Math.max(...specs.map(s => standDims(s.spec).depth * s.spec.scale));
    const greenZ = deepest / 2 + 20, size = Math.max(240, reach * 2 + 160);
    const geometry = new T.PlaneGeometry(size, size, 140, 140).rotateX(-Math.PI / 2), p = geometry.attributes.position, colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); p.setY(i, heightAt(x, z));
      // The green and its collar in front of the stands, mown rough everywhere else.
      const g = Math.hypot(x / Math.max(18, reach * .55), (z - greenZ) / 13);
      paint.set(g < 1 ? "#6fb04e" : g < 1.12 ? "#4f8f3a" : Math.floor((x + z) / 9) % 2 ? "#3f7430" : "#467c35");
      colors[i * 3] = paint.r; colors[i * 3 + 1] = paint.g; colors[i * 3 + 2] = paint.b;
    }
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3)); geometry.computeVertexNormals();
    ground = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
    pin = new T.Group(); const stick = new T.Mesh(new T.CylinderGeometry(.02, .02, 2.2, 6).translate(0, 1.1, 0), new T.MeshStandardMaterial({ color: "#f7f4ec" })), flag = new T.Mesh(new T.BoxGeometry(.5, .34, .01).translate(.26, 2.02, 0), new T.MeshStandardMaterial({ color: STAND_MAROON }));
    pin.add(stick, flag); pin.position.set(0, heightAt(0, greenZ), greenZ); scene.add(pin);
    const info = { seats: 0, people: 0, triangles: 0 };
    for (const s of specs) {
      const part = placeGrandstand(s.spec, { x: s.x, z: 0 }, 0, heightAt); parts.push(part); scene.add(part.group);
      info.seats += part.info.seats; info.people += part.info.people; info.triangles += Math.round(part.info.triangles);
    }
    const extent = reach + 40; sun.position.set(-170, 230, 130); sun.target.position.set(0, 0, 0);
    Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
    if (refit) { const far = reach * .95 + 12; controls.target.set(0, heightAt(0, 0) + 3, 2); camera.position.set(far * .6, heightAt(0, 0) + 5 + reach * .25, deepest / 2 + 6 + far * .8); controls.update(); }
    host.dataset.ready = "true"; host.dataset.seats = String(info.seats); host.dataset.triangles = String(info.triangles);
    return info;
  }
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  function tick() { if (disposed) return; frame = requestAnimationFrame(tick); if (document.hidden) return; controls.update(); renderer.render(scene, camera); }
  frame = requestAnimationFrame(tick);
  return {
    show,
    dispose() {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose(); parts.forEach(p => p.dispose());
      scene.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } });
      sun.shadow.dispose(); renderer.dispose(); renderer.domElement.remove(); delete host.dataset.ready;
    },
  };
}

const panel: CSSProperties = { position: "absolute", top: 16, left: 16, bottom: 16, width: 300, overflowY: "auto", background: "#fffaf0f2", color: "#3a0a0c", borderRadius: 16, padding: 18, font: "15px Spectral, Georgia, serif", boxShadow: "0 10px 30px #0004", zIndex: 2 };
const chip = (on: boolean): CSSProperties => ({ font: "inherit", fontSize: 13, padding: "7px 11px", borderRadius: 20, border: "1px solid #50000155", background: on ? "#500001" : "#fff", color: on ? "#fffaf0" : "#500001", cursor: "pointer" });
const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", gap: 4, marginTop: 12 };

export function GrandstandLab() {
  const host = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null), refit = useRef(true);
  const [spec, setSpec] = useState<GrandstandSpec>(GRANDSTAND_PRESETS[1].spec), [preset, setPreset] = useState(GRANDSTAND_PRESETS[1].key);
  const [hill, setHill] = useState(4), [lineUp, setLineUp] = useState(false), [failed, setFailed] = useState(false);
  const [info, setInfo] = useState({ seats: 0, people: 0, triangles: 0 });
  const change = (patch: Partial<GrandstandSpec>) => setSpec(s => grandstandSpec({ ...s, ...patch }));
  useEffect(() => {
    if (!host.current) return;
    try { engine.current = createEngine(host.current); } catch (error) { console.error("Grandstand lab could not start", error); setFailed(true); }
    return () => { engine.current?.dispose(); engine.current = null; refit.current = true; };
  }, []);
  useEffect(() => {
    if (!engine.current) return;
    let specs = [{ spec, x: 0 }];
    if (lineUp) {
      // Every ready-made stand side by side, with a gap between neighbours.
      const all = GRANDSTAND_PRESETS.map(p => ({ spec: grandstandSpec({ ...p.spec, brand: spec.brand, skirt: p.spec.type === "suite" ? p.spec.skirt : spec.skirt, crowd: spec.crowd }), r: standRadius(p.spec) }));
      const total = all.reduce((n, s) => n + s.r * 2 + 6, -6); let x = -total / 2;
      specs = all.map(s => { const at = x + s.r; x += s.r * 2 + 6; return { spec: s.spec, x: at }; });
    }
    setInfo(engine.current.show(specs, hill / 100, refit.current)); refit.current = false;
  }, [spec, hill, lineUp]);
  const d = standDims(spec), slider = (label: string, value: number, min: number, max: number, step: number, set: (v: number) => void, shown: string) => <label style={{ display: "block", marginTop: 12 }}>
    <span style={row}><span>{label}</span><b>{shown}</b></span>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} style={{ width: "100%", accentColor: "#500001" }} />
  </label>;
  const toggle = (label: string, on: boolean, set: (v: boolean) => void) => <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} style={chip(on)}>{label}</button>;
  return <main style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#bcd6e6" }}>
    <div ref={host} data-testid="grandstand-canvas" style={{ position: "absolute", inset: 0, touchAction: "none" }} />
    {failed && <div role="alert" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", font: "18px Spectral, Georgia, serif", color: "#500001" }}>3D is unavailable. Turn on WebGL in your browser, then reload.</div>}
    <aside style={panel} aria-label="Grandstand controls">
      <h1 style={{ margin: 0, fontSize: 24 }}>Grandstands</h1>
      <p style={{ margin: "4px 0 12px", fontSize: 13, opacity: .75 }}>Look test. Pick a stand, then change anything about it. Drag the picture to look around.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {GRANDSTAND_PRESETS.map(p => <button key={p.key} type="button" aria-pressed={!lineUp && preset === p.key} style={chip(!lineUp && preset === p.key)} onClick={() => { refit.current = true; setLineUp(false); setPreset(p.key); setSpec(s => grandstandSpec({ ...p.spec, brand: s.brand, crowd: s.crowd })); }}>{p.label}</button>)}
        <button type="button" aria-pressed={lineUp} style={chip(lineUp)} onClick={() => { refit.current = true; setLineUp(on => !on); change({ skirt: STAND_MAROON }); }}>Line up every stand</button>
      </div>
      {!lineUp && <>
        <label style={row}><span>Kind</span><select aria-label="Kind" value={spec.type} onChange={e => { refit.current = true; setPreset(""); setSpec(s => grandstandSpec({ type: e.target.value as StandType, widthM: s.widthM, rows: s.rows, curveDeg: s.curveDeg, brand: s.brand, crowd: s.crowd, scale: s.scale })); }}><option value="bleacher">Bleacher</option><option value="pavilion">Pavilion</option><option value="suite">Suite</option><option value="marquee">Marquee</option><option value="twoDeck">Two-deck hospitality</option></select></label>
        {slider("Length", spec.widthM, STAND_LIMITS.widthM[0], STAND_LIMITS.widthM[1], 1, v => change({ widthM: v }), `${Math.round(spec.widthM * 1.0936)} yd`)}
        {spec.type !== "suite" && slider("Rows of seats", spec.rows, STAND_LIMITS.rows[0], STAND_LIMITS.rows[1], 1, v => change({ rows: v }), String(spec.rows))}
        {slider("Bend around the green", spec.curveDeg, 0, 180, 5, v => change({ curveDeg: v }), `${Math.round(spec.curveDeg)}°`)}
        {slider("Whole size", spec.scale, STAND_LIMITS.scale[0], STAND_LIMITS.scale[1], .05, v => change({ scale: v }), `${Math.round(spec.scale * 100)}%`)}
      </>}
      {slider("Crowd", spec.crowd, 0, 1, .05, v => change({ crowd: v }), `${Math.round(spec.crowd * 100)}%`)}
      {slider("Hill under it", hill, 0, 15, 1, setHill, `${hill}%`)}
      <label style={row}><span>Logos</span><select aria-label="Logos" value={spec.brand} onChange={e => change({ brand: e.target.value as StandBrand })}><option value="both">Balata and Maroon Masters</option><option value="balata">Balata</option><option value="maroonMasters">Maroon Masters</option></select></label>
      <label style={row}><span>Wall color</span><select aria-label="Wall color" value={spec.skirt} onChange={e => change({ skirt: e.target.value })}>{WALLS.map(([name, hex]) => <option key={hex} value={hex}>{name}</option>)}</select></label>
      {!lineUp && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
        {spec.type === "bleacher" && toggle("Roof", spec.roof, v => change({ roof: v }))}
        {toggle("Flags", spec.flags, v => change({ flags: v }))}
        {toggle("Stairs", spec.stairs, v => change({ stairs: v }))}
      </div>}
      <dl style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "4px 10px", margin: "16px 0 0", fontSize: 13, borderTop: "1px solid #50000122", paddingTop: 12 }}>
        {!lineUp && <><dt>Ground it covers</dt><dd style={{ margin: 0 }}>{Math.round((d.width + d.stairRun) * spec.scale * 1.0936)} by {Math.round(d.depth * spec.scale * 1.0936)} yd</dd>
          <dt>Height</dt><dd style={{ margin: 0 }}>{Math.round(d.topY * spec.scale * 3.281)} ft</dd></>}
        <dt>Seats</dt><dd style={{ margin: 0 }}>{info.seats.toLocaleString()}</dd>
        <dt>People drawn</dt><dd style={{ margin: 0 }}>{info.people.toLocaleString()}</dd>
        <dt>Drawing cost</dt><dd style={{ margin: 0 }}>{info.triangles.toLocaleString()} triangles</dd>
      </dl>
    </aside>
  </main>;
}
