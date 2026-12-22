"use client";
import { useEffect, useRef, useState } from "react";
import type { CourseHit } from "@/lib/platform/golfGps/courseRefs";
import { loadMapLibre } from "@/lib/platform/golfGps/loadMapLibre";
import "maplibre-gl/dist/maplibre-gl.css";
import styles from "./Discover.module.css";

/** Coordinates come from the course library; no location is inferred from a name. */
export function DiscoverMap({ courses, onSelect }: { courses: CourseHit[]; onSelect: (course: CourseHit) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let disposed = false;
    let map: import("maplibre-gl").Map | null = null;
    const points = courses.filter((c): c is CourseHit & { latitude: number; longitude: number } => typeof c.latitude === "number" && Number.isFinite(c.latitude) && Math.abs(c.latitude) <= 90 && typeof c.longitude === "number" && Number.isFinite(c.longitude) && Math.abs(c.longitude) <= 180);
    if (!points.length || !container.current) return;
    void loadMapLibre().then(maplibre => {
      if (disposed || !container.current) return;
      map = new maplibre.Map({ container: container.current, center: [points[0].longitude, points[0].latitude], zoom: 10, style: { version: 8, sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>' } }, layers: [{ id: "osm", type: "raster", source: "osm" }] }, attributionControl: { compact: true } });
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      const bounds = new maplibre.LngLatBounds();
      for (const course of points) {
        const button = document.createElement("button");
        button.className = styles.mapMarker;
        button.type = "button";
        button.setAttribute("aria-label", `View ${course.name}`);
        button.textContent = "●";
        button.addEventListener("click", () => onSelectRef.current(course));
        new maplibre.Marker({ element: button }).setLngLat([course.longitude, course.latitude]).addTo(map);
        bounds.extend([course.longitude, course.latitude]);
      }
      if (points.length > 1) map.fitBounds(bounds, { padding: 55, maxZoom: 12, duration: 0 });
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; map?.remove(); };
  }, [courses]);
  return <div><div className={styles.mapCanvas} ref={container} aria-label="Map of courses with available coordinates" />{failed && <p role="status" className={styles.helper}>Couldn’t load the map. Course details remain available in the list.</p>}</div>;
}
