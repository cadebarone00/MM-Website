"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TerraDraw, TerraDrawLineStringMode, TerraDrawPointMode, TerraDrawPolygonMode, TerraDrawSelectMode } from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import type { FeatureRevision } from "@/lib/platform/golfGps/courseMap/courseMapStore";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { GEOMETRY_FOR_KIND, kindName, MAP_FEATURE_KINDS, toCoordinate, type CourseMapFeature, type MapFeatureKind, type MapGeometry } from "@/lib/platform/golfGps/courseMap/features";
import { teeBox } from "@/lib/platform/golfGps/courseMap/measurements";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { courseApi, NOT_SET_UP_NOTE } from "./courseApi";
import { KIND_LABELS } from "./courseLabels";
import { featureColor, holeAxis, HoleMap, KIND_COLORS, type HoleMapHandle } from "./HoleMap";

/** The photo product every shape here is drawn on (free USGS aerial photos, public domain). Never Google's. */
const IMAGERY = { product: "USGSImageryOnly" };
type Hex = `#${string}`;
type DrawnFeature = NonNullable<ReturnType<TerraDraw["getSnapshotFeature"]>>;
const hex = (color: string) => color as Hex;

/** The drawing tool for each kind: an outline, a line, or a single click. A tee is one click that drops a box. */
const drawMode = (kind: MapFeatureKind) => (kind === "tee" || kind === "tree" ? "point" : GEOMETRY_FOR_KIND[kind][0] === "LineString" ? "linestring" : "polygon");
/** Shapes of ours the drawing tool can hold (it has no multi-part outlines; those stay on the plain map). */
const editable = (f: CourseMapFeature) => f.source === "balata" && f.geometry.type !== "MultiPolygon";
type EditorUi = { hole: number; tool: MapFeatureKind | null; confirm: MapFeatureKind | null; message: string };
const CLEAN_UI: Omit<EditorUi, "hole"> = { tool: null, confirm: null, message: "" };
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
export function CourseMapEditor({ view, hole, reload }: { view: CourseView; hole: HoleView; reload: () => Promise<void> }) {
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

  /** Our shapes on this hole, by id: what the drawing tool is holding. */
  const ours = useMemo(() => new Map(hole.features.filter(editable).map((f) => [f.id, f])), [hole.features]);
  /** The geometry last saved (or sent to be saved) per shape, so one change is never saved twice. */
  const savedGeometry = useRef(new Map<string, string>());
  // The drawing tool's callbacks outlive renders, so they read the latest values from here.
  const latest = useRef({ view, hole, tool, teeSets, penaltyColor, reload, ours });
  useEffect(() => { latest.current = { view, hole, tool, teeSets, penaltyColor, reload, ours }; });

  const patch = useCallback((change: Partial<typeof CLEAN_UI>) => setUi((now) => {
    const number = latest.current.hole.number;
    return { ...(now.hole === number ? now : { hole: number, ...CLEAN_UI }), ...change };
  }), []);
  const setTool = useCallback((kind: MapFeatureKind | null) => patch({ tool: kind }), [patch]);
  const setConfirm = (kind: MapFeatureKind | null) => patch({ confirm: kind });
  const setMessage = useCallback((text: string) => patch({ message: text }), [patch]);
  const fail = useCallback((e: unknown) => setMessage((e as Error).message), [setMessage]);

  /** Saves a drawing (new, or a new version) and refreshes the page's data. */
  const save = useCallback(async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      await courseApi(`/${latest.current.view.id}/features`, { method: "PUT", body: { ...body, imagery: IMAGERY } });
      setMessage("");
    } catch (e) {
      fail(e);
    }
    await latest.current.reload(); // also puts back the saved version when the save was refused
    setBusy(false);
  }, [fail, setMessage]);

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
        new TerraDrawSelectMode({ flags: selectFlags }),
      ],
    });
    td.start();
    td.setMode("select");

    const drawn = (feature: DrawnFeature) => {
      const { hole: onHole, tool: kind, teeSets: tees, penaltyColor: penalty } = latest.current;
      if (!kind) { td.removeFeatures([feature.id!]); return; }
      let geometry = feature.geometry as MapGeometry;
      if (kind === "tee" && geometry.type === "Point") geometry = teeBox(toCoordinate(geometry.coordinates), holeAxis(onHole)?.bearing ?? 0);
      setTool(null);
      td.setMode("select");
      void save({ kind, geometry, holes: kind === "course_boundary" ? [] : [onHole.number],
        ...(kind === "tee" && tees.length > 0 && { teeSetKeys: tees }), ...(kind === "penalty_area" && { penaltyColor: penalty }) });
    };
    /** Saves a shape of ours when it was moved, turned, resized or reshaped. */
    const changed = (id: string) => {
      const before = latest.current.ours.get(id), now = td.getSnapshotFeature(id);
      const shape = now && JSON.stringify(now.geometry);
      if (!before || !now || !shape || savedGeometry.current.get(id) === shape) return;
      savedGeometry.current.set(id, shape);
      void save({ id, expectedRevision: before.revision, kind: before.kind, geometry: now.geometry, holes: before.holes,
        ...(before.teeSetKeys && { teeSetKeys: before.teeSetKeys }), ...(before.penaltyColor && { penaltyColor: before.penaltyColor }) });
    };
    td.on("finish", (id, context) => {
      const feature = td.getSnapshotFeature(id);
      if (context.action === "draw") { if (feature) drawn(feature); } else changed(String(id));
    });
    td.on("select", (id) => setSelection({ id: String(id), of: latest.current.hole.features }));
    td.on("deselect", (id) => { changed(String(id)); setSelection(null); });
    // Handed over a moment later, once this effect has finished.
    queueMicrotask(() => setDraw(td));
    return () => { queueMicrotask(() => setDraw((now) => (now === td ? null : now))); try { td.stop(); } catch { /* the map was already removed */ } };
  }, [handle, save, setTool]);

  // Hand the drawing tool this hole's saved shapes (again after every save and hole change), tools put away.
  useEffect(() => {
    if (!draw) return;
    draw.setMode("select");
    draw.clear();
    // A tool that was just picked stays in hand (picking one can refresh the shapes first).
    const inHand = latest.current.tool;
    if (inHand) draw.setMode(drawMode(inHand));
    savedGeometry.current = new Map([...ours].map(([id, f]) => [id, JSON.stringify(f.geometry)]));
    if (!ours.size) return;
    const results = draw.addFeatures([...ours.values()].map((f) => ({
      type: "Feature" as const, id: f.id, geometry: f.geometry as DrawnFeature["geometry"],
      properties: { mode: f.geometry.type === "Point" ? "point" : f.geometry.type === "LineString" ? "linestring" : "polygon", kind: f.kind, ...(f.penaltyColor && { penaltyColor: f.penaltyColor }) },
    })));
    const refused = results.filter((r) => !r.valid);
    if (refused.length) queueMicrotask(() => setMessage(`${refused.length} saved shape${refused.length > 1 ? "s" : ""} couldn't be shown for editing: ${refused[0].reason ?? "unknown reason"}.`));
  }, [draw, ours, setMessage]);

  const begin = (kind: MapFeatureKind) => {
    if (!draw) return;
    setMessage("");
    setTool(kind);
    draw.setMode(drawMode(kind));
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

  const selected = selection && selection.of === hole.features ? ours.get(selection.id) ?? null : null;
  const replacedKinds = MAP_FEATURE_KINDS.filter((kind) => view.layers[kind] === "balata" && view.osmKinds.includes(kind));

  return <div className={c.editor}>
    {!view.setUp && <p className={c.note} role="status">{NOT_SET_UP_NOTE}</p>}
    <div className={c.toolbar} role="toolbar" aria-label="Draw a shape">
      {MAP_FEATURE_KINDS.map((kind) => <button key={kind} className={c.toolButton} aria-pressed={tool === kind} disabled={!view.setUp || !draw || busy}
        onClick={() => void pick(kind)}><span className={c.swatch} style={{ background: KIND_COLORS[kind] }} />{KIND_LABELS[kind]}</button>)}
      <button className={c.toolButton} onClick={() => setRecenter((n) => n + 1)}>Re-center</button>
    </div>

    {tool === "tee" && <div className={c.toolOptions}>
      <span>Which tee sets play from this box?</span>
      {view.teeSets.map((set) => <label key={set.key}><input type="checkbox" checked={teeSets.includes(set.key)}
        onChange={(event) => setTeeSets((keys) => (event.target.checked ? [...keys, set.key] : keys.filter((k) => k !== set.key)))} />{set.name}</label>)}
      <em>Then click the middle of the tee box on the photo.</em>
    </div>}
    {tool === "penalty_area" && <div className={c.toolOptions}>
      <span>Stakes:</span>
      {(["red", "yellow"] as const).map((value) => <label key={value}><input type="radio" name="penalty-color" checked={penaltyColor === value} onChange={() => setPenaltyColor(value)} />{value === "red" ? "Red" : "Yellow"}</label>)}
    </div>}
    {tool && tool !== "tee" && <p className={c.hint}>{drawMode(tool) === "point" ? `Click the ${kindName(tool)} on the photo.`
      : `Click around the ${kindName(tool)} on the photo. ${drawMode(tool) === "polygon" ? "Click the first point again" : "Click the last point again"} or press Enter to finish. Esc cancels.`}</p>}
    {!tool && <p className={c.hint}>Click one of your shapes to select it. Drag it to move it, drag a corner to reshape it. Hold Ctrl+R and drag to turn it, Ctrl+S and drag to resize it. Press Delete to remove a corner.</p>}

    {confirm && <div className={c.confirm} role="alertdialog" aria-label="Replace OpenStreetMap's shapes">
      <p>Replace OpenStreetMap&apos;s {KIND_LABELS[confirm].toLowerCase()} for the whole course with your own? Theirs will be hidden on every hole.</p>
      <div><button className={s.button} onClick={() => void replace(confirm)} disabled={busy}>Replace with my own</button><button className={s.button} onClick={() => setConfirm(null)}>Keep OpenStreetMap&apos;s</button></div>
    </div>}
    {message && <p className={s.toast} role="alert">{message}</p>}

    <HoleMap view={view} hole={hole} skip={editable} onReady={setHandle} recenter={recenter} label={`Hole ${hole.number} on the USGS photo. Draw shapes with the buttons above.`}>
      {selected && <ShapeCard key={`${selected.id}:${selected.revision}`} view={view} feature={selected} busy={busy} onError={fail}
        onChanged={reload} onSaveHoles={(holes) => save({ id: selected.id, expectedRevision: selected.revision, kind: selected.kind, geometry: selected.geometry, holes,
          ...(selected.teeSetKeys && { teeSetKeys: selected.teeSetKeys }), ...(selected.penaltyColor && { penaltyColor: selected.penaltyColor }) })} />}
    </HoleMap>

    {replacedKinds.length > 0 && <p className={c.hint}>Using your own shapes instead of OpenStreetMap&apos;s for: {replacedKinds.map((kind, i) => <span key={kind}>{i > 0 && ", "}
      {KIND_LABELS[kind].toLowerCase()} (<button className={c.linkButton} disabled={busy} onClick={() => void setLayer(kind, "osm")}>use OpenStreetMap&apos;s again</button>)</span>)}. Your shapes stay saved either way.</p>}
  </div>;
}

