"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Marker } from "maplibre-gl";
import { CircleCheck, CornerUpRight, Flag, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { distanceMeters } from "@/lib/platform/golfGps/distance";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { toCoordinate, toPosition, type CourseMapFeature } from "@/lib/platform/golfGps/courseMap/features";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { courseApi, NOT_SET_UP_NOTE } from "./courseApi";
import { HoleMap, type HoleMapHandle } from "./HoleMap";
import { MapAddressSearch } from "./MapAddressSearch";

type End = "tee" | "green" | "bend";
/** A hole's marks: its back tee, its green, and (on a dogleg) the corners the hole turns at, in playing order. */
type Marks = { tee?: GolfCoordinate; green?: GolfCoordinate; bends?: GolfCoordinate[] };
/** One step that can be undone: what a hole's marks were before the change. */
type Step = { hole: number; before: Marks };
const without = (all: Record<number, Marks>, hole: number) => Object.fromEntries(Object.entries(all).filter(([key]) => Number(key) !== hole)) as Record<number, Marks>;
const complete = (m: Marks) => Boolean(m.tee && m.green);
const pathOf = (m: Marks): GolfCoordinate[] => (m.tee && m.green ? [m.tee, ...(m.bends ?? []), m.green] : []);
/** Yards along the marked line, around every bend: the way a scorecard measures a hole. */
const pathYards = (m: Marks) => { const path = pathOf(m); return path.length ? Math.round(path.slice(1).reduce((sum, p, i) => sum + distanceMeters(path[i], p), 0) / 0.9144) : null; };
function fromLine(line: CourseMapFeature | undefined): Marks {
  if (!line || line.geometry.type !== "LineString") return {};
  const points = line.geometry.coordinates.map(toCoordinate);
  return { tee: points[0], green: points[points.length - 1], ...(points.length > 2 && { bends: points.slice(1, -1) }) };
}
/** Adds a corner to a hole's line in the place along it where it belongs (the stretch it lengthens the least). */
function withBend(m: Marks, at: GolfCoordinate): Marks {
  const path = pathOf(m);
  let best = 0, least = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const extra = distanceMeters(path[i], at) + distanceMeters(at, path[i + 1]) - distanceMeters(path[i], path[i + 1]);
    if (extra < least) { least = extra; best = i; }
  }
  const bends = [...(m.bends ?? [])];
  bends.splice(best, 0, at);
  return { ...m, bends };
}

/**
 * The "Mark holes" tab: say where every hole is, without mapping anything. The whole course is on one photo. Pick a hole,
 * then Tee or Green, and click the photo; it walks tee, green, next hole by itself. On a dogleg, Bend adds the corner, so
 * the line (and its yardage) follows the hole the way the scorecard measures it. Nothing is final: drag any marker,
 * press a button to place that one again, Undo steps back, Clear hole starts over. A hole with both ends is saved as its
 * hole line (ours, in our own table), which tells everything else which hole is which.
 */
