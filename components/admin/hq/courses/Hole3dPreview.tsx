"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { bearingDegrees, distanceMeters, moveAlong } from "@/lib/platform/golfGps/distance";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { toCoordinate, type CourseMapFeature, type Position } from "@/lib/platform/golfGps/courseMap/features";
import { loadMapLibre } from "@/lib/platform/golfGps/loadMapLibre";
import { OSM_ATTRIBUTION } from "@/lib/platform/golfGps/providers/openStreetMap/client";
import { usgsSatelliteStyle } from "@/lib/platform/golfGps/usgsImagery";
import c from "./coursePage.module.css";

/**
 * The 3D tab: a mapped hole on the real hills, in a TEMPORARY look (the kit of parts will replace how it's drawn, not
 * what feeds it). The USGS photo is laid over free elevation tiles; the hole's mapped shapes are redrawn crisp on top
 * (striped fairway, green, tees, sand, blue water), everything away from the hole fades to dark green, and tree areas
 * and single trees stand up with shadows. It redraws whenever the hole's shapes change, so a fix made on the Map tab
 * shows here straight away. View only: shapes are edited from straight above, on the Map tab.
 */

const YARD = 0.9144;
type Props = { b?: number; h?: number; c?: string; kind?: string; o?: number };
type Feature = GeoJSON.Feature<GeoJSON.Geometry, Props>;
const collection = (features: Feature[]): GeoJSON.FeatureCollection => ({ type: "FeatureCollection", features });
const lngLat = (p: GolfCoordinate): [number, number] => [p.lng, p.lat];
/** A many-sided ellipse as a polygon ring: `rx` by `ry` meters around `center`, long side pointing at compass `turn`. */
const ellipse = (center: GolfCoordinate, rx: number, ry = rx, turn = 0, sides = 12) => {
  const ring = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * 2 * Math.PI, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return lngLat(moveAlong(center, turn + (Math.atan2(x, y) * 180) / Math.PI, Math.hypot(x, y) / YARD));
  });
  return [[...ring, ring[0]]];
};
/** A stylized tree: a trunk and a rounded canopy of stacked discs. */
function tree(at: GolfCoordinate, size: number, seed: number): Feature[] {
  const greens = ["#1d4426", "#23502c", "#2a5d33", "#31693a", "#3a7743", "#46874e"];
  const part = (radius: number, b: number, h: number, color: string): Feature =>
    ({ type: "Feature", properties: { b: b * size, h: h * size, c: color }, geometry: { type: "Polygon", coordinates: ellipse(at, radius * size, radius * size * (0.9 + (seed % 3) * 0.06), seed * 40) } });
  const canopy: [number, number, number][] = [[2.6, 3.4, 4.8], [4.3, 4.8, 6.6], [4.9, 6.6, 8.6], [4.4, 8.6, 10.2], [3.2, 10.2, 11.4], [1.7, 11.4, 12.2]];
  return [part(0.42, 0, 4, "#4a3a2a"), ...canopy.map(([r, b, h], i) => part(r, b, h, greens[i]))];
}
const shadow = (at: GolfCoordinate, size: number): Feature =>
  ({ type: "Feature", properties: { o: 0.3 }, geometry: { type: "Polygon", coordinates: ellipse(moveAlong(at, 55, (6.5 * size) / YARD), 8 * size, 4.4 * size, 55) } });
