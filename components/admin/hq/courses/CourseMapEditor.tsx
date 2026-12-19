"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TerraDraw, TerraDrawFreehandLineStringMode, TerraDrawFreehandMode, TerraDrawLineStringMode, TerraDrawPointMode, TerraDrawPolygonMode, TerraDrawSelectMode } from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import type { FeatureRevision } from "@/lib/platform/golfGps/courseMap/courseMapStore";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { GEOMETRY_FOR_KIND, joinPiece, kindName, MAP_FEATURE_KINDS, toCoordinate, untangleRing, type Position, type CourseMapFeature, type MapFeatureKind, type MapGeometry } from "@/lib/platform/golfGps/courseMap/features";
import { featureCenter, presetFor, SHAPE_PRESETS, smoothShape, teeBox, transformShape, type ShapeChoice } from "@/lib/platform/golfGps/courseMap/measurements";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { AUTO_TRACE_LOOSER, AUTO_TRACE_TIGHTER, AUTO_TRACE_TOLERANCE, clampTolerance, traceRegion, type Pixels } from "@/lib/platform/golfGps/courseMap/autoTrace";
import { distanceMeters } from "@/lib/platform/golfGps/distance";
import { courseApi, NOT_SET_UP_NOTE } from "./courseApi";
import { KIND_LABELS } from "./courseLabels";
import { featureColor, holeAxis, HoleMap, KIND_COLORS, type HoleMapHandle } from "./HoleMap";
import { MapAddressSearch } from "./MapAddressSearch";
import { teeColor } from "./ScorecardTab";

/** The photo product every shape here is drawn on (free USGS aerial photos, public domain). Never Google's. */
const IMAGERY = { product: "USGSImageryOnly" };
type Hex = `#${string}`;
type DrawnFeature = NonNullable<ReturnType<TerraDraw["getSnapshotFeature"]>>;
const hex = (color: string) => color as Hex;

/** The drawing tool for each kind: an outline, a line, or a single click. A tee is one click that drops a box. */
const drawMode = (kind: MapFeatureKind) => (kind === "tee" || kind === "tree" ? "point" : GEOMETRY_FOR_KIND[kind][0] === "LineString" ? "linestring" : "polygon");
/** The same tool drawn freehand: one sweep of the mouse along the edge, not a click per corner. A single click stays a single click. */
const toolMode = (kind: MapFeatureKind, freehand: boolean, choice?: ShapeChoice) => {
  // A preset shape is one click. "Draw It Myself" traces the edge (tees included): by clicking points or freehand.
  if (presetOn(kind, choice) || (choice === "auto" && AUTO_KINDS.includes(kind))) return "point";
  const mode = kind === "tee" ? "polygon" : drawMode(kind);
  // Freehand traces in pieces (owner 2026-12-18): each stroke is a line; Done joins them into the outline.
  if (!freehand || mode === "point") return mode;
  // Mac (owner 2026-12-18, back to how it was): click, move along the edge, click to finish; dragging still moves the map.
  // Touch screen: traced in pieces with the finger / Pencil (lifting ends a piece), Done joins them.
  return onTouchScreen() ? "freehand-linestring" : mode === "polygon" ? "freehand" : "freehand-linestring";
};
/** iPad / phone: the main pointer is a finger or Pencil, not a mouse. */
const onTouchScreen = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
/** Preset shapes (owner 2026-12-17): a kind with a preset picked is one click that drops the shape. */
const presetOn = (kind: MapFeatureKind, choice?: ShapeChoice) => !!choice && choice !== "draw" && choice !== "auto" && !!SHAPE_PRESETS[kind as "tee"];
const SHAPE_NAMES: Record<ShapeChoice, string> = { rectangle: "Rectangle", square: "Square", oval: "Oval", circle: "Circle", draw: "Draw It Myself", auto: "Auto-Trace" };
/** Auto-Trace (owner 2026-12-18): tap inside one of these on the photo and its outline is found from the colors. */
const AUTO_KINDS: MapFeatureKind[] = ["green", "bunker", "water", "penalty_area", "fairway", "tee"];
const autoOn = (kind: MapFeatureKind, choice?: ShapeChoice) => choice === "auto" && AUTO_KINDS.includes(kind);
/** The Shape dropdown's choices for a kind (empty = no dropdown). */
const shapeChoices = (kind: MapFeatureKind): ShapeChoice[] => {
  const presets = SHAPE_PRESETS[kind as "tee"]?.shapes ?? [];
  return presets.length || AUTO_KINDS.includes(kind) ? ["draw", ...(AUTO_KINDS.includes(kind) ? ["auto" as const] : []), ...presets] : [];
};
/**
 * How Auto-Trace tidies each kind, in meters on the ground (owner 2026-12-18: fairway edges were lumpy from tree
 * shadows). gap: bites narrower than about twice this are filled. smoothing: how far along the edge wobble is averaged.
 * detail: smallest wiggle kept.
 */
type AutoTidy = { gap: number; smoothing: number; detail: number; look?: "sand" | "grass"; blur?: number; shadow?: number; neck?: number };
const AUTO_TIDY: Partial<Record<MapFeatureKind, AutoTidy>> = {
  // look: what the area looks like (grass = lighter patches count, darker rough doesn't; sand = tree shadows count).
  // blur: meters of speckle evened out first. shadow: how far (meters) a shadow may run across sand.
  // neck: strips narrower than about twice this (meters) are snipped off, so a light patch can't lead into the rough.
  fairway: { gap: 4, smoothing: 4, detail: 0.6, look: "grass", blur: 0.6, neck: 5 },
  water: { gap: 2, smoothing: 1.5, detail: 0.4 },
  penalty_area: { gap: 2, smoothing: 1.5, detail: 0.4 },
  green: { gap: 1.2, smoothing: 1, detail: 0.25, look: "grass", blur: 0.3 },
  tee: { gap: 0.5, smoothing: 0.4, detail: 0.15, look: "grass", blur: 0.3 },
  bunker: { gap: 0.8, smoothing: 0.5, detail: 0.15, look: "sand", shadow: 15 },
};
const TIDY_DEFAULT: AutoTidy = { gap: 0.5, smoothing: 0.4, detail: 0.15 };
/** Most an auto-traced shape may span corner to corner (anything bigger leaked into the rough). Fairways run long. */
const autoMaxMeters = (kind: MapFeatureKind) => (kind === "fairway" ? 600 : kind === "water" ? 450 : 275);
/** The photo layers; every other layer (our shapes, OpenStreetMap's, the drawing tool's) is hidden while the photo is read. */
const PHOTO_LAYERS = new Set(["background", "usgs", "sharp"]);
/** Reads the photo pixels on screen with every drawn shape hidden for a moment, so only the photo's colors count. */
async function readPhoto(map: HoleMapHandle["map"]): Promise<Pixels> {
  const hidden: string[] = [];
  for (const layer of map.getStyle().layers) {
    if (PHOTO_LAYERS.has(layer.id) || map.getLayoutProperty(layer.id, "visibility") === "none") continue;
    map.setLayoutProperty(layer.id, "visibility", "none");
    hidden.push(layer.id);
  }
  try {
    await new Promise<void>((done) => { map.once("render", () => done()); map.triggerRepaint(); });
    const canvas = map.getCanvas(), copy = document.createElement("canvas");
    copy.width = canvas.width; copy.height = canvas.height;
    const ctx = copy.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("no 2d");
    ctx.drawImage(canvas, 0, 0);
    const { data, width, height } = ctx.getImageData(0, 0, copy.width, copy.height);
    return { data, width, height };
  } finally {
    for (const id of hidden) map.setLayoutProperty(id, "visibility", "visible");
  }
}
const START_SHAPES = Object.fromEntries(Object.entries(SHAPE_PRESETS).map(([kind, p]) => [kind, p!.initial])) as Partial<Record<MapFeatureKind, ShapeChoice>>;
/** Shapes of ours the drawing tool can hold (it has no multi-part outlines; those stay on the plain map). */
const editable = (f: CourseMapFeature) => f.source === "balata" && f.geometry.type !== "MultiPolygon";
type EditorUi = { hole: number; tool: MapFeatureKind | null; confirm: MapFeatureKind | null; message: string };
const CLEAN_UI: Omit<EditorUi, "hole"> = { tool: null, confirm: null, message: "" };
/** The drawing tool takes at most 9 decimals (well under a millimeter). Marks clicked on the map come with more. */
const trimmed = (value: unknown): unknown => (typeof value === "number" ? Number(value.toFixed(9)) : Array.isArray(value) ? value.map(trimmed) : value);
const forTool = (geometry: MapGeometry) => ({ ...geometry, coordinates: trimmed(geometry.coordinates) }) as MapGeometry;
const selectFlags = {
  polygon: { feature: { draggable: true, rotateable: true, scaleable: true, coordinates: { midpoints: true, draggable: true, deletable: true } } },
  linestring: { feature: { draggable: true, coordinates: { midpoints: true, draggable: true, deletable: true } } },
  point: { feature: { draggable: true } },
};

