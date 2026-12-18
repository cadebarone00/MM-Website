"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import data from "@/lib/dev/pebble18Proof.json";
import { bearingDegrees, distanceMeters, moveAlong } from "@/lib/platform/golfGps/distance";
import { loadMapLibre } from "@/lib/platform/golfGps/loadMapLibre";
import type { LatLng } from "@/lib/platform/golfGps/types";
import { usgsSatelliteStyle } from "@/lib/platform/golfGps/usgsImagery";
import styles from "./Hole3dProof.module.css";

/**
 * THROWAWAY PROOF (owner request 2026-12-17): can we get near the Tour's 3D shot view with free data?
 * Pebble Beach #18: free USGS aerial photo laid over free elevation tiles (real hills). On top of the photo the mapped
 * shapes are REDRAWN crisp (striped fairway, green, tees, sand), everything away from the hole is faded to dark green,
 * mapped trees stand up in 3D with shadows, and shots are drawn as arcs. "Place my shots" lets you click where each ball
 * finished (the 2D input) and see it in 3D. Shapes, trees and the hole line are OpenStreetMap's. Nothing is saved.
 * Not linked from anywhere; delete this file, its CSS, lib/dev/pebble18Proof.json and app/dev/hole-3d/ when done.
 */

const YARD = 0.9144;
type Ring = [number, number][];
const LINE: LatLng[] = (data.line as Ring).map(([lng, lat]) => ({ lat, lng }));
const TREES: LatLng[] = (data.trees as Ring).map(([lng, lat]) => ({ lat, lng }));
const SHAPES = data.shapes as { kind: "green" | "bunker" | "fairway" | "tee"; ring: Ring }[];
const lngLat = (p: LatLng): [number, number] => [p.lng, p.lat];
const TEE = LINE[0], PIN = LINE[LINE.length - 1];
const yardsBetween = (a: LatLng, b: LatLng) => Math.round(distanceMeters(a, b) / YARD);

/** The point `yards` along the hole line from the tee. */
function along(yards: number): LatLng {
  let left = yards;
  for (let i = 1; i < LINE.length; i++) {
    const length = distanceMeters(LINE[i - 1], LINE[i]) / YARD;
    if (left <= length) return moveAlong(LINE[i - 1], bearingDegrees(LINE[i - 1], LINE[i]), left);
    left -= length;
  }
  return PIN;
}

interface Shot { from: LatLng; to: LatLng; apexMeters: number; club?: string; stats?: Record<string, string> }
const firstLanding = moveAlong(along(242), bearingDegrees(TEE, LINE[1]) - 90, 9);
/** Sample shots only: made-up finish spots, heights and launch numbers. */
const SAMPLE: Shot[] = [
  { from: TEE, to: firstLanding, apexMeters: 17.7, club: "Driver", stats: { "Clubhead speed": "97 mph", "Ball speed": "145 mph", "Spin rate": "2800 rpm", Apex: "58 ft" } },
  { from: firstLanding, to: along(448), apexMeters: 24, club: "3 wood", stats: { "Clubhead speed": "92 mph", "Ball speed": "136 mph", "Spin rate": "3900 rpm", Apex: "79 ft" } },
  { from: along(448), to: moveAlong(PIN, 200, 4), apexMeters: 15, club: "Wedge", stats: { "Clubhead speed": "78 mph", "Ball speed": "92 mph", "Spin rate": "8600 rpm", Apex: "49 ft" } },
];
/** With only a start and a finish, the height is a guess from the distance: long shots fly high, putts roll. */
const guessApex = (from: LatLng, to: LatLng) => { const meters = distanceMeters(from, to); return meters < 25 ? 0.25 : Math.min(30, meters * 0.085); };

