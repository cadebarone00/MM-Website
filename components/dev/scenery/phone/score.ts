/**
 * GPS scoring on the 3D hole (owner 2026-12-19): the same 3D hole as Scout In 3D, seen from straight above. The app shows
 * this page full screen in a web window and does all the scoring; this page only draws, reports spots and redraws what
 * it is told. Contract: .superpowers/sdd/gps-3d-scoring/design.md. Built by scripts/scenery/courseHoles.ts into public/course-3d/.
 *   /course-3d/score.html?course=pete-dye&hole=1          (&demo=1 on a computer: draws a sample state)
 * Page -> app: { t: "state" | "pin" | "dot" | "flag", ... }. App -> page: window.scoreSet(state).
 */
import { startScenery, type SceneryData, type TracedShapes } from "../scene";
import {
  CHIP_H, CHIP_W, FLAG_TAP_RADIUS, centerInBand, clampView, dragTip, fitGreen, fitHole, frameOf, holeFrame, holeShapes, isFlagTap, pan, pinChip, pinHome,
  toGround, toLngLat, toLocal, toScreen, zoomAbout, type Frame, type Hole, type Inset, type LngLat, type View, type XY,
} from "../topDown";

type HoleFile = { hole: number; meters: number; scenery: SceneryData; shapes: TracedShapes };
type PinKind = "shot" | "drop" | "tee" | "flag";
type Dot = { key: number; lng: number; lat: number; label: string };
interface ScoreState {
  tee: LngLat | null; flag: LngLat | null; dots: Dot[];
  pin: { show: boolean; kind: PinKind; reset: number; at: LngLat | null; label: string | null };
  view: "hole" | "green"; viewReset: number; canMoveDots: boolean; me: LngLat | null; inset: Inset;
}
declare global { interface Window { ReactNativeWebView?: { postMessage(text: string): void }; scoreSet(state: unknown): void } }

const HOLES = 18;
const ask = new URLSearchParams(location.search);
const course = (ask.get("course") ?? "").replace(/[^a-z0-9-]/g, "");
const hole = Math.min(HOLES, Math.max(1, Math.round(Number(ask.get("hole"))) || 1));
const demo = ask.get("demo") === "1";
const host = document.getElementById("scene")!, touch = document.getElementById("touch")!, art = document.getElementById("art")!;

function post(m: object) {
  const text = JSON.stringify(m);
  window.ReactNativeWebView?.postMessage(text);
  if (demo) console.log("page -> app", text); // demo only: shows what the app would get
}

let frame: Frame | null = null, shape: Hole | null = null, view: View | null = null;
let scene: ReturnType<typeof startScenery> | null = null;
let state: ScoreState | null = null;
let fitted: "hole" | "green" | null = "hole"; // the fit last applied; null once the player pans or zooms
let seenViewReset: number | null = null, seenPinReset: number | null = null;
let pinAt: XY | null = null;                    // the pin's tip on the ground (local meters); null = at its home spot on the screen
const dotsMoved = new Map<number, XY>();        // dots the player has dragged, until the next scoreSet

// ---- What the app sends (checked, so a bad message can't break the page) ----
const num = (v: unknown, otherwise = 0) => (typeof v === "number" && Number.isFinite(v) ? v : otherwise);
const lngLat = (v: unknown): LngLat | null => (Array.isArray(v) && Number.isFinite(v[0]) && Number.isFinite(v[1]) ? [v[0], v[1]] : null);
function readState(raw: unknown): ScoreState | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, any>, p = (s.pin && typeof s.pin === "object" ? s.pin : {}) as Record<string, any>;
  const kinds: PinKind[] = ["shot", "drop", "tee", "flag"];
  return {
    tee: lngLat(s.tee), flag: lngLat(s.flag), me: lngLat(s.me), canMoveDots: s.canMoveDots === true,
    dots: (Array.isArray(s.dots) ? s.dots : []).filter((d: any) => d && Number.isFinite(d.lng) && Number.isFinite(d.lat))
      .map((d: any) => ({ key: num(d.key), lng: d.lng, lat: d.lat, label: String(d.label ?? "") })),
    pin: { show: p.show === true, kind: kinds.includes(p.kind) ? p.kind : "shot", reset: num(p.reset), at: lngLat(p.at), label: typeof p.label === "string" ? p.label : null },
    view: s.view === "green" ? "green" : "hole", viewReset: num(s.viewReset),
    inset: { top: Math.max(0, num(s.inset?.top)), bottom: Math.max(0, num(s.inset?.bottom)) },
  };
}