export function CourseRouting({ view, reload }: { view: CourseView; reload: () => Promise<void> }) {
  const [handle, setHandle] = useState<HoleMapHandle | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [end, setEnd] = useState<End>("tee");
  /** Holes with only one end clicked so far. They're saved once they have both. */
  const [halves, setHalves] = useState<Record<number, Marks>>({});
  const [history, setHistory] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  /** When the saved marks were last read back from the database (after every save, and on "Check again"). */
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  /** While a bend is being dragged: what that hole's line would measure if you let go now. */
  const [dragging, setDragging] = useState<{ hole: number; yards: number } | null>(null);

  /** The hole lines we have saved, by hole number. */
  const lines = useMemo(() => new Map(view.holes.flatMap((h) =>
    h.features.filter((f) => f.kind === "hole_line" && f.source === "balata" && f.holes.includes(h.number)).map((f) => [h.number, f] as const))), [view]);
  /** Every hole's marks: what's saved, with any half-marked hole on top. */
  const marks = useMemo(() => new Map(view.holes.map((h) => [h.number, { ...fromLine(lines.get(h.number)), ...halves[h.number] } as Marks])), [view.holes, lines, halves]);
  const firstUnmarked = view.holes.find((h) => !lines.has(h.number))?.number ?? null;
  const hole = picked ?? firstUnmarked ?? view.holes[0]?.number ?? null;
  const theirs = view.layers.hole_line !== "balata" && view.osmKinds.includes("hole_line");
  const locked = !view.setUp || theirs;
  const cardYards = (number: number) => Math.max(0, ...(view.holes.find((h) => h.number === number)?.tees.map((t) => t.yardage ?? 0) ?? []));

  // The shared map wants one hole; give it a stand-in that holds every marked line, so it draws them all and opens on the course.
  const overview = useMemo<HoleView>(() => ({ number: 0, par: 0, tees: [], checklist: [], gpsReady: false, features: [...lines.values()] }), [lines]);

  /** Writes a hole's marks (or removes the hole when it has no line), then refreshes. */
  const store = async (number: number, m: Marks) => {
    const existing = lines.get(number);
    if (complete(m)) {
      if (view.layers.hole_line !== "balata") await courseApi(`/${view.id}/layers/hole_line`, { method: "PUT", body: { source: "balata" } });
      await courseApi(`/${view.id}/features`, { method: "PUT", body: {
        ...(existing && { id: existing.id, expectedRevision: existing.revision }),
        kind: "hole_line", geometry: { type: "LineString", coordinates: pathOf(m).map(toPosition).map(([lng, lat]) => [Number(lng.toFixed(9)), Number(lat.toFixed(9))]) }, holes: [number], imagery: { product: "USGSImageryOnly" },
      } });
    } else if (existing) {
      await courseApi(`/${view.id}/features/${existing.id}`, { method: "DELETE" });
    }
  };
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try { await work(); setMessage(""); } catch (e) { setMessage((e as Error).message); }
    await reload();
    setCheckedAt(new Date().toLocaleTimeString());
    setBusy(false);
  };
  /** Replaces a hole's marks: remembers the old ones for Undo, saves when the hole has both ends. */
  const change = (number: number, after: Marks) => {
    const before = marks.get(number) ?? {};
    setHistory((steps) => [...steps, { hole: number, before }]);
    if (complete(after)) { setHalves((now) => without(now, number)); void run(() => store(number, after)); }
    else setHalves((now) => ({ ...now, [number]: after }));
  };

  /** Puts a tee, a green or a bend at a spot. `walk` = move on by itself afterwards (tee, then green, then the next hole). */
  const place = (number: number, which: End, at: GolfCoordinate, walk: boolean) => {
    if (busy || locked) return;
    const before = marks.get(number) ?? {};
    if (which === "bend") {
      if (!complete(before)) { setMessage("Mark this hole's tee and green first, then add the bend."); return; }
      change(number, withBend(before, at));
      return;
    }
    const after: Marks = { ...before, [which]: at };
    change(number, after);
    if (!walk) return;
    if (which === "tee" && !after.green) { setEnd("green"); return; }
    if (complete(after) && !lines.has(number)) { setPicked(null); setEnd("tee"); } // a hole just completed: on to the next
  };
  /** A hole's marks with one bend moved (`insert` false) or a new bend put in before bend `index` (`insert` true). */
  const bent = (number: number, index: number, at: GolfCoordinate, insert: boolean): Marks => {
    const before = marks.get(number) ?? {}, bends = [...(before.bends ?? [])];
    bends.splice(index, insert ? 0 : 1, at);
    return { ...before, bends };
  };
  const dropBend = (number: number, index: number, at: GolfCoordinate, insert: boolean) => {
    setDragging(null);
    setPicked(number);
    if (busy || locked || !complete(marks.get(number) ?? {})) return;
    change(number, bent(number, index, at, insert));
  };
  /** Live yardage while a tee or green marker is being dragged. */
  const previewEnd = (number: number, which: "tee" | "green", at: GolfCoordinate) => {
    const yards = pathYards({ ...(marks.get(number) ?? {}), [which]: at });
    if (yards !== null) setDragging({ hole: number, yards });
  };
  const previewBend = (number: number, index: number, at: GolfCoordinate, insert: boolean) => {
    const yards = pathYards(bent(number, index, at, insert));
    if (yards !== null) setDragging({ hole: number, yards });
  };
  const undo = () => {
    const step = history[history.length - 1];
    if (!step || busy) return;
    setHistory((steps) => steps.slice(0, -1));
    setPicked(step.hole);
    const empty = !step.before.tee && !step.before.green;
    setHalves((now) => (complete(step.before) || empty ? without(now, step.hole) : { ...now, [step.hole]: step.before }));
    setEnd(step.before.tee && !step.before.green ? "green" : "tee");
    if (complete(step.before) || lines.has(step.hole)) void run(() => store(step.hole, complete(step.before) ? step.before : {}));
  };
  const clearHole = () => {
    if (hole === null || busy) return;
    const before = marks.get(hole) ?? {};
    if (!before.tee && !before.green) return;
    setHistory((steps) => [...steps, { hole, before }]);
    setHalves((now) => without(now, hole));
    setEnd("tee");
    if (lines.has(hole)) void run(() => store(hole, {}));
  };
  const straighten = () => {
    if (hole === null) return;
    const before = marks.get(hole) ?? {};
    if (before.bends?.length) change(hole, { tee: before.tee, green: before.green });
  };

  // The map's own callbacks outlive renders, so they call the latest versions through here.
  const live = useRef({ place, dropBend, previewBend, previewEnd, hole, end });
  useEffect(() => { live.current = { place, dropBend, previewBend, previewEnd, hole, end }; });

  useEffect(() => {
    if (!handle) return;
    const onClick = (event: { lngLat: { lat: number; lng: number } }) => {
      const now = live.current;
      if (now.hole !== null) now.place(now.hole, now.end, { lat: event.lngLat.lat, lng: event.lngLat.lng }, true);
    };
    handle.map.on("click", onClick);
    return () => { handle.map.off("click", onClick); };
  }, [handle]);

  // A numbered marker on every tee and green, a small one on every bend. Each can be dragged; clicking one picks that hole.
  useEffect(() => {
    if (!handle) return;
    const { map, maplibre } = handle;
    const made: Marker[] = [];
    const add = (number: number, which: End, at: GolfCoordinate, index = 0) => {
      const element = document.createElement("div");
      element.className = `${which === "tee" ? c.routeTee : which === "green" ? c.routeGreen : c.routeBend}${number === hole ? ` ${c.routeCurrent}` : ""}`;
      element.textContent = which === "bend" ? "" : String(number);
      element.title = `Hole ${number} ${which}. Drag to move it.`;
      element.addEventListener("click", (event) => { event.stopPropagation(); setPicked(number); setEnd(which); });
      const marker = new maplibre.Marker({ element, draggable: !locked }).setLngLat([at.lng, at.lat]).addTo(map);
      const spot = () => { const p = marker.getLngLat(); return { lat: p.lat, lng: p.lng }; };
      marker.on("drag", () => { if (which === "bend") live.current.previewBend(number, index, spot(), false); else live.current.previewEnd(number, which, spot()); });
      marker.on("dragend", () => {
        setDragging(null);
        setPicked(number);
        if (which === "bend") live.current.dropBend(number, index, spot(), false); else live.current.place(number, which, spot(), false);
      });
      made.push(marker);
    };
    /** The grab dot in the middle of a straight stretch: drag it to the corner of the dogleg and it becomes a bend there. */
    const addMiddle = (number: number, index: number, a: GolfCoordinate, b: GolfCoordinate) => {
      const element = document.createElement("div");
      element.className = `${c.routeMiddle}${number === hole ? ` ${c.routeCurrent}` : ""}`;
      element.title = `Hole ${number}: drag this to where the hole bends.`;
      element.addEventListener("click", (event) => { event.stopPropagation(); setPicked(number); });
      const marker = new maplibre.Marker({ element, draggable: true }).setLngLat([(a.lng + b.lng) / 2, (a.lat + b.lat) / 2]).addTo(map);
      const spot = () => { const p = marker.getLngLat(); return { lat: p.lat, lng: p.lng }; };
      marker.on("drag", () => live.current.previewBend(number, index, spot(), true));
      marker.on("dragend", () => live.current.dropBend(number, index, spot(), true));
      made.push(marker);
    };
    for (const [number, m] of marks) {
      if (m.tee) add(number, "tee", m.tee);
      if (m.green) add(number, "green", m.green);
      (complete(m) ? m.bends ?? [] : []).forEach((bend, i) => add(number, "bend", bend, i));
      if (!locked) { const path = pathOf(m); path.slice(1).forEach((point, i) => addMiddle(number, i, path[i], point)); }
    }
    return () => made.forEach((marker) => marker.remove());
  }, [handle, marks, hole, locked]);

  const current = hole === null ? {} : marks.get(hole) ?? {};
  const done = view.holes.filter((h) => lines.has(h.number)).length;
  const waiting = Object.keys(halves).length;
  // The bar reports the hole being dragged while a bend is in hand, otherwise the hole you're on.
  const shown = dragging?.hole ?? hole;
  const mine = dragging ? dragging.yards : pathYards(current), card = shown === null ? 0 : cardYards(shown);
  const gapText = (yards: number | null, against: number) => (yards === null || !against ? "" : yards === against ? "same as the card" : `${Math.abs(yards - against)} ${yards > against ? "longer" : "shorter"} than the card`);
  const asking = end === "tee" ? "click the tee" : end === "green" ? "click the green" : "click where the hole bends";

  return <div className={c.editor}>
    {!view.setUp && <p className={c.note} role="status">{NOT_SET_UP_NOTE}</p>}
    {/* Owner 2026-12-17: type an address and the map flies there (moves the map only); first thing on the tab so it is easy to find. */}
    <MapAddressSearch courseId={view.id} onGo={(place) => handle?.map.flyTo({ center: [place.lng, place.lat], zoom: 17, bearing: 0, duration: 900 })} />
    {theirs && <p className={c.note} role="status">OpenStreetMap already has this course&apos;s hole lines, so there&apos;s nothing to mark here.</p>}
    {!view.location && <p className={c.note} role="status">Tell us where this course is first (the gold box above), so the photo opens on it.</p>}

    <div className={c.routeBar} role="status">
      <strong>{dragging ? `Hole ${dragging.hole}: let go when the yardage matches the card` : hole === null ? "No holes on this course" : `Hole ${hole}: ${asking} on the photo`}</strong>
      {mine !== null && <span>Your line: {mine} yds{card ? `. Card: ${card} yds (${gapText(mine, card)})` : ""}</span>}
    </div>

    <div className={c.routeTools}>
      <div className={c.routeEnds} role="group" aria-label="What the next click places">
        <button className={c.toolButton} aria-pressed={end === "tee"} disabled={locked || hole === null} onClick={() => setEnd("tee")}>
          <span className={c.routeTee}>{hole ?? ""}</span>Tee{current.tee ? " (placed)" : ""}</button>
        <button className={c.toolButton} aria-pressed={end === "green"} disabled={locked || hole === null} onClick={() => setEnd("green")}>
          <Flag size={14} />Green{current.green ? " (placed)" : ""}</button>
        <button className={c.toolButton} aria-pressed={end === "bend"} disabled={locked || hole === null || !complete(current)} onClick={() => setEnd("bend")}>
          <CornerUpRight size={14} />Bend{current.bends?.length ? ` (${current.bends.length})` : ""}</button>
      </div>
      <button className={c.toolButton} disabled={busy || !history.length} onClick={undo}><RotateCcw size={14} />Undo{history.length ? ` (${history.length})` : ""}</button>
      <button className={c.toolButton} disabled={busy || locked || !current.bends?.length} onClick={straighten}>Remove bends</button>
      <button className={c.toolButton} disabled={busy || locked || (!current.tee && !current.green)} onClick={clearHole}><Trash2 size={14} />Clear hole {hole ?? ""}</button>
    </div>

    <div className={c.savedLine} data-state={busy ? "saving" : waiting ? "waiting" : "saved"} role="status">
      <CircleCheck size={15} />
      <strong>{busy ? "Saving" : waiting ? `${waiting} hole${waiting > 1 ? "s" : ""} half marked, not saved yet` : `Saved: ${done} of ${view.holes.length} holes`}</strong>
      <span>{busy ? "" : waiting ? "A hole saves by itself as soon as it has both its tee and its green." : checkedAt ? `Read back from the database at ${checkedAt}.` : "This is what the database holds right now."}</span>
      <button className={c.linkButton} disabled={busy} onClick={() => void run(async () => {})}><RefreshCw size={12} /> Check again</button>
    </div>

    <nav className={c.holeStrip} aria-label="Pick a hole">
      {view.holes.map((h) => <button key={h.number} className={c.holeButton} data-ready={lines.has(h.number)} data-half={Boolean(halves[h.number])} aria-current={h.number === hole ? "true" : undefined}
        title={lines.has(h.number) ? `Hole ${h.number} is marked` : `Hole ${h.number} isn't marked yet`}
        onClick={() => { const m = marks.get(h.number) ?? {}; setPicked(h.number); setEnd(m.tee && !m.green ? "green" : "tee"); }}>{h.number}</button>)}
    </nav>
    <p className={c.hint}>It walks tee, green, next hole by itself. On a dogleg, grab the small hollow dot in the middle of the line and drag it to the corner of the dogleg; the yardage above updates as you drag. To fix anything: drag its marker, or press Tee, Green or Bend and click the right spot. Undo steps back one change at a time.</p>
    {message && <p className={s.toast} role="alert">{message}</p>}
    <HoleMap view={view} hole={overview} onReady={setHandle} label="The whole course on the USGS photo. Click each hole's tee and green." />

    <div className={s.tableWrap}><table className={s.table}>
      <caption className={c.savedCaption}>What&apos;s saved, hole by hole. Your line is measured along its bends, the way the scorecard measures the hole. Model stretch is how much the drawn 3D hole gets lengthened or shortened, evenly from tee to green, so it plays the card&apos;s yardage. The saved marks and the live GPS distances are never stretched.</caption>
      <thead><tr><th scope="col">Hole</th><th scope="col">Par</th><th scope="col" className={s.numeric}>Your line</th><th scope="col" className={s.numeric}>Scorecard, back tee</th><th scope="col" className={s.numeric}>Difference</th><th scope="col" className={s.numeric}>Model stretch</th><th scope="col">Bends</th><th scope="col">Saved</th></tr></thead>
      <tbody>{view.holes.map((h) => {
        const stored = fromLine(lines.get(h.number)), yards = pathYards(stored), against = cardYards(h.number);
        const gap = yards !== null && against ? yards - against : null;
        return <tr key={h.number}>
          <td><button onClick={() => { setPicked(h.number); setEnd("tee"); }}>Hole {h.number}</button></td>
          <td>{h.par}</td>
          <td className={s.numeric}>{yards !== null ? `${yards} yds` : "Not marked"}</td>
          <td className={s.numeric}>{against ? `${against} yds` : "None"}</td>
          <td className={s.numeric}>{gap === null ? "" : gap === 0 ? "Same" : `${gap > 0 ? "+" : "−"}${Math.abs(gap)}`}{gap !== null && gap < -10 && <small>Dogleg? Add a bend.</small>}</td>
          <td className={s.numeric}>{yards && against ? (yards === against ? "None" : `${against > yards ? "+" : "−"}${(Math.abs(against / yards - 1) * 100).toFixed(1)}%`) : ""}</td>
          <td>{stored.bends?.length ?? 0}</td>
          <td><span className={c.mark} data-on={yards !== null}>{yards !== null ? "✓" : "✗"}</span></td>
        </tr>;
      })}</tbody>
    </table></div>
  </div>;
}