function insideRing(p: Position, ring: Position[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j];
    if ((y1 > p[1]) !== (y2 > p[1]) && p[0] < ((x2 - x1) * (p[1] - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
}
/** Trees to stand inside a tree area: scattered evenly-ish, the same every time for the same shape, at most 220 an area. */
function scatter(area: CourseMapFeature): { at: GolfCoordinate; size: number; seed: number }[] {
  if (area.geometry.type !== "Polygon") return [];
  const ring = area.geometry.coordinates[0];
  const lngs = ring.map((p) => p[0]), lats = ring.map((p) => p[1]);
  const west = Math.min(...lngs), east = Math.max(...lngs), south = Math.min(...lats), north = Math.max(...lats);
  let n = Math.round((west + south) * 1e6) | 0;
  const random = () => { n = (Math.imul(1664525, n) + 1013904223) | 0; return (n >>> 0) / 4294967296; };
  const placed: { at: GolfCoordinate; size: number; seed: number }[] = [];
  for (let tries = 0; tries < 2500 && placed.length < 220; tries++) {
    const p: Position = [west + random() * (east - west), south + random() * (north - south)];
    const at = toCoordinate(p), size = 0.8 + random() * 0.6;
    if (insideRing(p, ring) && placed.every((q) => distanceMeters(q.at, at) > 4.6 * (size + q.size))) placed.push({ at, size, seed: placed.length + 1 });
  }
  return placed;
}
/** The ground strip `meters` either side of the hole line, with rounded ends: the part of the photo that stays lit. */
function corridor(line: GolfCoordinate[], meters: number): [number, number][] {
  const yards = meters / YARD, last = line.length - 1;
  const heading = (i: number) => bearingDegrees(line[Math.max(0, i - 1)], line[Math.min(last, i + 1)]);
  const left = line.map((p, i) => lngLat(moveAlong(p, heading(i) - 90, yards)));
  const right = line.map((p, i) => lngLat(moveAlong(p, heading(i) + 90, yards))).reverse();
  const cap = (p: GolfCoordinate, facing: number) => Array.from({ length: 7 }, (_, k) => lngLat(moveAlong(p, facing - 90 + (k + 1) * 22.5, yards)));
  const ring = [...left, ...cap(line[last], heading(last)), ...right, ...cap(line[0], heading(0) + 180)];
  return [...ring, ring[0]];
}
function stripes(): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#4f9c4b"; context.fillRect(0, 0, 64, 64);
  context.fillStyle = "#5dac57"; context.fillRect(0, 0, 32, 64);
  return context.getImageData(0, 0, 64, 64);
}
const DRAPED = ["fade", "water-edge", "water", "first-cut", "fairway", "tee", "fringe", "green", "sand-lip", "sand", "sand-edge", "woods", "bushes", "bushes-edge", "shadows"];

export function Hole3dPreview({ view, hole, onNew3d, onEdit }: { view: CourseView; hole: HoleView; onNew3d?: () => void; onEdit?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [enhanced, setEnhanced] = useState(true);

  const own = useMemo(() => hole.features.filter((f) => f.holes.includes(hole.number)), [hole]);
  /** Every mapped shape on the course, each once: the holes next door are drawn just as clearly as this one. */
  const everything = useMemo(() => [...new Map(view.holes.flatMap((h) => h.features).map((f) => [f.id, f])).values()].filter((f) => f.kind !== "course_boundary" && f.kind !== "out_of_bounds"), [view.holes]);
  const line = useMemo(() => {
    const found = own.find((f) => f.kind === "hole_line");
    return found?.geometry.type === "LineString" ? found.geometry.coordinates.map(toCoordinate) : null;
  }, [own]);

  useEffect(() => {
    let cancelled = false;
    let created: MapLibreMap | null = null;
    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      const map = created = new maplibre.Map({
        container: containerRef.current, style: usgsSatelliteStyle("#0c1a12", { bigTiles: true }), attributionControl: { compact: false },
        center: view.location ? [view.location.lng, view.location.lat] : [-98, 39], zoom: view.location ? 16 : 3, pitch: 68, maxPitch: 80, renderWorldCopies: false,
      });
      map.on("load", () => {
        if (cancelled) return;
        map.addSource("hills", { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
          encoding: "terrarium", tileSize: 256, maxzoom: 15, attribution: "Elevation: Mapzen terrain tiles (USGS 3DEP)" });
        map.setTerrain({ source: "hills", exaggeration: 1 });
        try { map.setSky({ "sky-color": "#0c1a12", "horizon-color": "#12301c", "fog-color": "#12301c", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.8, "fog-ground-blend": 0.4 }); } catch { /* older map engine: no sky */ }
        map.addImage("stripes", stripes());
        for (const id of ["fade", "course", "shadows", "trees"]) map.addSource(id, { type: "geojson", data: collection([]) });
        const only = (kind: string) => ["==", ["get", "kind"], kind] as ["==", ["get", string], string];
        map.addLayer({ id: "fade", type: "fill", source: "fade", paint: { "fill-color": "#12301c", "fill-opacity": ["get", "o"] } });
        map.addLayer({ id: "water-edge", type: "line", source: "course", filter: only("water"), paint: { "line-color": "#1f4f33", "line-width": 5 } });
        map.addLayer({ id: "water", type: "fill", source: "course", filter: only("water"), paint: { "fill-color": "#3f86c9", "fill-opacity": 0.95 } });
        map.addLayer({ id: "woods", type: "fill", source: "course", filter: only("trees"), paint: { "fill-color": "#1b4027", "fill-opacity": 0.85 } });
        map.addLayer({ id: "bushes", type: "fill", source: "course", filter: only("bushes"), paint: { "fill-color": "#4f6f2c", "fill-opacity": 0.9 } });
        map.addLayer({ id: "bushes-edge", type: "line", source: "course", filter: only("bushes"), paint: { "line-color": "#35501f", "line-width": 2 } });
        map.addLayer({ id: "first-cut", type: "line", source: "course", filter: only("fairway"), paint: { "line-color": "#3b7d3d", "line-width": 9, "line-opacity": 0.9 } });
        map.addLayer({ id: "fairway", type: "fill", source: "course", filter: only("fairway"), paint: { "fill-pattern": "stripes", "fill-opacity": 0.92 } });
        map.addLayer({ id: "tee", type: "fill", source: "course", filter: only("tee"), paint: { "fill-color": "#6fbf69", "fill-opacity": 0.96 } });
        map.addLayer({ id: "fringe", type: "line", source: "course", filter: only("green"), paint: { "line-color": "#4a9548", "line-width": 7 } });
        map.addLayer({ id: "green", type: "fill", source: "course", filter: only("green"), paint: { "fill-color": "#84d67d", "fill-opacity": 0.97 } });
        map.addLayer({ id: "sand-lip", type: "line", source: "course", filter: only("bunker"), paint: { "line-color": "#3b7d3d", "line-width": 4 } });
        map.addLayer({ id: "sand", type: "fill", source: "course", filter: only("bunker"), paint: { "fill-color": "#f6eed8", "fill-opacity": 0.98 } });
        map.addLayer({ id: "sand-edge", type: "line", source: "course", filter: only("bunker"), paint: { "line-color": "#cbb98a", "line-width": 1.2 } });
        map.addLayer({ id: "shadows", type: "fill", source: "shadows", paint: { "fill-color": "#04120a", "fill-opacity": ["get", "o"] } });
        map.addLayer({ id: "trees", type: "fill-extrusion", source: "trees", paint: { "fill-extrusion-color": ["get", "c"], "fill-extrusion-base": ["get", "b"], "fill-extrusion-height": ["get", "h"], "fill-extrusion-vertical-gradient": true } });
        mapRef.current = map;
        setReady(true);
      });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; created?.remove(); mapRef.current = null; };
    // The map is made once; the hole's shapes and camera are set by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The hole's shapes, redrawn whenever they change.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const set = (id: string, features: Feature[]) => (map.getSource(id) as GeoJSONSource | undefined)?.setData(collection(features));
    set("course", everything.filter((f) => f.geometry.type === "Polygon" || f.geometry.type === "MultiPolygon").map((f) => ({ type: "Feature", properties: { kind: f.kind }, geometry: f.geometry as GeoJSON.Geometry })));
    set("fade", line ? [60, 72, 86, 102, 120, 142, 168].map((meters) => {
      const ring = corridor(line, meters), lngs = ring.map((p) => p[0]), lats = ring.map((p) => p[1]);
      const world = [[Math.min(...lngs) - 0.3, Math.min(...lats) - 0.3], [Math.max(...lngs) + 0.3, Math.min(...lats) - 0.3], [Math.max(...lngs) + 0.3, Math.max(...lats) + 0.3], [Math.min(...lngs) - 0.3, Math.max(...lats) + 0.3], [Math.min(...lngs) - 0.3, Math.min(...lats) - 0.3]];
      return { type: "Feature", properties: { o: 0.26 }, geometry: { type: "Polygon", coordinates: [world, ring] } };
    }) : []);
    const standing = [
      ...everything.filter((f) => f.kind === "tree" && f.geometry.type === "Point").map((f, i) => ({ at: toCoordinate(f.geometry.coordinates as Position), size: 1 + ((i * 37) % 5) / 12, seed: i + 1 })),
      ...everything.filter((f) => f.kind === "trees").flatMap(scatter),
    ];
    set("shadows", standing.map(({ at, size }) => shadow(at, size)));
    set("trees", standing.flatMap(({ at, size, seed }) => tree(at, size, seed)));
  }, [ready, everything, line]);

  const lookFrom = (where: "tee" | "green" | "above", animate = true) => {
    const map = mapRef.current;
    if (!map || !line) return;
    setSpinning(false);
    const tee = line[0], pin = line[line.length - 1], middle = moveAlong(tee, bearingDegrees(tee, pin), distanceMeters(tee, pin) / YARD / 2);
    const camera = where === "tee" ? { center: lngLat(moveAlong(tee, bearingDegrees(tee, line[1]), 120)), zoom: 17.2, pitch: 72, bearing: bearingDegrees(tee, line[1]) }
      : where === "green" ? { center: lngLat(pin), zoom: 18.4, pitch: 72, bearing: bearingDegrees(line[line.length - 2], pin) }
      : { center: lngLat(middle), zoom: 16.5, pitch: 0, bearing: bearingDegrees(tee, pin) };
    if (animate) map.flyTo({ ...camera, duration: 1600 }); else map.jumpTo(camera);
  };
  const lookRef = useRef(lookFrom);
  useEffect(() => { lookRef.current = lookFrom; });
  // Open each hole from behind its tee.
  useEffect(() => { if (ready) lookRef.current("tee", false); }, [ready, hole.number]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const id of DRAPED) map.setLayoutProperty(id, "visibility", enhanced ? "visible" : "none");
  }, [ready, enhanced]);

  useEffect(() => {
    const map = mapRef.current;
    if (!spinning || !map) return;
    let frame = 0, last = performance.now();
    const step = (now: number) => { map.setBearing(map.getBearing() + ((now - last) / 1000) * 9); last = now; frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [spinning]);

  return <div className={c.editor}>
    <div className={c.toolbar} role="toolbar" aria-label="Camera">
      <button className={c.toolButton} onClick={() => lookFrom("tee")} disabled={!line}>Tee view</button>
      <button className={c.toolButton} onClick={() => lookFrom("green")} disabled={!line}>Green</button>
      <button className={c.toolButton} onClick={() => lookFrom("above")} disabled={!line}>Overhead</button>
      <button className={c.toolButton} aria-pressed={spinning} onClick={() => setSpinning((on) => !on)}>{spinning ? "Stop spin" : "Spin"}</button>
      <button className={c.toolButton} aria-pressed={enhanced} onClick={() => setEnhanced((on) => !on)}>Enhanced</button>
      {onEdit && <button className={c.toolButton} onClick={onEdit}>Back to the map</button>}
      {onNew3d && <button className={c.new3d} onClick={onNew3d}>New 3D</button>}
    </div>
    <p className={c.hint}>A temporary look, on the real hills. Drag to move, hold Ctrl and drag to tilt and turn, scroll to zoom. To change a shape, fix it on the Map tab. This view is built when you open it; press New 3D to rebuild it from everything saved since.</p>
    {!line && <p className={c.note} role="status">Mark this hole&apos;s tee and green first (the Mark holes tab), so the view knows where the hole runs.</p>}
    <div className={c.mapBox}>
      <div ref={containerRef} className={c.map} role="application" aria-label={`Hole ${hole.number} in 3D`} />
      {failed && <div className={c.mapMessage} role="status"><strong>The 3D view couldn&apos;t start</strong><span>Close every Chrome window and open Chrome again, or type chrome://restart in the address bar.</span></div>}
      {!failed && !ready && <div className={c.mapMessage} role="status"><span>Loading the photo and the hills</span></div>}
      {own.some((f) => f.source === "osm") && <span className={c.osmCredit}>{OSM_ATTRIBUTION}</span>}
    </div>
  </div>;
}