const size = () => ({ w: host.clientWidth || window.innerWidth, h: host.clientHeight || window.innerHeight });
const inset = (): Inset => state?.inset ?? { top: 0, bottom: 0 };
const local = (p: LngLat) => toLocal(frame!, p);

function fit(kind: "hole" | "green") {
  if (!shape) return;
  const { w, h } = size(), flag = state?.flag ? local(state.flag) : null;
  view = kind === "green" ? fitGreen(shape, w, h, inset(), flag) : fitHole(shape, w, h, inset());
  fitted = kind;
  changed();
}

/** The screen size or the covered bands changed: re-fit if the player hasn't moved the view since the last fit. */
function reframe() {
  if (!shape || !view) return;
  if (fitted) return fit(fitted);
  const { w, h } = size();
  view = clampView(shape, { ...view, w, h, inset: inset() });
  changed();
}

window.scoreSet = (raw) => {
  const next = readState(raw);
  if (!next) return;
  const old = state;
  state = next;
  if (shape) apply(old);
};

/** Redraw from the latest state (old = the one before it, to see what changed). */
function apply(old: ScoreState | null) {
  if (!state || !shape) return;
  if (old && (old.inset.top !== state.inset.top || old.inset.bottom !== state.inset.bottom)) reframe();
  if (state.viewReset !== seenViewReset) { seenViewReset = state.viewReset; fit(state.view); }
  if (state.pin.reset !== seenPinReset) {
    seenPinReset = state.pin.reset;
    pinAt = state.pin.at ? local(state.pin.at) : null;
    if (grab.kind === "pin") grab = { kind: "none" }; // put back: the finger lets go of it
  }
  for (const key of [...dotsMoved.keys()]) if (!(grab.kind === "dot" && grab.key === key)) dotsMoved.delete(key);
  changed();
}

