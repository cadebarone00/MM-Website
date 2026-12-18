"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Marker } from "maplibre-gl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { distanceYards } from "@/lib/platform/golfGps/distance";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { CourseMapFeature } from "@/lib/platform/golfGps/courseMap/features";
import { autoHoleLine, defaultTarget, featureCenter, greenFromPoint } from "@/lib/platform/golfGps/courseMap/measurements";
import c from "./coursePage.module.css";
import { HoleMap, type HoleMapHandle } from "./HoleMap";

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "TH" : ["TH", "ST", "ND", "RD"][n % 10] ?? "TH"}`;
const midpoint = (a: GolfCoordinate, b: GolfCoordinate): [number, number] => [(a.lng + b.lng) / 2, (a.lat + b.lat) / 2];
const lngLat = (p: GolfCoordinate): [number, number] => [p.lng, p.lat];

/**
 * What players will see on the app's GPS screen, rebuilt here for checking a hole (on USGS photos; the app uses
 * Google's). The player stands on the chosen tee box (always labeled "From tee"): one target circle to drag, a yardage
 * bubble on each leg (tee to target, target to green center), and front / center / back measured along the player's own
 * line into the green.
 */
export function HoleGpsPreview({ view, hole, onHole }: { view: CourseView; hole: HoleView; onHole: (hole: number) => void }) {
  const own = useMemo(() => hole.features.filter((f) => f.holes.includes(hole.number)), [hole]);
  const tees = useMemo(() => own.filter((f) => f.kind === "tee"), [own]);
  /** This hole with every other hole's shapes drawn too (hole lines aside), so the holes next door are in the picture. */
  const withNeighbors = useMemo<HoleView>(() => ({ ...hole, features: [...new Map([...hole.features, ...view.holes.flatMap((h) => h.features.filter((f) => f.kind !== "hole_line"))].map((f) => [f.id, f])).values()] }), [hole, view.holes]);
  const green = own.find((f) => f.kind === "green");
  const teeName = (tee: CourseMapFeature, index: number) =>
    tee.teeSetKeys?.map((key) => view.teeSets.find((set) => set.key === key)?.name ?? key).join(" / ") || (tees.length > 1 ? `Tee box ${index + 1}` : "Tee box");

  // Start on the back tee: the one farthest from the green.
  const backTee = useMemo(() => {
    if (!green || !tees.length) return 0;
    const pin = featureCenter(green);
    return tees.reduce((far, tee, i) => (distanceYards(featureCenter(tee), pin) > distanceYards(featureCenter(tees[far]), pin) ? i : far), 0);
  }, [tees, green]);
  // The tee picked and the target dragged belong to one hole (and one tee): on another, they start over.
  const [picked, setPicked] = useState<{ hole: number; index: number } | null>(null);
  const teeIndex = picked?.hole === hole.number && picked.index < tees.length ? picked.index : backTee;
  const [moved, setMoved] = useState<{ key: string; point: GolfCoordinate } | null>(null);
  const targetKey = `${view.id}:${hole.number}:${teeIndex}`;
  const [recenter, setRecenter] = useState(0);
  const [handle, setHandle] = useState<HoleMapHandle | null>(null);

  const tee = tees[teeIndex] ?? tees[0];
  const spot = useMemo(() => (tee ? featureCenter(tee) : null), [tee]);
  const pin = useMemo(() => (green ? featureCenter(green) : null), [green]);
  // The line the target starts on: the hole's stored line, or a straight one from this tee.
  const line = useMemo(() => {
    const storedLine = own.find((f) => f.kind === "hole_line" && f.source !== "auto");
    const from = storedLine ?? (tee ? autoHoleLine(hole.number, own.filter((f) => f.kind !== "hole_line" && (f.kind !== "tee" || f === tee))) : null);
    return from?.geometry.type === "LineString" ? from.geometry.coordinates : null;
  }, [own, tee, hole.number]);
  const startTarget = useMemo(() => (line ? defaultTarget(hole.par, line) : null), [line, hole.par]);
  const target = moved?.key === targetKey ? moved.point : startTarget;
  const targetKeyRef = useRef(targetKey);
  useEffect(() => { targetKeyRef.current = targetKey; }, [targetKey]);

  // The target circle, the two lines and the two yardage bubbles, drawn on the shared map.
  const markers = useRef<{ target?: Marker; first?: Marker; second?: Marker; player?: Marker }>({});
  useEffect(() => {
    if (!handle) return;
    const { map } = handle;
    map.addSource("gps-lines", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({ id: "gps-lines", type: "line", source: "gps-lines", paint: { "line-color": "#ffffff", "line-width": 2.5 } });
    const live = markers.current;
    return () => { Object.values(live).forEach((m) => m?.remove()); markers.current = {}; };
  }, [handle]);
  useEffect(() => {
    if (!handle || !spot || !pin || !target) return;
    const { map, maplibre } = handle;
    const live = markers.current;
    const element = (className: string) => { const div = document.createElement("div"); div.className = className; return div; };
    if (!live.target) {
      live.target = new maplibre.Marker({ element: element(c.gpsTarget), draggable: true }).setLngLat(lngLat(target)).addTo(map);
      live.target.on("drag", () => { const p = live.target!.getLngLat(); setMoved({ key: targetKeyRef.current, point: { lat: p.lat, lng: p.lng } }); });
    }
    live.target.setLngLat(lngLat(target));
    live.player ??= new maplibre.Marker({ element: element(c.gpsPlayer) });
    live.player.setLngLat(lngLat(spot)).addTo(map);
    live.first ??= new maplibre.Marker({ element: element(`${c.gpsBubble} ${c.gpsBubbleBig}`) });
    live.second ??= new maplibre.Marker({ element: element(c.gpsBubble) });
    live.first.setLngLat(midpoint(spot, target)).addTo(map).getElement().textContent = String(distanceYards(spot, target));
    live.second.setLngLat(midpoint(target, pin)).addTo(map).getElement().textContent = String(distanceYards(target, pin));
    (map.getSource("gps-lines") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: [
      { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [lngLat(spot), lngLat(target), lngLat(pin)] } },
    ] });
  }, [handle, spot, pin, target]);

  if (!tee || !green || !spot || !pin) return <div className={c.comingSoon}><strong>Map the tee and green first</strong><p>GPS needs to know where this hole starts and ends. Draw them on the Map tab.</p></div>;

  const ends = greenFromPoint(green, spot);
  const cardYards = hole.tees.find((t) => tee.teeSetKeys?.includes(t.teeSetKey))?.yardage;
  const step = (by: number) => { const next = view.holes[view.holes.findIndex((h) => h.number === hole.number) + by]; if (next) onHole(next.number); };

  return <div className={c.gps}>
    <div className={c.toolOptions}>
      <span>Playing from</span>
      <select className={c.textBox} value={teeIndex} onChange={(event) => setPicked({ hole: hole.number, index: Number(event.target.value) })} aria-label="Tee box">
        {tees.map((t, i) => <option key={t.id} value={i}>{teeName(t, i)}</option>)}
      </select>
      <button className={c.toolButton} onClick={() => { setMoved(null); setRecenter((n) => n + 1); }}>Re-center</button>
      <em>Drag the white circle to move the target.</em>
    </div>
    <HoleMap view={view} hole={withNeighbors} onReady={setHandle} recenter={recenter} label={`GPS preview of hole ${hole.number}, tee at the bottom`}>
      <div className={c.gpsHeader}>
        <button onClick={() => step(-1)} aria-label="Previous hole"><ChevronLeft size={16} /></button>
        <strong>{ordinal(hole.number)}</strong>
        <button onClick={() => step(1)} aria-label="Next hole"><ChevronRight size={16} /></button>
      </div>
      <div className={c.gpsFacts}>
        <span>Par {hole.par}</span>
        <span>{cardYards ?? distanceYards(spot, pin)} yds{cardYards === undefined && " measured"}</span>
        {hole.strokeIndex !== undefined && <span>Index {hole.strokeIndex}</span>}
      </div>
      <div className={c.gpsGreen} aria-label="Yards to the back, center and front of the green, from the tee">
        <small>From tee</small>
        <span>{ends ? distanceYards(spot, ends.back) : "–"}</span>
        <strong>{distanceYards(spot, ends?.center ?? pin)}</strong>
        <span>{ends ? distanceYards(spot, ends.front) : "–"}</span>
      </div>
    </HoleMap>
  </div>;
}