function inside(p: LatLng, ring: Ring): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j];
    if ((y1 > p.lat) !== (y2 > p.lat) && p.lng < ((x2 - x1) * (p.lat - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
}
const LIE_NAMES = { green: "Green", bunker: "Bunker", tee: "Tee box", fairway: "Fairway" } as const;
/** Where a ball is lying, read from the mapped shapes. */
const lie = (p: LatLng) => { for (const kind of ["green", "bunker", "tee", "fairway"] as const) if (SHAPES.some((s) => s.kind === kind && inside(p, s.ring))) return LIE_NAMES[kind]; return "Rough"; };

type Props = { b?: number; h?: number; c?: string; kind?: string; o?: number };
type Feature = GeoJSON.Feature<GeoJSON.Polygon, Props>;
const collection = (features: Feature[]): GeoJSON.FeatureCollection => ({ type: "FeatureCollection", features });
/** A many-sided ellipse as a polygon ring: `rx` by `ry` meters around `center`, long side pointing at compass `turn`. */
const ellipse = (center: LatLng, rx: number, ry = rx, turn = 0, sides = 14) => {
  const ring = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * Math.PI, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return lngLat(moveAlong(center, turn + (Math.atan2(x, y) * 180) / Math.PI, Math.hypot(x, y) / YARD));
  });
  return [[...ring, ring[0]]];
};
/** A stylized tree: a trunk and a rounded canopy built from stacked discs, each a slightly different green. */
function tree(at: LatLng, size: number, seed: number): Feature[] {
  const greens = ["#1d4426", "#23502c", "#2a5d33", "#31693a", "#3a7743", "#46874e", "#559a5c"];
  const part = (radius: number, b: number, h: number, c: string): Feature =>
    ({ type: "Feature", properties: { b: b * size, h: h * size, c }, geometry: { type: "Polygon", coordinates: ellipse(at, radius * size, radius * size * (0.9 + (seed % 3) * 0.06), seed * 40) } });
  const canopy: [number, number, number][] = [[2.6, 3.4, 4.6], [4.1, 4.6, 6.2], [4.9, 6.2, 8], [4.7, 8, 9.6], [3.9, 9.6, 10.9], [2.8, 10.9, 11.9], [1.5, 11.9, 12.6]];
  return [part(0.42, 0, 4, "#4a3a2a"), ...canopy.map(([r, b, h], i) => part(r, b, h, greens[i]))];
}
/** The ground strip `meters` either side of the hole line, with rounded ends: the part of the photo that stays lit. */
function corridor(meters: number): [number, number][] {
  const yards = meters / YARD;
  const heading = (i: number) => bearingDegrees(LINE[Math.max(0, i - 1)], LINE[Math.min(LINE.length - 1, i + 1)]);
  const left = LINE.map((p, i) => lngLat(moveAlong(p, heading(i) - 90, yards)));
  const right = LINE.map((p, i) => lngLat(moveAlong(p, heading(i) + 90, yards))).reverse();
  const cap = (p: LatLng, facing: number) => Array.from({ length: 7 }, (_, k) => lngLat(moveAlong(p, facing - 90 + (k + 1) * 22.5, yards)));
  const ring = [...left, ...cap(PIN, heading(LINE.length - 1)), ...right, ...cap(TEE, heading(0) + 180)];
  return [...ring, ring[0]];
}
const WORLD: [number, number][] = [[-122.2, 36.3], [-121.6, 36.3], [-121.6, 36.8], [-122.2, 36.8], [-122.2, 36.3]];
/** How high the ball is at `t` (0 to 1) of its flight: rises quickly, peaks past halfway, drops steeply. */
const flight = (t: number, apex: number) => { const s = Math.pow(t, 1.25); return apex * 4 * s * (1 - s); };

/** Two-tone mowing stripes, drawn once and tiled over the fairway. */
function stripes(): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#4f9c4b"; context.fillRect(0, 0, 64, 64);
  context.fillStyle = "#5dac57"; context.fillRect(0, 0, 32, 64);
  return context.getImageData(0, 0, 64, 64);
}