// ---- Drawing: SVG over the canvas, placed from the view every time it changes (crisp at any zoom) ----
const NS = "http://www.w3.org/2000/svg";
function svg(tag: string, attrs: Record<string, string | number>, text?: string) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  return node;
}
const PIN_COLORS: Record<PinKind, string> = { shot: "#d4a93a", drop: "#ffffff", tee: "#f3ead2", flag: "#d83a32" };
/** The pin's art, drawn with its TIP at (0, 0) pointing down. Swap this one function for the real design later. */
function pinArt(kind: PinKind) {
  const g = svg("g", { stroke: "#1d1a12", "stroke-width": 1.5, "stroke-linejoin": "round" });
  g.append(svg("path", { d: "M0 0 L-10 -24 L10 -24 Z", fill: PIN_COLORS[kind] }), svg("circle", { cx: 0, cy: -30, r: 7, fill: PIN_COLORS[kind] }));
  return g;
}
const at = (node: Element, [x, y]: XY) => { node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`); return node; };

let drawQueued = false, shown: View | null = null;
let chip: ReturnType<typeof pinChip> = null; // the "pin is over here" chip as last drawn
function changed() {
  // The 3D picture is redrawn only when the view itself moved (views are replaced, never changed in place);
  // a new label or dot only redraws the SVG.
  if (view && view !== shown && scene?.topDown) { shown = view; scene.topDown.show(view); }
  if (!drawQueued) { drawQueued = true; requestAnimationFrame(draw); }
}
const pinScreen = (): XY => (pinAt && view ? toScreen(view, pinAt) : pinHome(size().w, size().h, inset()));
const dotGround = (d: Dot): XY => dotsMoved.get(d.key) ?? local([d.lng, d.lat]);
const flagScreen = () => (state?.flag && view ? toScreen(view, local(state.flag)) : null);

function draw() {
  drawQueued = false;
  const parts: Element[] = [];
  if (state && view) {
    const v = view, s = state, scr = (p: XY) => toScreen(v, p);
    // Lines: tee, then each dropped shot in order.
    const path = [...(s.tee ? [scr(local(s.tee))] : []), ...s.dots.map((d) => scr(dotGround(d)))];
    if (path.length > 1) {
      const points = path.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      parts.push(svg("polyline", { points, fill: "none", stroke: "#0f2a1e", "stroke-opacity": 0.5, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }),
        svg("polyline", { points, fill: "none", stroke: "#fff", "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    }
    if (s.tee) parts.push(at(svg("circle", { r: 7, fill: "#f3ead2", stroke: "#0f2a1e", "stroke-width": 2 }), scr(local(s.tee))));
    if (s.flag) {
      const g = svg("g", {});
      g.append(svg("circle", { r: 3.5, fill: "#0f2a1e" }), svg("path", { d: "M0 0 V-30", stroke: "#fff", "stroke-width": 2 }), svg("path", { d: "M1 -30 L17 -25 L1 -20 Z", fill: "#d83a32", stroke: "#0f2a1e", "stroke-width": 1 }));
      parts.push(at(g, scr(local(s.flag))));
    }
    for (const d of s.dots) {
      const g = svg("g", { class: "dot" });
      g.append(svg("circle", { r: 10, fill: "#fff", stroke: "#0f2a1e", "stroke-width": 2 }), svg("text", { "text-anchor": "middle", dy: 4 }, d.label));
      parts.push(at(g, scr(dotGround(d))));
    }
    if (s.me) parts.push(at(svg("circle", { r: 7, fill: "#2f80ff", stroke: "#fff", "stroke-width": 2.5 }), scr(local(s.me))));
    // A placed pin left out of reach (under the app's panels or off the side): a chip at the band's edge brings it back.
    chip = s.pin.show && pinAt && grab.kind === "none" ? pinChip(v, pinScreen()) : null;
    if (chip) {
      const g = svg("g", { class: "chip" }), [tx, ty] = chip.toward, ax = tx * (CHIP_W / 2 + 7), ay = ty * (CHIP_H / 2 + 7);
      g.append(svg("rect", { x: -CHIP_W / 2, y: -CHIP_H / 2, width: CHIP_W, height: CHIP_H, rx: CHIP_H / 2, fill: PIN_COLORS.shot, stroke: "#1d1a12", "stroke-width": 1.5 }),
        svg("path", { d: `M${(ax + tx * 8).toFixed(1)} ${(ay + ty * 8).toFixed(1)} L${(ax - ty * 7).toFixed(1)} ${(ay + tx * 7).toFixed(1)} L${(ax + ty * 7).toFixed(1)} ${(ay - tx * 7).toFixed(1)} Z`, fill: PIN_COLORS.shot, stroke: "#1d1a12", "stroke-width": 1.5 }),
        svg("text", { "text-anchor": "middle", dy: 5 }, "Pin"));
      parts.push(at(g, [chip.x, chip.y]));
    }
    if (s.pin.show) {
      const tip = pinScreen();
      parts.push(at(pinArt(s.pin.kind), tip));
      if (s.pin.label) {
        const left = tip[0] > size().w - 100; // near the right edge the label goes on the other side
        parts.push(svg("text", { class: "label", x: tip[0] + (left ? -18 : 18), y: tip[1] - 25, "text-anchor": left ? "end" : "start" }, s.pin.label));
      }
    }
  }
  art.replaceChildren(...parts);
}

// ---- Touch: pin first, then a movable dot, else pan (near the flag it may be a flag tap); a second finger pinches ----
type Grab =
  | { kind: "none" }
  | { kind: "pin"; id: number; moved: boolean }
  | { kind: "dot"; id: number; key: number; offset: XY }
  | { kind: "pan"; id: number; start: XY; far: number; flag: XY | null }
  | { kind: "pinch"; ids: [number, number] };
let grab: Grab = { kind: "none" };
const fingers = new Map<number, XY>(); // where each finger in the gesture was last
const gap = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const spot = (e: PointerEvent): XY => { const r = touch.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

/** The pin's touch area: 44 px wide, from a little below its tip to above its head. */
const onPin = ([x, y]: XY) => { const [tx, ty] = pinScreen(); return Math.abs(x - tx) <= 22 && y >= ty - 50 && y <= ty + 12; };
const dotUnder = (p: XY) => (state?.canMoveDots && view ? state.dots.find((d) => gap(toScreen(view!, dotGround(d)), p) <= 22) ?? null : null);

// Spots go to the app at most once per animation frame while moving, then once more (moving: false) when the finger lifts.
let pinQueued = false, dotQueued: number | null = null;
function sendPin(moving: boolean) {
  if (!view || !frame) return;
  const [lng, lat] = toLngLat(frame, pinAt ?? toGround(view, pinScreen()));
  post({ t: "pin", lng, lat, moving });
}
function sendDot(key: number, moving: boolean) {
  const p = dotsMoved.get(key);
  if (!p || !frame) return;
  const [lng, lat] = toLngLat(frame, p);
  post({ t: "dot", key, lng, lat, moving });
}
function queuePin() { if (pinQueued) return; pinQueued = true; requestAnimationFrame(() => { if (pinQueued) { pinQueued = false; sendPin(true); } }); }
function queueDot(key: number) {
  if (dotQueued !== null) return;
  dotQueued = key;
  requestAnimationFrame(() => { if (dotQueued !== null) { const k = dotQueued; dotQueued = null; sendDot(k, true); } });
}

touch.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (!view || !shape || (e.pointerType === "mouse" && e.button !== 0)) return;
  const p = spot(e);
  if (grab.kind === "pin" || grab.kind === "dot" || grab.kind === "pinch") return; // dragging: a second finger is ignored
  touch.setPointerCapture?.(e.pointerId);
  if (grab.kind === "pan") { // second finger: pinch
    fingers.set(e.pointerId, p);
    grab = { kind: "pinch", ids: [grab.id, e.pointerId] };
    return;
  }
  fingers.clear(); fingers.set(e.pointerId, p);
  const dot = dotUnder(p), flag = flagScreen();
  // The chip: the view pans so the pin is in the middle of the band (the pin itself never moves).
  if (chip && pinAt && Math.abs(p[0] - chip.x) <= CHIP_W / 2 && Math.abs(p[1] - chip.y) <= CHIP_H / 2) {
    view = centerInBand(shape, view, pinAt); fitted = null; changed();
    fingers.clear(); grab = { kind: "none" };
    return;
  }
  if (state?.pin.show && onPin(p)) grab = { kind: "pin", id: e.pointerId, moved: false };
  else if (dot) { const d = toScreen(view, dotGround(dot)); grab = { kind: "dot", id: e.pointerId, key: dot.key, offset: [d[0] - p[0], d[1] - p[1]] }; }
  else grab = { kind: "pan", id: e.pointerId, start: p, far: 0, flag: flag && gap(flag, p) <= FLAG_TAP_RADIUS ? flag : null };
});

touch.addEventListener("pointermove", (e) => {
  const was = fingers.get(e.pointerId);
  if (!was || !view || !shape) return;
  const p = spot(e);
  fingers.set(e.pointerId, p);
  if (grab.kind === "pin" && grab.id === e.pointerId) {
    if (p[0] === was[0] && p[1] === was[1]) return;
    grab.moved = true; pinAt = toGround(view, dragTip(p)); queuePin(); changed();
  }
  else if (grab.kind === "dot" && grab.id === e.pointerId) {
    dotsMoved.set(grab.key, toGround(view, [p[0] + grab.offset[0], p[1] + grab.offset[1]]));
    queueDot(grab.key); changed();
  } else if (grab.kind === "pan" && grab.id === e.pointerId) {
    grab.far = Math.max(grab.far, gap(grab.start, p));
    view = pan(shape, view, p[0] - was[0], p[1] - was[1]); fitted = null; changed();
  } else if (grab.kind === "pinch" && grab.ids.includes(e.pointerId)) {
    const other = fingers.get(grab.ids[0] === e.pointerId ? grab.ids[1] : grab.ids[0]);
    if (!other) return;
    const before = gap(was, other), after = gap(p, other);
    const midWas: XY = [(was[0] + other[0]) / 2, (was[1] + other[1]) / 2], mid: XY = [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2];
    if (before > 1) view = zoomAbout(shape, view, after / before, midWas[0], midWas[1]);
    view = pan(shape, view, mid[0] - midWas[0], mid[1] - midWas[1]); fitted = null; changed();
  }
});

function lift(e: PointerEvent) {
  if (!fingers.has(e.pointerId)) return;
  const p = spot(e);
  fingers.delete(e.pointerId);
  // A tap on the pin with no move is not a placement: nothing is sent and the pin stays where it was.
  if (grab.kind === "pin" && grab.id === e.pointerId) { pinQueued = false; if (grab.moved) sendPin(false); grab = { kind: "none" }; }
  else if (grab.kind === "dot" && grab.id === e.pointerId) { dotQueued = null; sendDot(grab.key, false); grab = { kind: "none" }; }
  else if (grab.kind === "pan" && grab.id === e.pointerId) {
    if (e.type === "pointerup" && isFlagTap(grab.start, p, grab.far, grab.flag)) post({ t: "flag" });
    grab = { kind: "none" };
  } else if (grab.kind === "pinch" && grab.ids.includes(e.pointerId)) {
    const left = grab.ids.find((id) => id !== e.pointerId)!, there = fingers.get(left);
    // One finger stays down: it carries on panning (never a flag tap).
    grab = there ? { kind: "pan", id: left, start: there, far: Infinity, flag: null } : { kind: "none" };
  }
  if (!fingers.size) grab = { kind: "none" };
  changed(); // the gesture ended: the pin's chip may need showing
}
touch.addEventListener("pointerup", lift);
touch.addEventListener("pointercancel", lift);
touch.addEventListener("wheel", (e) => { // a computer's mouse wheel zooms
  e.preventDefault();
  if (!view || !shape) return;
  const r = touch.getBoundingClientRect();
  view = zoomAbout(shape, view, Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top); fitted = null; changed();
}, { passive: false });
window.addEventListener("resize", reframe);

// ---- Load the hole ----
async function open() {
  post({ t: "state", state: "loading", hole });
  try {
    const reply = await fetch(`${course}/${hole}.json`);
    if (!reply.ok) throw new Error(String(reply.status));
    const file = (await reply.json()) as HoleFile;
    const f = frameOf(file.scenery.mercatorBox, file.scenery.widthMeters), found = holeShapes(file.shapes, hole, f);
    if (!found) throw new Error(`No hole line for hole ${hole}.`);
    frame = f; shape = holeFrame(found.line, found.green, found.greens);
    let lost = false;
    scene = startScenery(host, file.scenery, file.shapes, {
      photo: `${course}/${hole}.jpg`, holeMeters: file.meters, topDown: true,
      ready: () => { if (!lost) post({ t: "state", state: "ready", hole }); },
      failed: () => post({ t: "state", state: "failed", hole }),
    });
    scene.renderer.domElement.addEventListener("webglcontextlost", () => { lost = true; post({ t: "state", state: "failed", hole }); });
    const { w, h } = size();
    view = fitHole(shape, w, h, inset()); fitted = "hole";
    if (state) apply(null); else changed(); // before the first scoreSet: just the hole, no overlays
    if (demo) showDemo(file);
  } catch { post({ t: "state", state: "failed", hole }); }
}

// ---- DEMO ONLY (&demo=1, for checking on a computer): a sample state, as the app would send it ----
function showDemo(file: HoleFile) {
  const line = file.shapes.features.find((s) => s.properties.kind === "hole_line" && s.properties.holes?.includes(hole));
  if (!line) return;
  const pts = line.geometry.coordinates as number[][], tee = pts[0], flag = pts[pts.length - 1];
  const part = (t: number): LngLat => [tee[0] + (flag[0] - tee[0]) * t, tee[1] + (flag[1] - tee[1]) * t];
  const [top, bottom] = (ask.get("inset") ?? "0,0").split(",").map(Number); // &inset=90,200 pretends the app covers the top and bottom
  window.scoreSet({
    tee: [tee[0], tee[1]], flag: [flag[0], flag[1]],
    dots: [{ key: 1, lng: part(0.45)[0], lat: part(0.45)[1], label: "1" }, { key: 2, lng: part(0.78)[0], lat: part(0.78)[1], label: "2" }],
    pin: { show: true, kind: "shot", reset: 1, at: null, label: "88 yd" },
    view: "hole", viewReset: 1, canMoveDots: true, me: part(0.02), inset: { top: top || 0, bottom: bottom || 0 },
  });
}
// ---- end of demo ----

void open();