/** The card for a selected shape of ours: which holes it belongs to, delete, and its saved history. */
function ShapeCard({ view, feature, busy, onSaveHoles, onChanged, onError }: {
  view: CourseView; feature: CourseMapFeature; busy: boolean;
  onSaveHoles: (holes: number[]) => Promise<void>; onChanged: () => Promise<void>; onError: (e: unknown) => void;
}) {
  const [holesText, setHolesText] = useState(feature.holes.join(", "));
  const [history, setHistory] = useState<FeatureRevision[] | null>(null);
  const run = async (action: () => Promise<unknown>) => { try { await action(); await onChanged(); } catch (e) { onError(e); } };
  const parsed = holesText.split(/[\s,]+/).filter(Boolean).map(Number);
  const holesValid = parsed.every((n) => Number.isInteger(n) && n >= 1 && n <= view.holeCount) && new Set(parsed).size === parsed.length;

  return <div className={c.shapeCard}>
    <strong><span className={c.swatch} style={{ background: featureColor(feature) }} />{KIND_LABELS[feature.kind]}</strong>
    <label>Holes it belongs to
      <input className={c.textBox} value={holesText} onChange={(event) => setHolesText(event.target.value)} placeholder="Whole course" aria-invalid={!holesValid} />
    </label>
    <small>{feature.kind === "tee" && feature.teeSetKeys?.length ? `Tee sets: ${feature.teeSetKeys.map((key) => view.teeSets.find((set) => set.key === key)?.name ?? key).join(", ")}. ` : ""}Leave empty for a shape that belongs to the whole course.</small>
    <div className={c.cardActions}>
      <button className={s.button} disabled={busy || !holesValid || parsed.join() === feature.holes.join()} onClick={() => void onSaveHoles(parsed)}>Save holes</button>
      <button className={s.button} disabled={busy} onClick={() => void run(() => courseApi(`/${view.id}/features/${feature.id}`, { method: "DELETE" }))}>Delete</button>
      <button className={s.button} onClick={() => void courseApi<{ revisions: FeatureRevision[] }>(`/${view.id}/features/${feature.id}/revisions`).then((r) => setHistory(r.revisions)).catch(onError)}>History</button>
    </div>
    {history && <ol className={c.history}>{[...history].reverse().map((r) => <li key={r.revision}>
      <span>Version {r.revision}{r.deleted ? " (deleted)" : ""}<small>{new Date(r.savedAt).toLocaleString()}</small></span>
      {r.revision !== feature.revision && !r.deleted && <button className={c.linkButton} disabled={busy}
        onClick={() => void run(() => courseApi(`/${view.id}/features/${feature.id}/restore`, { method: "POST", body: { revision: r.revision } }))}>Restore</button>}
    </li>)}</ol>}
  </div>;
}
