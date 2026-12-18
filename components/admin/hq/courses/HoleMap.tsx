"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { bearingDegrees } from "@/lib/platform/golfGps/distance";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { geometryPositions, toCoordinate, type CourseMapFeature, type MapFeatureKind } from "@/lib/platform/golfGps/courseMap/features";
import { loadMapLibre } from "@/lib/platform/golfGps/loadMapLibre";
import { OSM_ATTRIBUTION } from "@/lib/platform/golfGps/providers/openStreetMap/client";
import { usgsSatelliteStyle } from "@/lib/platform/golfGps/usgsImagery";
import c from "./coursePage.module.css";

/** One color per kind of shape, used by the map, the drawing tools and the Wrapped preview. */
export const KIND_COLORS: Record<MapFeatureKind, string> = {
  tee: "#dcc495", green: "#3fae6a", hole_line: "#fbf8f1", fairway: "#7fc98f", bunker: "#f1e3b8", water: "#4a90d9", penalty_area: "#d9534a",
  trees: "#1f6b3a", tree: "#1f6b3a", bushes: "#6f8f3a", cart_path: "#c9c9c9", course_boundary: "#ffffff", out_of_bounds: "#ffffff",
};
export const featureColor = (f: Pick<CourseMapFeature, "kind" | "penaltyColor">) => (f.kind === "penalty_area" && f.penaltyColor === "yellow" ? "#e8c840" : KIND_COLORS[f.kind]);

export interface HoleMapHandle { map: MapLibreMap; maplibre: typeof import("maplibre-gl") }

/** Where the hole starts and ends (from its hole line) and the compass direction of play. Null when it has no line yet. */
export function holeAxis(hole: HoleView): { start: GolfCoordinate; end: GolfCoordinate; bearing: number } | null {
  const line = hole.features.find((f) => f.kind === "hole_line" && f.holes.includes(hole.number));
  if (!line || line.geometry.type !== "LineString") return null;
  const start = toCoordinate(line.geometry.coordinates[0]), end = toCoordinate(line.geometry.coordinates[line.geometry.coordinates.length - 1]);
  return { start, end, bearing: bearingDegrees(start, end) };
}

const OUTLINED: ExpressionSpecification = ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]];
const DASHED_KINDS = ["course_boundary", "out_of_bounds"];

/**
 * The shared hole map for HQ Courses: free USGS aerial photos (never Google's) with the hole's shapes on top, turned so
 * the tee is at the bottom and the green at the top. A hole with no tee or green yet opens on the course, north up.
 * OpenStreetMap's shapes get a dashed outline, ours a solid one. `skip` leaves shapes out (the drawing tools draw their
 * own); `onReady` hands the live map to whatever is layered on top; `recenter` re-frames the hole when it changes.
 */