export function Hole3dProof() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerClass = useRef<typeof Marker | null>(null);
  const badges = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState<LatLng[]>([]);
  const [picked, setPicked] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [enhanced, setEnhanced] = useState(true);
  const placingRef = useRef(placing);
  useEffect(() => { placingRef.current = placing; }, [placing]);

  /** The shots on screen: the samples, or one per spot you clicked, each starting where the last one finished. */
  const shots = useMemo<Shot[]>(() => (placing
    ? placed.map((to, i) => { const from = i === 0 ? TEE : placed[i - 1]; return { from, to, apexMeters: guessApex(from, to) }; })
    : SAMPLE), [placing, placed]);
  const shot = Math.min(placing ? shots.length - 1 : picked, shots.length - 1);

  useEffect(() => {
    let cancelled = false;
    let created: MapLibreMap | null = null;
    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      markerClass.current = maplibre.Marker;
      const map = created = new maplibre.Map({
        container: containerRef.current, style: usgsSatelliteStyle("#0c1a12"), attributionControl: { compact: false },
        center: lngLat(along(230)), zoom: 17, pitch: 70, bearing: bearingDegrees(TEE, LINE[2]) - 6, maxPitch: 80, renderWorldCopies: false,
      });
      map.on("load", () => {
        if (cancelled) return;
        // Real hills: free public elevation tiles (Mapzen "terrarium" tiles on AWS, built from USGS 3DEP in the US).
        map.addSource("hills", { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
          encoding: "terrarium", tileSize: 256, maxzoom: 15, attribution: "Elevation: Mapzen terrain tiles (USGS 3DEP)" });
        map.setTerrain({ source: "hills", exaggeration: 1 });
        try { map.setSky({ "sky-color": "#0c1a12", "horizon-color": "#12301c", "fog-color": "#12301c", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.8, "fog-ground-blend": 0.4 }); } catch { /* older map engine: no sky */ }
        map.addImage("stripes", stripes());

        // 1. Out of play: eight nested dark-green sheets, each with a bigger hole around the hole line, so the photo fades out.
        map.addSource("fade", { type: "geojson", data: collection([58, 68, 78, 90, 104, 120, 140, 165].map((meters) =>
          ({ type: "Feature", properties: { o: 0.24 }, geometry: { type: "Polygon", coordinates: [WORLD, corridor(meters)] } }))) });
        map.addLayer({ id: "fade", type: "fill", source: "fade", paint: { "fill-color": "#12301c", "fill-opacity": ["get", "o"] } });

        // 2. In play: the mapped shapes redrawn crisp over the photo.
        const shape = (kind: string): Feature[] => SHAPES.filter((s) => s.kind === kind).map((s) => ({ type: "Feature", properties: { kind }, geometry: { type: "Polygon", coordinates: [s.ring] } }));
        map.addSource("course", { type: "geojson", data: collection(["fairway", "tee", "green", "bunker"].flatMap(shape)) });
        const only = (kind: string) => ["==", ["get", "kind"], kind] as ["==", ["get", string], string];
        map.addLayer({ id: "first-cut", type: "line", source: "course", filter: only("fairway"), paint: { "line-color": "#3b7d3d", "line-width": 9, "line-opacity": 0.9 } });
        map.addLayer({ id: "fairway", type: "fill", source: "course", filter: only("fairway"), paint: { "fill-pattern": "stripes", "fill-opacity": 0.92 } });
        map.addLayer({ id: "tee", type: "fill", source: "course", filter: only("tee"), paint: { "fill-color": "#6fbf69", "fill-opacity": 0.96 } });
        map.addLayer({ id: "fringe", type: "line", source: "course", filter: only("green"), paint: { "line-color": "#4a9548", "line-width": 7 } });
        map.addLayer({ id: "green", type: "fill", source: "course", filter: only("green"), paint: { "fill-color": "#84d67d", "fill-opacity": 0.97 } });
        map.addLayer({ id: "sand-lip", type: "line", source: "course", filter: only("bunker"), paint: { "line-color": "#3b7d3d", "line-width": 4 } });
        map.addLayer({ id: "sand", type: "fill", source: "course", filter: only("bunker"), paint: { "fill-color": "#f6eed8", "fill-opacity": 0.98 } });
        map.addLayer({ id: "sand-edge", type: "line", source: "course", filter: only("bunker"), paint: { "line-color": "#cbb98a", "line-width": 1.2 } });

        // 3. Trees: a soft shadow on the ground (sun in the south-west), then the tree itself.
        const sized = TREES.map((at, i) => ({ at, size: 0.85 + ((i * 37) % 6) / 10, seed: i + 1 }));
        map.addSource("shadows", { type: "geojson", data: collection(sized.flatMap(({ at, size }) => [1, 0.72].map((grow): Feature =>
          ({ type: "Feature", properties: { o: 0.2 }, geometry: { type: "Polygon", coordinates: ellipse(moveAlong(at, 55, (6.5 * size) / YARD), 8.5 * size * grow, 4.6 * size * grow, 55) } })))) });
        map.addLayer({ id: "shadows", type: "fill", source: "shadows", paint: { "fill-color": "#04120a", "fill-opacity": ["get", "o"] } });
        map.addSource("trees", { type: "geojson", data: collection(sized.flatMap(({ at, size, seed }) => tree(at, size, seed))) });
        map.addSource("arcs", { type: "geojson", data: collection([]) });
        const get = (key: string): ["get", string] => ["get", key];
        const extrude = { "fill-extrusion-color": get("c"), "fill-extrusion-base": get("b"), "fill-extrusion-height": get("h") };
        map.addLayer({ id: "trees", type: "fill-extrusion", source: "trees", paint: { ...extrude, "fill-extrusion-vertical-gradient": true } });
        map.addLayer({ id: "arcs", type: "fill-extrusion", source: "arcs", paint: { ...extrude, "fill-extrusion-vertical-gradient": false } });

        // The 2D input: in "Place my shots", a click is where that ball finished.
        map.on("click", (event) => { if (placingRef.current) setPlaced((spots) => [...spots, { lat: event.lngLat.lat, lng: event.lngLat.lng }]); });
        mapRef.current = map;
        setReady(true);
      });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; badges.current.forEach((b) => b.remove()); badges.current = []; created?.remove(); mapRef.current = null; };
  }, []);

  // The plain photo, or the enhanced drawing on top of it.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const id of ["fade", "first-cut", "fairway", "tee", "fringe", "green", "sand-lip", "sand", "sand-edge", "shadows"]) map.setLayoutProperty(id, "visibility", enhanced ? "visible" : "none");
  }, [ready, enhanced]);

  // Numbered badges where each shot finished.
  useEffect(() => {
    const map = mapRef.current, MarkerClass = markerClass.current;
    if (!ready || !map || !MarkerClass) return;
    badges.current = shots.map((s, i) => {
      const element = document.createElement("div");
      element.className = styles.badge;
      element.textContent = String(i + 1);
      return new MarkerClass({ element }).setLngLat(lngLat(s.to)).addTo(map);
    });
    return () => { badges.current.forEach((b) => b.remove()); badges.current = []; };
  }, [ready, shots]);

  // Draw the shots up to the chosen one as arcs. The last one draws itself in, like a tracer.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    let frame = 0;
    const started = performance.now();
    const ground = (p: LatLng) => map.queryTerrainElevation(lngLat(p)) ?? 0;
    const SEGMENTS = 70, HALF_WIDTH = 0.55;
    const arc = (s: Shot, upTo: number): Feature[] => {
      const total = distanceMeters(s.from, s.to) / YARD, heading = bearingDegrees(s.from, s.to);
      const at = (t: number) => moveAlong(s.from, heading, total * t);
      const startGround = ground(s.from), endGround = ground(s.to);
      const out: Feature[] = [];
      for (let i = 0; i < SEGMENTS && (i + 1) / SEGMENTS <= upTo; i++) {
        const t0 = i / SEGMENTS, t1 = (i + 1) / SEGMENTS, a = at(t0), b = at(t1), middle = (t0 + t1) / 2;
        // Height along a straight line from start to finish, plus the flight; then back to "above this spot's ground".
        const above = startGround + (endGround - startGround) * middle + flight(middle, s.apexMeters) - ground(at(middle));
        const base = Math.max(0.15, above - 0.35);
        const side = (p: LatLng, sign: number) => lngLat(moveAlong(p, heading + 90 * sign, HALF_WIDTH / YARD));
        out.push({ type: "Feature", properties: { b: base, h: base + 0.7, c: "#e0283c" }, geometry: { type: "Polygon", coordinates: [[side(a, 1), side(b, 1), side(b, -1), side(a, -1), side(a, 1)]] } });
      }
      return out;
    };
    const paint = () => {
      const progress = Math.min(1, (performance.now() - started) / 1500);
      (map.getSource("arcs") as GeoJSONSource | undefined)?.setData(collection(shots.slice(0, shot + 1).flatMap((s, i) => arc(s, i === shot ? progress : 1))));
      badges.current.forEach((b, i) => { b.getElement().style.opacity = i < shot || (i === shot && progress === 1) ? "1" : "0"; });
      if (progress < 1) frame = requestAnimationFrame(paint);
    };
    // The hills load a moment after the photo; redraw once they have, so the arcs sit on the real ground.
    const redraw = () => { cancelAnimationFrame(frame); paint(); };
    paint();
    map.once("idle", redraw);
    return () => { cancelAnimationFrame(frame); map.off("idle", redraw); };
  }, [ready, shots, shot]);

  // Spin slowly around whatever is in the middle of the screen.
  useEffect(() => {
    const map = mapRef.current;
    if (!spinning || !map) return;
    let frame = 0, last = performance.now();
    const step = (now: number) => { map.setBearing(map.getBearing() + ((now - last) / 1000) * 9); last = now; frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [spinning]);

  const view = (name: "tee" | "above" | "green" | "shot") => {
    const map = mapRef.current;
    if (!map) return;
    setSpinning(false);
    const s = shots[shot];
    if (name === "tee") map.flyTo({ center: lngLat(along(150)), zoom: 17.2, pitch: 74, bearing: bearingDegrees(TEE, LINE[2]), duration: 1800 });
    if (name === "above") map.flyTo({ center: lngLat(along(270)), zoom: 16.4, pitch: 0, bearing: bearingDegrees(TEE, PIN), duration: 1800 });
    if (name === "green") map.flyTo({ center: lngLat(PIN), zoom: 18.6, pitch: 72, bearing: bearingDegrees(LINE[3], PIN), duration: 1800 });
    if (name === "shot" && s) map.flyTo({ center: lngLat(moveAlong(s.from, bearingDegrees(s.from, s.to), yardsBetween(s.from, s.to) / 2)), zoom: 17.4, pitch: 70, bearing: bearingDegrees(s.from, s.to) + 28, duration: 1800 });
  };
  const startPlacing = () => { setPlaced([]); setPlacing(true); view("above"); };

  const current = shots[shot];
  return <main className={styles.page} data-placing={placing}>
    <div ref={containerRef} className={styles.map} role="application" aria-label="Pebble Beach hole 18 in 3D. Drag to move, right-drag or Ctrl-drag to tilt and turn, scroll to zoom." />
    {failed && <p className={styles.message}>The 3D map couldn&apos;t start. Restart Chrome (chrome://restart) and open this page again.</p>}
    {!failed && !ready && <p className={styles.message}>Loading the photo and the hills</p>}

    <section className={styles.card} aria-label="Shot">
      <div className={styles.player}><span className={styles.avatar}>{placing ? "ME" : "SP"}</span>
        <div><strong>{placing ? "Your shots" : "Sample player"}</strong><small>{placing ? "Click the hole where each ball finished" : "Proof of concept, made-up shots"}</small></div><b>{placing ? shots.length : "E"}</b></div>
      {current ? <dl className={styles.shotLine}>
        <div><dt>Shot {shot + 1}</dt><dd>{yardsBetween(current.from, current.to)} yds</dd></div>
        <div><dt>To hole</dt><dd>{yardsBetween(current.to, PIN)} yds</dd></div>
        <div><dt>Location</dt><dd>{lie(current.to)}</dd></div>
      </dl> : <p className={styles.prompt}>You&apos;re on the tee. Click where your drive finished.</p>}
    </section>

    {current && <aside className={styles.stats} aria-label="Shot numbers">
      <h2>Shot {shot + 1}</h2>
      {current.stats ? Object.entries(current.stats).map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)
        : <><div><span>Carry</span><strong>{yardsBetween(current.from, current.to)} yds</strong></div><div><span>Height, estimated</span><strong>{Math.round(current.apexMeters * 3.28)} ft</strong></div></>}
      <small>{current.stats ? "Sample numbers. Real ones need a launch monitor." : "Height is a guess from the distance. Add the club for a better one."}</small>
    </aside>}

    <footer className={styles.bar}>
      <div className={styles.hole}><span>Hole</span><strong>18</strong></div>
      <div className={styles.hole}><span>Par</span><strong>5</strong></div>
      <div className={styles.hole}><span>Yards</span><strong>{data.lengthYards}</strong></div>
      {!placing && <div className={styles.group} role="group" aria-label="Shot">
        {SAMPLE.map((_, i) => <button key={i} aria-pressed={i === shot} onClick={() => setPicked(i)}>{i + 1}</button>)}
      </div>}
      <div className={styles.group} role="group" aria-label="Your shots">
        {!placing ? <button onClick={startPlacing}>Place my shots</button> : <>
          <button onClick={() => setPlaced((spots) => spots.slice(0, -1))} disabled={!placed.length}>Undo</button>
          <button onClick={() => { setPlacing(false); setPicked(0); }}>Back to samples</button>
        </>}
      </div>
      <div className={styles.group} role="group" aria-label="Camera">
        <button onClick={() => view("tee")}>Tee view</button>
        <button onClick={() => view("shot")} disabled={!current}>Follow shot</button>
        <button onClick={() => view("green")}>Green</button>
        <button onClick={() => view("above")}>Overhead</button>
        <button aria-pressed={spinning} onClick={() => setSpinning((on) => !on)}>{spinning ? "Stop spin" : "Spin"}</button>
        <button aria-pressed={enhanced} onClick={() => setEnhanced((on) => !on)}>Enhanced</button>
      </div>
      <p className={styles.credit}>Shapes, trees and hole line © OpenStreetMap contributors</p>
    </footer>
  </main>;
}