/**
 * The Map tab: draw and fix a hole's shapes over the USGS photo. Our shapes are saved in our own table; OpenStreetMap's
 * are shown but never edited. Per course and kind it's one or the other (never mixed), so drawing a kind OpenStreetMap
 * already has first asks to replace theirs for the whole course, and theirs are hidden while ours are drawn.
 */
export function CourseMapEditor({ view, hole, reload, focus, onNew3d }: {
  view: CourseView; hole: HoleView; reload: () => Promise<void>;
  /** "New 3D": everything saved so far is read back and the 3D view is rebuilt from it, all at once. */
  onNew3d?: () => void;
  /** A kind picked in the checklist: select one of our shapes of that kind (the next one on each new pick), or start drawing it when there is none. */
  focus?: { kind: MapFeatureKind; n: number } | null;
}) {
  const [handle, setHandle] = useState<HoleMapHandle | null>(null);
  const [draw, setDraw] = useState<TerraDraw | null>(null);
  // The tool in hand, the question on screen and the last message belong to one hole: on another hole they start over.
  const [ui, setUi] = useState<EditorUi>({ hole: hole.number, ...CLEAN_UI });
  const { tool, confirm, message } = ui.hole === hole.number ? ui : CLEAN_UI;
  // A selection only counts for the shapes it was made on: after a save (new shapes) it's gone.
  const [selection, setSelection] = useState<{ id: string; of: CourseMapFeature[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [teeSets, setTeeSets] = useState<string[]>([]);
  const [penaltyColor, setPenaltyColor] = useState<"red" | "yellow">("red");
  const [recenter, setRecenter] = useState(0);
  const [freehand, setFreehand] = useState(false);
  // The preset shape picked per kind; kept while you work so the next tee / green / bunker uses it too.
  const [shapes, setShapes] = useState<Partial<Record<MapFeatureKind, ShapeChoice>>>(START_SHAPES);
  // Freehand pieces traced so far (owner 2026-12-18): lifting the Pencil ends a piece, not the shape. `paths` holds the
  // joined path after each piece (so Undo Piece just steps back), `ids` the pieces the drawing tool is showing.
  const pieces = useRef<{ ids: string[]; paths: Position[][] }>({ ids: [], paths: [] });
  const [pieceCount, setPieceCount] = useState(0);
  // The last auto-traced shape, so Tighter / Looser can redo the same tap.
  const [lastAuto, setLastAuto] = useState<{ id: string; revision: number; kind: MapFeatureKind; at: [number, number]; tolerance: number } | null>(null);
  const autoQueue = useRef(Promise.resolve());
  const autoRef = useRef<(kind: MapFeatureKind, at: [number, number], tolerance: number, replace: { id: string; revision: number } | null) => void>(() => {});

  /** Our shapes on this hole, by id: what the drawing tool is holding. */
  // The whole course stays on the map whichever hole you're on: every hole's shapes, each once.
  const everything = useMemo(() => [...new Map(view.holes.flatMap((h) => h.features).map((f) => [f.id, f])).values()], [view.holes]);
  const mapHole = useMemo<HoleView>(() => ({ ...hole, features: everything }), [hole, everything]);
  const ours = useMemo(() => new Map(everything.filter(editable).map((f) => [f.id, f])), [everything]);
  /** The geometry last saved (or sent to be saved) per shape, so one change is never saved twice. */
  const savedGeometry = useRef(new Map<string, string>());
  /** Swaps in a new shape for one of ours (turn / resize buttons) and saves it quietly. Set once the drawing tool starts. */
  const reshape = useRef<(id: string, next: DrawnFeature["geometry"]) => void>(() => {});
  // The drawing tool's callbacks outlive renders, so they read the latest values from here.
  const latest = useRef({ view, hole, tool, teeSets, penaltyColor, reload, ours, freehand, shapes });
  useEffect(() => { latest.current = { view, hole, tool, teeSets, penaltyColor, reload, ours, freehand, shapes }; });

  const patch = useCallback((change: Partial<typeof CLEAN_UI>) => setUi((now) => {
    const number = latest.current.hole.number;
    return { ...(now.hole === number ? now : { hole: number, ...CLEAN_UI }), ...change };
  }), []);
  const setTool = useCallback((kind: MapFeatureKind | null) => patch({ tool: kind }), [patch]);
  const setConfirm = (kind: MapFeatureKind | null) => patch({ confirm: kind });
  const setMessage = useCallback((text: string) => patch({ message: text }), [patch]);
  const fail = useCallback((e: unknown) => setMessage((e as Error).message), [setMessage]);

  /**
   * Undo (owner 2026-12-18): every change made on this tab, newest last. `back` is the saved version to go back to
   * (a reshape, a move, a delete); none means the shape was new, so undoing it deletes it. Nothing is ever lost:
   * an undo is saved as one more version in the shape's History.
   */
  const undoSteps = useRef<{ id: string; back?: number }[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const remember = useCallback((step: { id: string; back?: number }) => {
    undoSteps.current = [...undoSteps.current.slice(-99), step];
    setUndoCount(undoSteps.current.length);
  }, []);

  /** Saves a drawing (new, or a new version) and refreshes the page's data. */
  const save = useCallback(async (body: Record<string, unknown>): Promise<CourseMapFeature | null> => {
    setBusy(true);
    let saved: CourseMapFeature | null = null;
    try {
      saved = (await courseApi<{ feature: CourseMapFeature }>(`/${latest.current.view.id}/features`, { method: "PUT", body: { ...body, imagery: IMAGERY } })).feature;
      setMessage("");
      if (typeof body.id !== "string") remember({ id: saved.id });
      else if (typeof body.expectedRevision === "number") remember({ id: body.id, back: body.expectedRevision });
    } catch (e) {
      fail(e);
    }
    await latest.current.reload(); // also puts back the saved version when the save was refused
    setBusy(false);
    return saved;
  }, [fail, setMessage, remember]);

  /**
   * Reshaping or moving a shape saves QUIETLY: one at a time, in the order made, with no page refresh and nothing
   * redrawn, so editing stays smooth. The checklist and the 3D view catch up when you press New 3D (or change tab).
   * Each save uses the version number the last one handed back.
   */
  const versions = useRef(new Map<string, number>());
  const saving = useRef<Promise<void>>(Promise.resolve());
  const [unsaved, setUnsaved] = useState(0);
  const saveQuietly = useCallback((id: string, body: Record<string, unknown>) => {
    setUnsaved((n) => n + 1);
    saving.current = saving.current.then(async () => {
      try {
        const before = versions.current.get(id) ?? latest.current.ours.get(id)?.revision;
        const { feature } = await courseApi<{ feature: CourseMapFeature }>(`/${latest.current.view.id}/features`, { method: "PUT",
          body: { ...body, id, expectedRevision: before, imagery: IMAGERY } });
        if (feature.revision) versions.current.set(id, feature.revision);
        if (before) remember({ id, back: before });
      } catch (e) {
        fail(e);
        await latest.current.reload(); // put back what's really saved
      }
      setUnsaved((n) => n - 1);
    });
    return saving.current;
  }, [fail, remember]);

  // Start the drawing tool on the live map.
  useEffect(() => {
    if (!handle) return;
    const color = (feature: DrawnFeature) => {
      const kind = (feature.properties.kind as MapFeatureKind | undefined) ?? latest.current.tool;
      const penalty = feature.properties.penaltyColor as "red" | "yellow" | undefined;
      return hex(kind ? featureColor({ kind, penaltyColor: penalty ?? latest.current.penaltyColor }) : KIND_COLORS.hole_line);
    };
    const td = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({ map: handle.map as never }),
      modes: [
        new TerraDrawPolygonMode({ styles: { fillColor: color, fillOpacity: 0.32, outlineColor: color, outlineWidth: 2 } }),
        new TerraDrawLineStringMode({ styles: { lineStringColor: color, lineStringWidth: 3 } }),
        new TerraDrawPointMode({ styles: { pointColor: color, pointWidth: 6, pointOutlineColor: "#ffffff", pointOutlineWidth: 2 } }),
        new TerraDrawFreehandMode({ minDistance: 10, drawInteraction: onTouchScreen() ? "click-move-or-drag" : "click-move", styles: { fillColor: color, fillOpacity: 0.32, outlineColor: color, outlineWidth: 2 } }),
        new TerraDrawFreehandLineStringMode({ minDistance: 10, drawInteraction: onTouchScreen() ? "click-move-or-drag" : "click-move", styles: { lineStringColor: color, lineStringWidth: 3 } }),
        new TerraDrawSelectMode({ flags: selectFlags, keyEvents: { deselect: "Escape", delete: null, rotate: ["Control", "r"], scale: ["Control", "s"] },
          // Small dots, so a shape with a dot every few yards is still readable: corners solid, the in-between "add a dot here" ones smaller and fainter.
          styles: { selectionPointWidth: 4, selectionPointOutlineWidth: 1.5, midPointWidth: 2.5, midPointOutlineWidth: 1, midPointOpacity: 0.75 } }),
      ],
    });
    td.start();
    td.setMode("select");

    const drawn = (feature: DrawnFeature) => {
      const { hole: onHole, tool: kind, teeSets: tees, penaltyColor: penalty, shapes: picked } = latest.current;
      if (!kind) { td.removeFeatures([feature.id!]); return; }
      if (latest.current.freehand && onTouchScreen() && feature.geometry.type === "LineString") {
        // One freehand piece: keep it on screen and add it to the path; Done turns the path into the shape.
        const p = pieces.current, before = p.paths[p.paths.length - 1] ?? [];
        p.paths.push(joinPiece(before, feature.geometry.coordinates as Position[]));
        p.ids.push(String(feature.id));
        setPieceCount(p.ids.length);
        return;
      }
      let geometry = feature.geometry as MapGeometry;
      if (geometry.type === "Point" && autoOn(kind, picked[kind])) {
        // Auto-Trace: the tap only marks the spot. The tool stays in hand so the next bunker is one more tap.
        td.removeFeatures([feature.id!]);
        autoRef.current(kind, geometry.coordinates as [number, number], AUTO_TRACE_TOLERANCE, null);
        return;
      }
      if (geometry.type === "Point" && SHAPE_PRESETS[kind as "tee"]) {
        const center = toCoordinate(geometry.coordinates), bearing = holeAxis(onHole)?.bearing ?? 0;
        geometry = presetFor(kind, picked[kind] ?? "draw", center, bearing) ?? (kind === "tee" ? teeBox(center, bearing) : geometry);
      }
      // A trace that crosses itself (freehand end running over its start) is fixed here instead of being refused.
      if (geometry.type === "Polygon") geometry = { type: "Polygon", coordinates: [untangleRing(geometry.coordinates[0]), ...geometry.coordinates.slice(1)] };
      // Trees (owner 2026-12-18): the tool stays in hand, so every click drops another tree until you press Done.
      if (kind !== "tree") { setTool(null); td.setMode("select"); }
      void save({ kind, geometry, holes: kind === "course_boundary" ? [] : [onHole.number],
        ...(kind === "tee" && tees.length > 0 && { teeSetKeys: tees }), ...(kind === "penalty_area" && { penaltyColor: penalty }) });
    };
    /** Saves a shape of ours when it was moved, turned, resized or reshaped. */
    const changed = (id: string) => {
      const before = latest.current.ours.get(id), now = td.getSnapshotFeature(id);
      const shape = now && JSON.stringify(now.geometry);
      if (!before || !now || !shape || savedGeometry.current.get(id) === shape) return;
      savedGeometry.current.set(id, shape);
      void saveQuietly(id, { kind: before.kind, geometry: now.geometry, holes: before.holes,
        ...(before.teeSetKeys && { teeSetKeys: before.teeSetKeys }), ...(before.penaltyColor && { penaltyColor: before.penaltyColor }) });
    };
    td.on("finish", (id, context) => {
      clearDot();
      const feature = td.getSnapshotFeature(id);
      if (context.action === "draw") { if (feature) drawn(feature); } else changed(String(id));
    });
    /** The shape the tool is holding right now, if any. */
    let held: string | null = null;
    td.on("select", (id) => { held = String(id); setSelection({ id: String(id), of: latest.current.hole.features }); });
    td.on("deselect", (id) => { if (held === String(id)) held = null; clearDot(); changed(String(id)); setSelection(null); });

    // Pick one dot, then Backspace (or Delete) removes it and its two neighbors join up.
    let dot: { id: string; index: number } | null = null;
    const ring = document.createElement("div");
    ring.className = c.pickedDot;
    const dotMarker = new handle.maplibre.Marker({ element: ring });
    function clearDot() { dot = null; dotMarker.remove(); }
    /** A shape's corners in order (an outline's closing point left off). */
    const corners = (geometry: DrawnFeature["geometry"]): [number, number][] =>
      (geometry.type === "Polygon" ? geometry.coordinates[0].slice(0, -1) : geometry.type === "LineString" ? geometry.coordinates : []) as [number, number][];
    const onDotClick = (event: { point: { x: number; y: number } }) => {
      const feature = held && td.getMode() === "select" ? td.getSnapshotFeature(held) : undefined;
      if (!feature || !held) { clearDot(); return; }
      const points = corners(feature.geometry);
      let best = -1, nearest = 12;
      points.forEach((point, i) => {
        const on = handle.map.project(point), away = Math.hypot(on.x - event.point.x, on.y - event.point.y);
        if (away < nearest) { nearest = away; best = i; }
      });
      if (best < 0) { clearDot(); return; }
      dot = { id: held, index: best };
      dotMarker.setLngLat(points[best]).addTo(handle.map);
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.key !== "Backspace" && event.key !== "Delete") || !dot) return;
      const typing = event.target as HTMLElement | null;
      if (typing && (typing.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(typing.tagName))) return;
      const feature = td.getSnapshotFeature(dot.id);
      if (!feature) { clearDot(); return; }
      event.preventDefault();
      const points = corners(feature.geometry), geometry = feature.geometry;
      let next: DrawnFeature["geometry"];
      if (geometry.type === "Polygon") {
        if (points.length <= 3) { setMessage("An outline needs at least 3 corners, so this dot has to stay."); return; }
        points.splice(dot.index, 1);
        next = { type: "Polygon", coordinates: [[...points, points[0]], ...geometry.coordinates.slice(1)] };
      } else if (geometry.type === "LineString") {
        if (points.length <= 2) { setMessage("A line needs at least 2 points, so this dot has to stay."); return; }
        points.splice(dot.index, 1);
        next = { type: "LineString", coordinates: points };
      } else return;
      const id = dot.id;
      clearDot();
      try { td.deselectFeature(id); td.updateFeatureGeometry(id, next); td.selectFeature(id); } catch { return; }
      changed(id);
    };
    reshape.current = (id, next) => {
      try { td.deselectFeature(id); td.updateFeatureGeometry(id, next); td.selectFeature(id); } catch { return; }
      changed(id);
    };
    handle.map.on("click", onDotClick);
    window.addEventListener("keydown", onKey);
    // Hover to edit: with no drawing tool in hand, resting the cursor on one of our shapes picks it up, so its dots are
    // there to drag. Where shapes overlap (a green inside a fairway) the smallest one wins. Never switches mid-drag, and
    // a shape stays picked until the cursor reaches another one.
    let hoverAt = 0;
    // Owner 2026-12-18: passing over shapes on the way to the card used to switch the card to them. Now a shape is only
    // picked up after the cursor rests on it, and leaving the map (onto the card) cancels a pending switch.
    let pending: { id: string; timer: ReturnType<typeof setTimeout> } | null = null;
    const cancelPending = () => { if (pending) clearTimeout(pending.timer); pending = null; };
    // Owner 2026-12-18: a pending switch must never fire while a dot or shape is being dragged.
    let pressed = false;
    const onPress = () => { pressed = true; cancelPending(); };
    const onRelease = () => { pressed = false; };
    const span = (feature: DrawnFeature) => {
      const flat = JSON.stringify(feature.geometry.coordinates).match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      const lngs = flat.filter((_, i) => i % 2 === 0), lats = flat.filter((_, i) => i % 2 === 1);
      return (Math.max(...lngs) - Math.min(...lngs)) * (Math.max(...lats) - Math.min(...lats));
    };
    const onHover = (event: { originalEvent: MouseEvent }) => {
      const now = performance.now();
      if (now - hoverAt < 90 || event.originalEvent.buttons !== 0 || td.getMode() !== "select") return;
      hoverAt = now;
      // Reaching for a dot of the shape already picked (dots sit on its edge, often over a neighbor): leave it picked.
      if (td.getFeaturesAtPointerEvent(event.originalEvent, { pointerDistance: 9 }).some((feature) => feature.properties.selectionPoint || feature.properties.midPoint)) { cancelPending(); return; }
      const under = td.getFeaturesAtPointerEvent(event.originalEvent, { ignoreSelectFeatures: true, pointerDistance: 2 })
        .filter((feature) => feature.id !== undefined && latest.current.ours.has(String(feature.id)));
      if (!under.length || under.some((feature) => feature.properties.selected)) { cancelPending(); return; }
      const smallest = under.reduce((best, feature) => (span(feature) < span(best) ? feature : best));
      const id = String(smallest.id);
      if (pending?.id === id) return;
      cancelPending();
      // Nothing picked yet: pick it straight away. Switching away from a picked shape waits for the cursor to rest.
      const pickUp = () => { pending = null; if (pressed) return; try { if (td.getMode() !== "select") return; if (held && held !== id) td.deselectFeature(held); td.selectFeature(id); } catch { /* it was removed a moment ago */ } };
      if (!held) { pickUp(); return; }
      pending = { id, timer: setTimeout(pickUp, 350) };
    };
    handle.map.on("mousemove", onHover);
    handle.map.on("mouseout", cancelPending);
    const surface = handle.map.getCanvasContainer();
    surface.addEventListener("pointerdown", onPress, true);
    window.addEventListener("pointerup", onRelease, true);
    window.addEventListener("pointercancel", onRelease, true);
    // Handed over a moment later, once this effect has finished.
    queueMicrotask(() => setDraw(td));
    return () => { cancelPending(); surface.removeEventListener("pointerdown", onPress, true); window.removeEventListener("pointerup", onRelease, true); window.removeEventListener("pointercancel", onRelease, true); handle.map.off("mouseout", cancelPending); handle.map.off("mousemove", onHover); handle.map.off("click", onDotClick); window.removeEventListener("keydown", onKey); dotMarker.remove(); queueMicrotask(() => setDraw((now) => (now === td ? null : now))); try { td.stop(); } catch { /* the map was already removed */ } };
  }, [handle, save, saveQuietly, setTool, setMessage]);

  /** Takes the traced pieces off the map and forgets them. */
  const dropPieces = useCallback(() => {
    const p = pieces.current;
    for (const id of p.ids) { try { draw?.removeFeatures([id]); } catch { /* already cleared */ } }
    pieces.current = { ids: [], paths: [] };
    setPieceCount(0);
  }, [draw]);
  const undoPiece = () => {
    const p = pieces.current, id = p.ids.pop();
    p.paths.pop();
    if (id) { try { draw?.removeFeatures([id]); } catch { /* already cleared */ } }
    setPieceCount(p.ids.length);
  };
  /** Done: the pieces become one outline (or line), saved like any other drawing. */
  const finishPieces = () => {
    const path = pieces.current.paths[pieces.current.paths.length - 1] ?? [];
    if (!draw || !tool) return;
    const outline = tool === "tee" || GEOMETRY_FOR_KIND[tool][0] !== "LineString";
    if (path.length < (outline ? 3 : 2)) { setMessage("Trace a bit more first."); return; }
    const geometry: MapGeometry = outline ? { type: "Polygon", coordinates: [untangleRing([...path, path[0]])] } : { type: "LineString", coordinates: path };
    dropPieces();
    const kind = tool;
    setTool(null);
    draw.setMode("select");
    void save({ kind, geometry, holes: kind === "course_boundary" ? [] : [hole.number],
      ...(kind === "tee" && teeSets.length > 0 && { teeSetKeys: teeSets }), ...(kind === "penalty_area" && { penaltyColor }) });
  };
  /** Auto-Trace one tap (taps are done one at a time, in order). `replace` = Tighter / Looser on the last one. */
  useEffect(() => { autoRef.current = (kind, at, tolerance, replace) => {
    autoQueue.current = autoQueue.current.then(async () => {
      const map = handle?.map;
      if (!map) return;
      let photo: Pixels;
      try { photo = await readPhoto(map); } catch { setMessage("Couldn't read the photo here. Wait for it to finish loading and try again."); return; }
      const ratio = photo.width / map.getCanvas().clientWidth;
      const spot = map.project(at);
      // Ground meters per screen pixel (map tiles are 512 px), then per photo pixel.
      const metersPerPixel = (40_075_016 * Math.cos((at[1] * Math.PI) / 180)) / (512 * 2 ** map.getZoom()) / ratio;
      const tidy: AutoTidy = AUTO_TIDY[kind] ?? TIDY_DEFAULT, px = (meters: number) => meters / metersPerPixel;
      const found = traceRegion(photo, [spot.x * ratio, spot.y * ratio], { tolerance,
        gap: Math.max(2, Math.round(px(tidy.gap))), smoothing: Math.round(px(tidy.smoothing)), detail: Math.max(1, px(tidy.detail)),
        look: tidy.look, blur: tidy.blur ? Math.round(px(tidy.blur)) : 0, shadowReach: tidy.shadow ? Math.round(px(tidy.shadow)) : 0,
        neck: tidy.neck ? Math.round(px(tidy.neck)) : 0 });
      if (!found) { setMessage(`Couldn't find the edge of that ${kindName(kind)}. Try Looser, or zoom in.`); return; }
      const ring = found.ring.map(([x, y]): Position => { const p = map.unproject([x / ratio, y / ratio]); return [Number(p.lng.toFixed(9)), Number(p.lat.toFixed(9))]; });
      const lngs = ring.map((p) => p[0]), lats = ring.map((p) => p[1]);
      const across = distanceMeters({ lat: Math.min(...lats), lng: Math.min(...lngs) }, { lat: Math.max(...lats), lng: Math.max(...lngs) });
      if (across > autoMaxMeters(kind)) { setMessage(`That spread too far for a ${kindName(kind)}. Try Tighter, or zoom in.`); return; }
      const geometry: MapGeometry = { type: "Polygon", coordinates: [untangleRing(ring)] };
      const saved = await save({ ...(replace && { id: replace.id, expectedRevision: versions.current.get(replace.id) ?? replace.revision }), kind, geometry,
        holes: [hole.number], ...(kind === "tee" && teeSets.length > 0 && { teeSetKeys: teeSets }), ...(kind === "penalty_area" && { penaltyColor }) });
      if (saved) setLastAuto({ id: saved.id, revision: saved.revision ?? 1, kind, at, tolerance });
      // Owner 2026-12-18: a fairway rarely fits on screen, so reaching the edge is saved (cut off there), with a nudge to check the ends.
      if (saved && found.touchesEdge) setMessage(`Part of that ${kindName(kind)} runs off the screen, so it stops at the edge. Drag its end dots out, or zoom out and tap it again.`);
    });
  }; });
  /** Smooth / Undo for the last auto-traced shape, without leaving Auto-Trace (owner 2026-12-18). */
  const smoothLastAuto = async () => {
    const f = lastAuto && ours.get(lastAuto.id);
    if (!lastAuto || !f) return;
    const saved = await save({ id: f.id, expectedRevision: versions.current.get(f.id) ?? f.revision, kind: f.kind, geometry: smoothShape(f.geometry), holes: f.holes,
      ...(f.teeSetKeys && { teeSetKeys: f.teeSetKeys }), ...(f.penaltyColor && { penaltyColor: f.penaltyColor }) });
    if (saved) setLastAuto({ ...lastAuto, revision: saved.revision ?? lastAuto.revision });
  };
  const undoLastAuto = async () => {
    if (!lastAuto) return;
    setBusy(true);
    try {
      await courseApi(`/${view.id}/features/${lastAuto.id}`, { method: "DELETE" });
      undoSteps.current = undoSteps.current.filter((step) => step.id !== lastAuto.id);
      setUndoCount(undoSteps.current.length);
      setLastAuto(null);
    } catch (e) { fail(e); }
    await reload();
    setBusy(false);
  };
  const redoAuto = (factor: number) => {
    if (!lastAuto) return;
    autoRef.current(lastAuto.kind, lastAuto.at, clampTolerance(lastAuto.tolerance * factor), { id: lastAuto.id, revision: lastAuto.revision });
  };
  // A new tool or hole forgets the last auto-trace.
  useEffect(() => { queueMicrotask(() => setLastAuto(null)); }, [tool, hole.number]);

  // Changing tool, hole or drawing style starts a fresh trace.
  useEffect(() => { queueMicrotask(dropPieces); }, [tool, hole.number, freehand, dropPieces]);
  // Enter finishes a freehand trace too (keyboard on a Mac or an iPad keyboard).
  const finishRef = useRef(finishPieces);
  useEffect(() => { finishRef.current = finishPieces; });
  useEffect(() => {
    const onEnter = (event: KeyboardEvent) => { if (event.key === "Enter" && pieces.current.ids.length) { event.preventDefault(); finishRef.current(); } };
    window.addEventListener("keydown", onEnter);
    return () => window.removeEventListener("keydown", onEnter);
  }, []);

  // iPad / Apple Pencil (owner 2026-12-18): while a freehand tool is in hand, one-finger / Pencil drags draw instead of
  // moving the map (pinch still zooms and moves it). Map dragging comes back as soon as the tool is put away.
  const tracing = !!tool && toolMode(tool, freehand, shapes[tool]).startsWith("freehand");
  // On a touch screen, a picked shape's dots are dragged with one finger / the Pencil too, so the map moves with two.
  const touchScreen = onTouchScreen();
  const lockMap = touchScreen && (tracing || !!selection);
  useEffect(() => {
    if (!handle) return;
    // Safari also needs telling not to scroll the page with that drag, or the stroke never reaches the drawing tool.
    const surfaces = [handle.map.getCanvasContainer(), handle.map.getCanvas()];
    const touch = (value: string) => surfaces.forEach((el) => { el.style.touchAction = value; });
    if (lockMap) { handle.map.dragPan.disable(); touch("none"); } else { handle.map.dragPan.enable(); touch(""); }
    return () => { try { handle.map.dragPan.enable(); touch(""); } catch { /* the map was already removed */ } };
  }, [handle, lockMap]);

  // Hand the drawing tool this hole's saved shapes (again after every save and hole change), tools put away.
  useEffect(() => {
    if (!draw) return;
    const inHand = latest.current.tool;
    versions.current = new Map([...ours].flatMap(([id, f]) => (f.revision ? [[id, f.revision] as [string, number]] : [])));
    const fresh = new Map([...ours].map(([id, f]) => [id, JSON.stringify(forTool(f.geometry))]));
    const holding = draw.getSnapshot().filter((f) => !f.properties.selectionPoint && !f.properties.midPoint);
    if (!inHand && holding.length === fresh.size && holding.every((f) => fresh.get(String(f.id)) === JSON.stringify(f.geometry))) { savedGeometry.current = fresh; return; }
    draw.setMode("select");
    draw.clear();
    queueMicrotask(() => setSelection(null)); // the tool let go of everything, so nothing is picked any more
    // A tool that was just picked stays in hand (picking one can refresh the shapes first).
    if (inHand) draw.setMode(toolMode(inHand, latest.current.freehand, latest.current.shapes[inHand]));
    savedGeometry.current = new Map([...ours].map(([id, f]) => [id, JSON.stringify(forTool(f.geometry))]));
    if (!ours.size) return;
    const results = draw.addFeatures([...ours.values()].map((f) => ({
      type: "Feature" as const, id: f.id, geometry: forTool(f.geometry) as DrawnFeature["geometry"],
      properties: { mode: f.geometry.type === "Point" ? "point" : f.geometry.type === "LineString" ? "linestring" : "polygon", kind: f.kind, ...(f.penaltyColor && { penaltyColor: f.penaltyColor }) },
    })));
    const refused = results.filter((r) => !r.valid);
    if (refused.length) queueMicrotask(() => setMessage(`${refused.length} saved shape${refused.length > 1 ? "s" : ""} couldn't be shown for editing: ${refused[0].reason ?? "unknown reason"}.`));
  }, [draw, ours, setMessage]);

  /** Takes back the last change: a new shape is deleted, a changed or deleted one goes back to how it was saved before. */
  const undo = async () => {
    if (busy) return;
    await saving.current; // changes still on their way are saved first, so they can be undone too
    const step = undoSteps.current.pop();
    setUndoCount(undoSteps.current.length);
    if (!step) return;
    setBusy(true);
    try {
      if (step.back === undefined) await courseApi(`/${view.id}/features/${step.id}`, { method: "DELETE" });
      else await courseApi(`/${view.id}/features/${step.id}/restore`, { method: "POST", body: { revision: step.back } });
      setMessage("");
    } catch (e) { fail(e); }
    await reload();
    setBusy(false);
  };
  const undoRef = useRef(undo);
  useEffect(() => { undoRef.current = undo; });
  useEffect(() => {
    const onUndoKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "z" || !(event.ctrlKey || event.metaKey) || event.shiftKey) return;
      const typing = event.target as HTMLElement | null;
      if (typing && (typing.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(typing.tagName))) return;
      event.preventDefault();
      void undoRef.current();
    };
    window.addEventListener("keydown", onUndoKey);
    return () => window.removeEventListener("keydown", onUndoKey);
  }, []);

  const begin = (kind: MapFeatureKind) => {
    if (!draw) return;
    setMessage("");
    setTool(kind);
    draw.setMode(toolMode(kind, freehand, shapes[kind]));
  };
  const setLayer = async (kind: MapFeatureKind, source: "osm" | "balata") => {
    setBusy(true);
    try {
      await courseApi(`/${view.id}/layers/${kind}`, { method: "PUT", body: { source } });
      await reload();
      setBusy(false);
      return true;
    } catch (e) {
      fail(e);
      setBusy(false);
      return false;
    }
  };
  const pick = async (kind: MapFeatureKind) => {
    if (tool === kind) { setTool(null); draw?.setMode("select"); return; }
    if (view.layers[kind] === "balata") { begin(kind); return; }
    // Still OpenStreetMap's. Nothing of theirs to replace → just make the layer ours. Otherwise ask first.
    if (view.osmKinds.includes(kind)) { setConfirm(kind); return; }
    if (await setLayer(kind, "balata")) begin(kind);
  };
  const replace = async (kind: MapFeatureKind) => {
    setConfirm(null);
    if (await setLayer(kind, "balata")) begin(kind);
  };

  // A checklist pick: grab the next shape of that kind (so its dots show), or pick up the tool to draw one.
  const handledFocus = useRef(0);
  const pickRef = useRef(pick);
  useEffect(() => { pickRef.current = pick; });
  useEffect(() => {
    if (!focus || !draw || !handle || handledFocus.current === focus.n) return;
    handledFocus.current = focus.n;
    const matching = [...ours.values()].filter((f) => f.kind === focus.kind && (f.holes.length === 0 || f.holes.includes(hole.number)));
    if (!matching.length) { queueMicrotask(() => void pickRef.current(focus.kind)); return; }
    const target = matching[(focus.n - 1) % matching.length];
    draw.setMode("select");
    try { draw.selectFeature(target.id); } catch { /* the tool no longer holds it */ }
    const at = featureCenter(target);
    handle.map.easeTo({ center: [at.lng, at.lat], duration: 500 });
  }, [focus, draw, handle, ours, hole.number]);

  const selected = selection ? ours.get(selection.id) ?? null : null;
  /** Changes which holes a shape belongs to, keeping whatever shape it has in the tool right now (quiet saves included). */
  const saveHoles = async (feature: CourseMapFeature, holes: number[], teeSetKeys: string[] | undefined = feature.teeSetKeys) => {
    await saving.current;
    await save({ id: feature.id, expectedRevision: versions.current.get(feature.id) ?? feature.revision, kind: feature.kind,
      geometry: (draw?.getSnapshotFeature(feature.id)?.geometry as MapGeometry | undefined) ?? feature.geometry, holes,
      ...(feature.kind === "tee" && teeSetKeys?.length && { teeSetKeys }), ...(feature.penaltyColor && { penaltyColor: feature.penaltyColor }) });
  };
  /** Turn / resize / move buttons (owner 2026-12-17): change the selected shape as the tool holds it right now. */
  const transform = (feature: CourseMapFeature, change: ShapeChange) => {
    // Move arrows are screen directions: "up" is the top of the map, which is turned to face down the hole.
    if (change.nudge) {
      const b = ((handle?.map.getBearing() ?? 0) + { up: 0, right: 90, down: 180, left: 270 }[change.nudge]) * Math.PI / 180;
      change = { moveYards: { north: Math.cos(b), east: Math.sin(b) } };
    }
    // Longer / Shorter run up-down the screen (down the hole); Wider / Narrower run left-right.
    if (change.pull) {
      const sideways = change.pull === "wider" || change.pull === "narrower";
      change = { stretch: { bearing: (handle?.map.getBearing() ?? 0) + (sideways ? 90 : 0), factor: change.pull === "longer" || change.pull === "wider" ? 1.05 : 0.95 } };
    }
    const now = (draw?.getSnapshotFeature(feature.id)?.geometry as MapGeometry | undefined) ?? feature.geometry;
    reshape.current(feature.id, forTool(change.smooth ? smoothShape(now) : transformShape(now, change)) as DrawnFeature["geometry"]);
  };
  const replacedKinds = MAP_FEATURE_KINDS.filter((kind) => view.layers[kind] === "balata" && view.osmKinds.includes(kind));

  return <div className={c.editor}>
    {!view.setUp && <p className={c.note} role="status">{NOT_SET_UP_NOTE}</p>}
    {/* Owner 2026-12-17: type an address and the map flies there (moves the map only); first thing on the tab so it is easy to find. */}
    <MapAddressSearch courseId={view.id} onGo={(place) => handle?.map.flyTo({ center: [place.lng, place.lat], zoom: 17, bearing: 0, duration: 900 })} />
    <div className={c.savedLine} data-state={unsaved ? "saving" : "saved"} role="status">
      <strong>{unsaved ? "Saving your changes" : "All changes saved"}</strong>
      <span>Reshaping saves quietly as you go. The 3D view only rebuilds when you ask for it.</span>
      <button className={s.button} disabled={undoCount === 0 || busy} title="Take back the last change (Ctrl+Z)" onClick={() => void undo()}>Undo</button>
      <button className={c.new3d} disabled={!onNew3d} onClick={() => void saving.current.then(() => onNew3d?.())}>New 3D</button>
    </div>
    {/* Owner 2026-12-18: the drawing buttons and their options sit beside the map (right), so they're always in reach. */}
    <div className={c.mapArea}>
      <HoleMap view={view} hole={mapHole} skip={editable} onReady={setHandle} recenter={recenter} label={`Hole ${hole.number} on the USGS photo. Draw shapes with the buttons on the right.`}>
        {selected && <ShapeCard key={`${selected.id}:${selected.revision}`} view={view} feature={selected} busy={busy} onError={fail}
          onChanged={reload} onDeleted={() => { const back = versions.current.get(selected.id) ?? selected.revision; if (back) remember({ id: selected.id, back }); }} onSaveHoles={(holes, teeSetKeys) => saveHoles(selected, holes, teeSetKeys)} onTransform={(change) => transform(selected, change)} />}
      </HoleMap>
      <aside className={c.sidePanel} aria-label="Drawing tools">
        <div className={c.toolbar} role="toolbar" aria-label="Draw a shape">
          {MAP_FEATURE_KINDS.map((kind) => <button key={kind} className={c.toolButton} aria-pressed={tool === kind} disabled={!view.setUp || !draw || busy}
            onClick={() => void pick(kind)}><span className={c.swatch} style={{ background: KIND_COLORS[kind] }} />{KIND_LABELS[kind]}</button>)}
          <button className={c.toolButton} onClick={() => setRecenter((n) => n + 1)}>Re-center</button>
        </div>
        <div className={c.toolOptions} role="group" aria-label="How to draw">
          <span>Draw by</span>
          <label><input type="radio" name="draw-style" checked={!freehand} onChange={() => { setFreehand(false); if (tool) draw?.setMode(toolMode(tool, false, shapes[tool])); }} />Clicking points</label>
          <label><input type="radio" name="draw-style" checked={freehand} onChange={() => { setFreehand(true); if (!tool) return; if (shapes[tool] && shapes[tool] !== "draw") setShapes((now) => ({ ...now, [tool]: "draw" })); draw?.setMode(toolMode(tool, true, "draw")); }} />Freehand</label>
          <em>Either way, you can drag the dots afterwards to fix the shape.</em>
        </div>

        {tool && shapeChoices(tool).length > 0 && <div className={c.toolOptions}>
          <label>Shape <select className={c.textBox} value={shapes[tool] ?? "draw"} onChange={(event) => {
            const choice = event.target.value as ShapeChoice;
            setShapes((now) => ({ ...now, [tool]: choice }));
            draw?.setMode(toolMode(tool, freehand, choice));
          }}>
            {shapeChoices(tool).map((choice) => <option key={choice} value={choice}>{SHAPE_NAMES[choice]}</option>)}
          </select></label>
        </div>}
        {tool === "tee" && <div className={c.toolOptions}>
          <span>Which tee sets play from this box?</span>
          {view.teeSets.map((set) => <label key={set.key}><input type="checkbox" checked={teeSets.includes(set.key)}
            onChange={(event) => setTeeSets((keys) => (event.target.checked ? [...keys, set.key] : keys.filter((k) => k !== set.key)))} />{set.name}</label>)}
          {presetOn(tool, shapes[tool]) && <em>Then click the middle of the tee box on the photo.</em>}
        </div>}
        {tool && freehand && touchScreen && toolMode(tool, true, shapes[tool]) === "freehand-linestring" && <div className={c.toolOptions} role="group" aria-label="Freehand pieces">
          <span>{pieceCount === 1 ? "1 piece" : `${pieceCount} pieces`}</span>
          <button className={s.button} disabled={pieceCount === 0 || busy} onClick={finishPieces}>Done</button>
          <button className={s.button} disabled={pieceCount === 0} onClick={undoPiece}>Undo Piece</button>
          <button className={s.button} disabled={pieceCount === 0} onClick={dropPieces}>Start Over</button>
        </div>}
        {tool === "tree" && <div className={c.toolOptions} role="group" aria-label="Trees">
          <span>Click each tree.</span>
          <button className={s.button} onClick={() => { setTool(null); draw?.setMode("select"); }}>Done</button>
        </div>}
        {tool && autoOn(tool, shapes[tool]) && <div className={c.toolOptions} role="group" aria-label="Auto-Trace">
          <span>Tap inside each {kindName(tool)}. Press Done to pick a shape and edit or delete it.</span>
          <button className={s.button} disabled={!lastAuto || busy} title="Stricter color match" onClick={() => redoAuto(AUTO_TRACE_TIGHTER)}>Tighter</button>
          <button className={s.button} disabled={!lastAuto || busy} title="Looser color match" onClick={() => redoAuto(AUTO_TRACE_LOOSER)}>Looser</button>
          <button className={s.button} disabled={!lastAuto || busy} title="Round the last one's edges" onClick={() => void smoothLastAuto()}>Smooth</button>
          <button className={s.button} disabled={!lastAuto || busy} title="Delete the last one" onClick={() => void undoLastAuto()}>Undo</button>
          <button className={s.button} onClick={() => { setTool(null); draw?.setMode("select"); }}>Done</button>
        </div>}
        {tool === "penalty_area" && <div className={c.toolOptions}>
          <span>Stakes:</span>
          {(["red", "yellow"] as const).map((value) => <label key={value}><input type="radio" name="penalty-color" checked={penaltyColor === value} onChange={() => setPenaltyColor(value)} />{value === "red" ? "Red" : "Yellow"}</label>)}
        </div>}
        {tool && tool !== "tree" && !autoOn(tool, shapes[tool]) && !(tool === "tee" && presetOn(tool, shapes[tool])) && <p className={c.hint}>{presetOn(tool, shapes[tool]) ? `Click the middle of the ${kindName(tool)} on the photo, then drag the dots to fit.`
          : toolMode(tool, freehand, shapes[tool]) === "point" ? `Click the ${kindName(tool)} on the photo.`
          : freehand && touchScreen ? `Trace along the edge of the ${kindName(tool)}. Lift to move the map with two fingers, then keep tracing. Press Done when it's all traced.`
          : freehand ? `Click once on the edge of the ${kindName(tool)}, move the mouse along it without holding the button, then click again to finish. Esc cancels.`
          : `Click around the ${kindName(tool)} on the photo. ${toolMode(tool, false, shapes[tool]) === "polygon" ? "Click the first point again" : "Click the last point again"} or press Enter to finish. Esc cancels.`}</p>}
        {!tool && <p className={c.hint}>Every hole&apos;s shapes are on the map and can be edited from any hole. Move the cursor over a shape and its dots appear. Drag a dot to reshape it, drag the shape to move it. Click a dot to pick it (it gets a gold ring), then press Backspace to remove it; the two dots beside it join up. Hold Ctrl+R and drag to turn a shape, Ctrl+S and drag to resize it. Undo (or Ctrl+Z) takes back the last change.</p>}

        {confirm && <div className={c.confirm} role="alertdialog" aria-label="Replace OpenStreetMap's shapes">
          <p>Replace OpenStreetMap&apos;s {KIND_LABELS[confirm].toLowerCase()} for the whole course with your own? Theirs will be hidden on every hole.</p>
          <div><button className={s.button} onClick={() => void replace(confirm)} disabled={busy}>Replace with my own</button><button className={s.button} onClick={() => setConfirm(null)}>Keep OpenStreetMap&apos;s</button></div>
        </div>}
        {message && <p className={s.toast} role="alert">{message}</p>}
      </aside>
    </div>

    {replacedKinds.length > 0 && <p className={c.hint}>Using your own shapes instead of OpenStreetMap&apos;s for: {replacedKinds.map((kind, i) => <span key={kind}>{i > 0 && ", "}
      {KIND_LABELS[kind].toLowerCase()} (<button className={c.linkButton} disabled={busy} onClick={() => void setLayer(kind, "osm")}>use OpenStreetMap&apos;s again</button>)</span>)}. Your shapes stay saved either way.</p>}
  </div>;
}