export function HoleMap({ view, hole, skip, onReady, recenter = 0, label, children }: {
  view: CourseView;
  hole: HoleView;
  skip?: (feature: CourseMapFeature) => boolean;
  onReady?: (handle: HoleMapHandle | null) => void;
  recenter?: number;
  label: string;
  children?: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [handle, setHandle] = useState<HoleMapHandle | null>(null);
  const [failed, setFailed] = useState<"graphics" | "other" | null>(null);
  const holeRef = useRef(hole);
  useEffect(() => { holeRef.current = hole; }, [hole]);
  const onReadyRef = useRef(onReady);
  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let created: MapLibreMap | null = null;
    // The map is drawn by the graphics card (WebGL). A browser with that turned off can't show it at all.
    const probe = document.createElement("canvas");
    const fail = () => { if (!cancelled) setFailed(probe.getContext("webgl2") || probe.getContext("webgl") ? "other" : "graphics"); };
    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      const map = created = new maplibre.Map({
        container: containerRef.current, style: usgsSatelliteStyle("#102a20", { bigTiles: true }), attributionControl: { compact: false },
        pitchWithRotate: false, touchPitch: false, maxPitch: 0, renderWorldCopies: false, center: [-98, 39], zoom: 3,
        // Auto-Trace reads the photo's pixels off the screen (owner 2026-12-18).
        canvasContextAttributes: { preserveDrawingBuffer: true },
      });
      map.on("load", () => {
        if (cancelled) return;
        map.addSource("shapes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "shape-fill", type: "fill", source: "shapes", filter: ["all", OUTLINED, ["!", ["in", ["get", "kind"], ["literal", DASHED_KINDS]]]],
          paint: { "fill-color": ["get", "color"], "fill-opacity": 0.32 } });
        map.addLayer({ id: "shape-outline", type: "line", source: "shapes", filter: ["all", OUTLINED, ["==", ["get", "dashed"], false]],
          paint: { "line-color": ["get", "color"], "line-width": 2 } });
        map.addLayer({ id: "shape-outline-dashed", type: "line", source: "shapes", filter: ["all", OUTLINED, ["==", ["get", "dashed"], true]],
          paint: { "line-color": ["get", "color"], "line-width": 2, "line-dasharray": [2, 1.5] } });
        map.addLayer({ id: "shape-line", type: "line", source: "shapes", filter: ["==", ["geometry-type"], "LineString"],
          paint: { "line-color": ["get", "color"], "line-width": 2.5, "line-opacity": 0.9 } });
        map.addLayer({ id: "shape-point", type: "circle", source: "shapes", filter: ["==", ["geometry-type"], "Point"],
          paint: { "circle-color": ["get", "color"], "circle-radius": 6, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1.5 } });
        setHandle({ map, maplibre });
      });
      map.on("error", (event) => { if (!map.loaded() && /webgl/i.test(String(event.error?.message))) fail(); });
    }).catch(fail);
    return () => { cancelled = true; setHandle(null); created?.remove(); };
  }, []);

  useEffect(() => { onReadyRef.current?.(handle); return () => onReadyRef.current?.(null); }, [handle]);

  // The shapes, redrawn whenever they change.
  useEffect(() => {
    if (!handle) return;
    (handle.map.getSource("shapes") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: hole.features.filter((f) => !skip?.(f)).map((f) => ({
        type: "Feature" as const, geometry: f.geometry as GeoJSON.Geometry,
        properties: { kind: f.kind, color: featureColor(f), dashed: f.source === "osm" || DASHED_KINDS.includes(f.kind) },
      })),
    });
  }, [handle, hole.features, skip]);

  // Frame the hole: once per hole (and per Re-center press), never when a shape is saved. A hole with no tee-to-green
  // line yet opens on the course itself, north up, whatever else is drawn on it.
  const courseLat = view.location?.lat, courseLng = view.location?.lng;
  useEffect(() => {
    if (!handle) return;
    const { map, maplibre } = handle;
    const current = holeRef.current;
    const axis = holeAxis(current);
    const positions = current.features.filter((f) => f.holes.includes(current.number)).flatMap((f) => geometryPositions(f.geometry));
    if (!axis || !positions.length) {
      if (courseLat !== undefined && courseLng !== undefined) map.jumpTo({ center: [courseLng, courseLat], zoom: 16, bearing: 0 });
      return;
    }
    const bounds = positions.reduce((box, p) => box.extend(p), new maplibre.LngLatBounds(positions[0], positions[0]));
    map.fitBounds(bounds, { bearing: axis.bearing, padding: 60, animate: false, maxZoom: 19 });
  }, [handle, view.id, courseLat, courseLng, hole.number, recenter]);

  const showsOsm = hole.features.some((f) => f.source === "osm");
  return <div className={c.mapBox}>
    <div ref={containerRef} className={c.map} role="application" aria-label={label} />
    {failed === "graphics" && <div className={c.mapMessage} role="status"><strong>This browser can&apos;t draw the map</strong>
      <span>Chrome has switched its graphics off for now (this happens after a graphics hiccup, even with acceleration turned on). Close every Chrome window and open Chrome again, or type chrome://restart in the address bar.</span></div>}
    {failed === "other" && <div className={c.mapMessage} role="status"><strong>The map couldn&apos;t load</strong><span>Check the internet connection, then refresh the page.</span></div>}
    {!failed && !handle && <div className={c.mapMessage} role="status"><span>Loading the photo map</span></div>}
    {showsOsm && <span className={c.osmCredit}>{OSM_ATTRIBUTION}</span>}
    {children}
  </div>;
}