/** One press of a turn / resize / move button. `nudge` = slide 1 yard toward that edge of the screen. */
type ShapeChange = { degrees?: number; scale?: number; moveYards?: { north: number; east: number }; stretch?: { bearing: number; factor: number };
  nudge?: "up" | "down" | "left" | "right"; pull?: "longer" | "shorter" | "wider" | "narrower"; smooth?: boolean };

/** The card for a selected shape of ours: which holes it belongs to, delete, and its saved history. */
function ShapeCard({ view, feature, busy, onSaveHoles, onChanged, onDeleted, onError, onTransform }: {
  view: CourseView; feature: CourseMapFeature; busy: boolean; onTransform: (change: ShapeChange) => void; onDeleted: () => void;
  onSaveHoles: (holes: number[], teeSetKeys?: string[]) => Promise<void>; onChanged: () => Promise<void>; onError: (e: unknown) => void;
}) {
  const [holesText, setHolesText] = useState(feature.holes.join(", "));
  const [history, setHistory] = useState<FeatureRevision[] | null>(null);
  const [tees, setTees] = useState<string[]>(feature.teeSetKeys ?? []);
  const run = async (action: () => Promise<unknown>) => { try { await action(); await onChanged(); } catch (e) { onError(e); } };
  const parsed = holesText.split(/[\s,]+/).filter(Boolean).map(Number);
  const holesValid = parsed.every((n) => Number.isInteger(n) && n >= 1 && n <= view.holeCount) && new Set(parsed).size === parsed.length;

  return <div className={c.shapeCard}>
    <strong><span className={c.swatch} style={{ background: featureColor(feature) }} />{KIND_LABELS[feature.kind]}</strong>
    {feature.geometry.type !== "Point" && <div className={c.cardActions} role="group" aria-label="Turn or resize">
      <button className={s.button} disabled={busy} title="Turn left 5°" onClick={() => onTransform({ degrees: -5 })}>↺ Turn</button>
      <button className={s.button} disabled={busy} title="Turn right 5°" onClick={() => onTransform({ degrees: 5 })}>↻ Turn</button>
      <button className={s.button} disabled={busy} title="5% smaller" onClick={() => onTransform({ scale: 0.95 })}>− Smaller</button>
      <button className={s.button} disabled={busy} title="5% bigger" onClick={() => onTransform({ scale: 1.05 })}>+ Bigger</button>
      <button className={s.button} disabled={busy} title="Round jagged edges and remove extra dots" onClick={() => onTransform({ smooth: true })}>Smooth</button>
    </div>}
    {feature.geometry.type !== "Point" && <div className={c.cardActions} role="group" aria-label="Stretch">
      {([["longer", "↕ Longer"], ["shorter", "Shorter"], ["wider", "↔ Wider"], ["narrower", "Narrower"]] as const).map(([pull, label]) =>
        <button key={pull} className={s.button} disabled={busy} title={`5% ${pull}`} onClick={() => onTransform({ pull })}>{label}</button>)}
    </div>}
    <div className={c.cardActions} role="group" aria-label="Move or delete">
      {feature.geometry.type !== "Point" && (["left", "up", "down", "right"] as const).map((way) =>
        <button key={way} className={s.button} disabled={busy} title={`Move 1 yard ${way}`} aria-label={`Move ${way}`}
          onClick={() => onTransform({ nudge: way })}>{{ left: "←", up: "↑", down: "↓", right: "→" }[way]}</button>)}
      <button className={s.button} disabled={busy} onClick={() => void run(async () => { await courseApi(`/${view.id}/features/${feature.id}`, { method: "DELETE" }); onDeleted(); })}>Delete Shape</button>
    </div>
    <label>{feature.kind === "tee" ? "Hole" : "Holes it belongs to"}
      <input className={c.textBox} value={holesText} onChange={(event) => setHolesText(event.target.value)} placeholder="Whole course" aria-invalid={!holesValid} />
    </label>
    {feature.kind !== "tee" && <small>Leave empty for a shape that belongs to the whole course.</small>}
    {feature.kind === "tee" && <fieldset className={c.teePicker}>
      <legend>Which tees play from this box?</legend>
      {view.teeSets.map((set) => {
        const yards = view.holes.find((h) => h.number === parsed[0])?.tees.find((t) => t.teeSetKey === set.key)?.yardage;
        return <label key={set.key}><input type="checkbox" checked={tees.includes(set.key)} disabled={busy}
          onChange={(event) => {
            // Owner 2026-12-18: a tick saves straight away (no Save press needed).
            const next = event.target.checked ? [...tees, set.key] : tees.filter((k) => k !== set.key);
            setTees(next);
            const holes = holesValid && parsed.length === 1 ? parsed : feature.holes;
            void onSaveHoles(holes, next);
          }} />
          <span className={c.teeDot} style={{ background: teeColor(set.color ?? set.name) }} />{set.name}{yards !== undefined && <em>{yards} yds</em>}</label>;
      })}
      <small>A tee box belongs to one hole. Tick every tee that shares this box.</small>
    </fieldset>}
    <div className={c.cardActions}>
      <button className={s.button} disabled={busy || !holesValid || (feature.kind === "tee" && parsed.length !== 1) || (parsed.join() === feature.holes.join() && [...tees].sort().join() === [...(feature.teeSetKeys ?? [])].sort().join())}
        onClick={() => void onSaveHoles(parsed, tees)}>Save</button>
      <button className={s.button} onClick={() => void courseApi<{ revisions: FeatureRevision[] }>(`/${view.id}/features/${feature.id}/revisions`).then((r) => setHistory(r.revisions)).catch(onError)}>History</button>
    </div>
    {history && <ol className={c.history}>{[...history].reverse().map((r) => <li key={r.revision}>
      <span>Version {r.revision}{r.deleted ? " (deleted)" : ""}<small>{new Date(r.savedAt).toLocaleString()}</small></span>
      {r.revision !== feature.revision && !r.deleted && <button className={c.linkButton} disabled={busy}
        onClick={() => void run(() => courseApi(`/${view.id}/features/${feature.id}/restore`, { method: "POST", body: { revision: r.revision } }))}>Restore</button>}
    </li>)}</ol>}
  </div>;
}
