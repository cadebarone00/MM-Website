/**
 * GPS scoring on the 3D hole (owner 2026-12-19): the same 3D hole as Scout In 3D, seen from straight above. The app shows
 * this page full screen in a web window and does all the scoring; this page only draws, reports spots and redraws what
 * it is told. Contract: .superpowers/sdd/gps-3d-scoring/design.md. Built by scripts/scenery/courseHoles.ts into public/course-3d/.
 *   /course-3d/score.html?course=pete-dye&hole=1          (&demo=1 on a computer: draws a sample state)
 * Page -> app: { t: "state" | "pin" | "dot" | "flag", ... }. App -> page: window.scoreSet(state).
 */
import { lineStart } from "../../../../lib/platform/golfGps/shots/dots";
import { startScenery, type SceneryData, type TracedShapes } from "../scene";
import {
  CHIP_H, CHIP_W, FLAG_TAP_RADIUS, centerInBand, clampView, dragTip, fitGreen, fitGreenTilted, fitHole, fitBehind, frameOf, holeFrame, holeShapes, isFlagTap, onHole, pan, pinChip, pinHome, isTap,
  between, placeTags, flightLine, holdOnHole, tiltCamera, toGround, toLngLat, toLocal, toScreen, toScreenLine, turnView, zoomAbout, type Frame, type Hole, type Inset, type LngLat, type View, type XY,
} from "../topDown";

type HoleFile = { hole: number; meters: number; scenery: SceneryData; shapes: TracedShapes };
type PinKind = "shot" | "drop" | "tee" | "flag";
/** `penalty` = red, and its line stops there; the next line starts at `drop`, or where this shot did (`replay`). */
type Dot = { key: number; lng: number; lat: number; label: string; penalty?: boolean; drop?: LngLat; replay?: boolean;
  /** Looking back at a hole: how the shot flew, and whether it finished on the green. */ flight?: { apexFeet: number | null; curve: number | null; roll: boolean }; onGreen?: boolean };
/** One player's shot when looking at several players at once: their colour, their initials on the ball. */
type CrowdShot = { player: number; from: LngLat; to: LngLat; label: string; color: string; penalty: boolean; ball: boolean; flight: { apexFeet: number | null; curve: number | null; roll: boolean } };
/** `stand` = where they are seen from; `fly` = a new number sends them all flying at once (null = just the lines); `pick` = the player who stands out. */
type Crowd = { shots: CrowdShot[]; stand: LngLat; fly: number | null; pick: number | null };
interface ScoreState {
  tee: LngLat | null; flag: LngLat | null; dots: Dot[];
  pin: { show: boolean; kind: PinKind; reset: number; at: LngLat | null; label: string | null };
  view: "hole" | "green"; viewReset: number; canMoveDots: boolean; me: LngLat | null; inset: Inset;
  /** true = the tilted 3D view; false = straight down. */ tilt: boolean;
  /** Draw the yardage line: tee, my spot (or a dot I can drag), pin. */ guide: boolean;
  /** Looking back at a finished hole: "all" its shots from behind the tee, or "play" (each added dot is traced, then the view follows it). */ review: "all" | "play" | null;
  /** Several players' shots at once (then `dots` is empty). A tap on a ball is sent as { t: "pick" }. */ crowd: Crowd | null;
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
let trees: HoleFile["scenery"]["trees"] = [];
let aimStart = 0.7;                             // the yardage dot's starting spot, tee (0) to pin (1): see clearAim
let aim: XY | null = null;                      // where the player dragged the yardage dot (null = its starting spot)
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
      .map((d: any) => ({ key: num(d.key), lng: d.lng, lat: d.lat, label: String(d.label ?? ""), penalty: d.penalty === true, drop: lngLat(d.drop) ?? undefined, replay: d.replay === true, onGreen: d.onGreen === true,
        flight: d.flight && typeof d.flight === "object" ? { apexFeet: Number.isFinite(d.flight.apexFeet) ? d.flight.apexFeet : null, curve: Number.isFinite(d.flight.curve) ? d.flight.curve : null, roll: d.flight.roll === true } : undefined })),
    pin: { show: p.show === true, kind: kinds.includes(p.kind) ? p.kind : "shot", reset: num(p.reset), at: lngLat(p.at), label: typeof p.label === "string" ? p.label : null },
    view: s.view === "green" ? "green" : "hole", viewReset: num(s.viewReset),
    inset: { top: Math.max(0, num(s.inset?.top)), bottom: Math.max(0, num(s.inset?.bottom)) },
    tilt: s.tilt === true, guide: s.guide === true, review: s.review === "all" || s.review === "play" ? s.review : null,
    crowd: readCrowd(s.crowd),
  };
}
function readCrowd(raw: any): Crowd | null {
  const stand = lngLat(raw?.stand);
  if (!stand || !Array.isArray(raw.shots)) return null;
  return { stand, fly: Number.isFinite(raw.fly) ? raw.fly : null, pick: Number.isFinite(raw.pick) ? raw.pick : null,
    shots: raw.shots.flatMap((c: any): CrowdShot[] => {
      const from = lngLat(c?.from), to = lngLat(c?.to), f = c?.flight ?? {};
      return from && to ? [{ player: num(c.player), from, to, label: String(c.label ?? ""), color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#ffffff", penalty: c.penalty === true, ball: c.ball !== false,
        flight: { apexFeet: Number.isFinite(f.apexFeet) ? f.apexFeet : null, curve: Number.isFinite(f.curve) ? f.curve : null, roll: f.roll === true } }] : [];
    }) };
}

const size = () => ({ w: host.clientWidth || window.innerWidth, h: host.clientHeight || window.innerHeight });
const inset = (): Inset => state?.inset ?? { top: 0, bottom: 0 };
const local = (p: LngLat) => toLocal(frame!, p);

/** `glide` = the 3D view flies there instead of jumping. */
function fit(kind: "hole" | "green", glide = false) {
  if (!shape) return;
  const from = view;
  const { w, h } = size(), flag = state?.flag ? local(state.flag) : null;
  if (state?.tilt && scene) view = kind === "green" ? fitGreenTilted(shape, w, h, inset(), flag, ground) : fitBehind(shape, w, h, inset(), ballAt(), ground);
  else view = kind === "green" ? fitGreen(shape, w, h, inset(), flag) : fitHole(shape, w, h, inset());
  fitted = kind; motion = null;
  clearAim(view);
  if (glide && from?.ground && view.ground) { motion = { kind: "fly", from, to: view, start: performance.now() }; view = from; }
  if (view.ground) move();
  changed();
}
/** A fresh pin waits in the middle of the map: the yardage dot starts where this view keeps it clear of that. */
function clearAim(v: View) {
  if (!state?.tee || !state.flag) return;
  const tee = local(state.tee), flag = local(state.flag), home = pinHome(v.w, v.h, v.inset);
  const clear = (t: number) => { const [x, y] = toScreen(v, [tee[0] + (flag[0] - tee[0]) * t, tee[1] + (flag[1] - tee[1]) * t]); return Math.hypot(x - home[0], y - home[1]) > 60; };
  aimStart = [0.7, 0.8, 0.9, 0.55, 0.4].find(clear) ?? 0.7;
}
/** Where shot `index`'s line starts: the tee, the dot before it, or where the ball was dropped. */
function startOf(index: number): XY {
  const from = lineStart(state?.dots ?? [], index);
  if (from === "tee") return state?.tee ? local(state.tee) : shape!.tee;
  const before = state!.dots[from.dot];
  return from.drop ? local(before.drop!) : dotGround(before);
}
/** Where the next shot is played from. */
const ballAt = () => state?.crowd ? local(state.crowd.stand) : startOf(state?.review === "all" ? 0 : state?.dots.length ?? 0);
/** Changes when a shot is added or taken back, or a drop is placed (not when a dot is dragged). */
const played = (s: ScoreState) => s.dots.map((d) => `${d.key}${d.drop ?? ""}${d.replay ? "r" : ""}`).join();

// ---- 3D free roam (like Scout's, owner 2026-12-31): flying to a view, gliding on after a swipe, rising over trees ----
type Motion = { kind: "fly"; from: View; to: View; start: number } | { kind: "glide"; dx: number; dy: number };
let motion: Motion | null = null, moving = false;
const FLY_MS = 650, SLOWING = 0.94; // the share of its speed a glide keeps each frame
function move() { if (!moving) { moving = true; requestAnimationFrame(step); } }
function step() {
  moving = false;
  if (!view?.ground || !shape) { motion = null; return; }
  if (motion?.kind === "fly") {
    const t = Math.min(1, (performance.now() - motion.start) / FLY_MS);
    view = between(motion.from, motion.to, t * t * (3 - 2 * t));
    if (t === 1) motion = null;
    changed(); move();
    return;
  }
  let going = false;
  if (motion?.kind === "glide") {
    view = pan(shape, view, motion.dx, motion.dy);
    motion.dx *= SLOWING; motion.dy *= SLOWING; going = true;
    if (Math.hypot(motion.dx, motion.dy) < 0.3) motion = null;
  }
  const { eye } = tiltCamera(view); // under a tree top: rise over it a little each frame
  if (trees.some((t) => eye[2] < t.base + t.height + 1.5 && Math.hypot(t.x - eye[0], t.y - eye[1]) < t.crown + 1.5) && (view.tilt ?? 0) > 0.1) {
    view = turnView(shape, view, 0, -0.025); going = true;
  }
  if (going) { changed(); move(); }
}

const ground = (x: number, y: number) => scene?.tools.heightAt(x, -y) ?? 0;

/** The screen size or the covered bands changed: re-fit if the player hasn't moved the view since the last fit. */
function reframe() {
  if (!shape || !view) return;
  if (fitted) return fit(fitted);
  const { w, h } = size();
  view = view.ground ? pan(shape, { ...view, w, h, inset: inset() }, 0, 0) : clampView(shape, { ...view, w, h, inset: inset() });
  changed();
}

window.scoreSet = (raw) => {
  const next = readState(raw);
  if (!next) return;
  const old = state;
  state = next;
  if (shape) apply(old);
};

/** A replayed shot being drawn from its start to its end; then the view moves on to where it finished. */
let trace: { key: number; start: number } | null = null;
const TRACE_MS = 1300;
const traced = () => (trace ? Math.min(1, (performance.now() - trace.start) / TRACE_MS) : 1);
function follow() {
  if (!trace || !state) return;
  if (traced() < 1) { changed(); requestAnimationFrame(follow); return; }
  trace = null;
  fit(state.dots[state.dots.length - 1]?.onGreen ? "green" : "hole", true);
}

/** Everyone's shots flying at once: they leave when the view has got there. */
let crowdStart: number | null = null;
const crowdUpTo = () => (crowdStart === null ? 1 : Math.max(0, Math.min(1, (performance.now() - crowdStart) / TRACE_MS)));
function crowdFly() {
  if (crowdStart === null) return;
  if (crowdUpTo() < 1) requestAnimationFrame(crowdFly); else crowdStart = null;
  changed();
}

/** Redraw from the latest state (old = the one before it, to see what changed). */
function apply(old: ScoreState | null) {
  if (!state || !shape) return;
  if (old && (old.inset.top !== state.inset.top || old.inset.bottom !== state.inset.bottom)) reframe();
  const again = state.viewReset !== seenViewReset;
  if (!!old?.tilt !== state.tilt) fit(state.view); // 2D <-> 3D
  else if (again) fit(state.view, true);
  else if (state.tilt && !state.review && state.view === "hole" && old && played(old) !== played(state)) fit("hole", true); // behind the new ball
  seenViewReset = state.viewReset;
  if (state.review !== "play" || !state.dots.some((d) => d.key === trace?.key)) trace = null;
  if (state.review === "play" && old?.review === "play" && state.dots.length === old.dots.length + 1) { trace = { key: state.dots[state.dots.length - 1].key, start: performance.now() }; requestAnimationFrame(follow); }
  const fly = state.crowd?.fly ?? null;
  if (fly === null) crowdStart = null;
  else if (fly !== (old?.crowd?.fly ?? null)) { crowdStart = performance.now() + FLY_MS; requestAnimationFrame(crowdFly); }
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
const RED = "#d83a32"; // a shot that took a penalty
const PIN_COLORS: Record<PinKind, string> = { shot: "#d4a93a", drop: "#ffffff", tee: "#f3ead2", flag: "#d83a32" };
/** A golf flag standing in the hole: the bottom of the pin is the spot (owner 2026-12-30). */
function flagArt(size = 1) {
  const g = svg("g", { transform: `scale(${size})` });
  g.append(svg("ellipse", { rx: 6, ry: 3, fill: "#0f2a1e", stroke: "#fff", "stroke-width": 1.2 }),
    svg("path", { d: "M0 0 V-40", stroke: "#1d1a12", "stroke-width": 4.5, "stroke-linecap": "round" }), svg("path", { d: "M0 0 V-40", stroke: "#fff", "stroke-width": 2.5, "stroke-linecap": "round" }),
    svg("path", { d: "M1 -40 L24 -32.5 L1 -25 Z", fill: "#d83a32", stroke: "#1d1a12", "stroke-width": 1.2, "stroke-linejoin": "round" }));
  return g;
}
/** A golf ball on a tee: the bottom of the tee is the spot (owner 2026-12-30). */
function teeArt(size = 1) {
  const g = svg("g", { transform: `scale(${size})` });
  g.append(svg("path", { d: "M0 0 L-2 -13 L-7 -18 H7 L2 -13 Z", fill: "#d4a93a", stroke: "#1d1a12", "stroke-width": 1.2, "stroke-linejoin": "round" }),
    svg("circle", { cy: -26, r: 9, fill: "#fff", stroke: "#1d1a12", "stroke-width": 1.2 }));
  for (const [x, y] of [[-3, -29], [3, -29], [0, -25], [-4, -23], [4, -23]]) g.append(svg("circle", { cx: x, cy: y, r: 0.9, fill: "#b9b9b0" }));
  return g;
}
/** The pin's art, drawn with its TIP at (0, 0) pointing down. */
function pinArt(kind: PinKind) {
  if (kind === "flag") return flagArt(1.15);
  if (kind === "tee") return teeArt(1.25);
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
/** The yardage dot: my own spot when I'm on this hole, else a dot between the tee and the pin that can be dragged. */
function guideDot(): { at: XY; mine: boolean } | null {
  if (!state?.guide || !shape || !state.tee || !state.flag || state.view === "green") return null;
  const me = state.me ? local(state.me) : null;
  if (me && onHole(shape, me)) return { at: me, mine: true };
  const tee = local(state.tee), flag = local(state.flag);
  return { at: aim ?? [tee[0] + (flag[0] - tee[0]) * aimStart, tee[1] + (flag[1] - tee[1]) * aimStart], mine: false };
}
const yards = (a: XY, b: XY) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.9144);
const flagScreen = () => (state?.flag && view ? toScreen(view, local(state.flag)) : null);

/** A line with a dark edge, so it shows on any ground. */
function lineArt(pieces: XY[][], color: string, opacity = 1) {
  const d = pieces.map((piece) => piece.map(([x, y], n) => `${n ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")).join(" ");
  return [{ stroke: "#0f2a1e", "stroke-opacity": 0.5 * opacity, "stroke-width": 5 }, { stroke: color, "stroke-opacity": opacity, "stroke-width": 2.5 }]
    .map((look) => svg("path", { d, fill: "none", ...look, "stroke-linecap": "round" }));
}
const DIM = 0.28;
/** A golf ball with light on it (owner 2026-12-31), its middle at (0, 0). A penalty has a red ring. */
function ballArt(penalty: boolean) {
  const g = svg("g", {});
  if (penalty) g.append(svg("circle", { r: 11, fill: "none", stroke: RED, "stroke-width": 3 }));
  g.append(svg("ellipse", { cx: 1.5, cy: 7.5, rx: 7, ry: 2.4, fill: "#0f2a1e", "fill-opacity": 0.4 }), svg("circle", { r: 7.5, fill: "url(#ball)", stroke: "#4c5650", "stroke-width": 0.6 }));
  for (const [x, y] of [[-3.4, -2.2], [0, -4], [3.2, -2.4], [-1.6, 0.4], [1.9, 0.6], [-4.4, 1.6], [4.9, 1.2], [-1.9, 3.7], [1.7, 4]]) g.append(svg("circle", { cx: x, cy: y, r: 0.75, fill: "#5d6761", "fill-opacity": 0.4 }));
  return g;
}
function ballShade() {
  const defs = svg("defs", {}), shade = svg("radialGradient", { id: "ball", cx: "35%", cy: "28%", r: "78%" });
  for (const [offset, color] of [["0%", "#ffffff"], ["45%", "#eceee9"], ["80%", "#b4bbb4"], ["100%", "#7c867f"]]) shade.append(svg("stop", { offset, "stop-color": color }));
  defs.append(shade);
  return defs;
}
const TAG_H = 18; // the initials' tag beside a ball
const tagWidth = (label: string) => (label.length > 2 ? 32 : 26);
let crowdSpots: { player: number; at: XY }[] = []; // balls and tags as last drawn, for taps
/** Every ball of the crowd that is down, where it lies, with the player's initials beside it. A tag never covers a ball or another tag while there is room; the picked player's are on top. */
function crowdBallArt(crowd: Crowd, v: View): Element[] {
  const down = crowdUpTo() < 1 ? [] : crowd.shots.filter((c) => c.ball).map((c) => ({ c, spot: toScreen(v, local(c.to)) }))
    .filter(({ spot: [x, y] }) => x > -20 && x < v.w + 20 && y > -20 && y < v.h + 20);
  const tags = placeTags(down.map((d) => d.spot), down.map((d) => tagWidth(d.c.label)), TAG_H, 8);
  crowdSpots = down.flatMap(({ c, spot }, i) => [{ player: c.player, at: tags[i] }, { player: c.player, at: spot }]);
  const seen = (c: CrowdShot) => (crowd.pick === null || crowd.pick === c.player ? 1 : DIM), top = (c: CrowdShot) => Number(c.player === crowd.pick);
  const order = down.map((d, i) => ({ ...d, tag: tags[i] })).sort((a, b) => top(a.c) - top(b.c));
  const balls = order.map(({ c, spot }) => { const g = svg("g", { opacity: seen(c) }); g.append(ballArt(c.penalty)); return at(g, spot); });
  const names = order.map(({ c, spot, tag }) => {
    const g = svg("g", { class: "dot", opacity: seen(c) }), w = tagWidth(c.label), back: XY = [spot[0] - tag[0], spot[1] - tag[1]];
    if (Math.hypot(back[0], back[1]) > w / 2 + 16) g.append(svg("line", { x1: back[0], y1: back[1], x2: 0, y2: 0, stroke: c.color, "stroke-width": 1.5, "stroke-opacity": 0.9 }));
    g.append(svg("rect", { x: -w / 2, y: -TAG_H / 2, width: w, height: TAG_H, rx: 6, fill: c.color, stroke: c.penalty ? RED : "#0f2a1e", "stroke-width": c.penalty ? 2 : 1 }), svg("text", { "text-anchor": "middle", dy: 4 }, c.label));
    return at(g, tag);
  });
  return [ballShade(), ...balls, ...names];
}

function draw() {
  drawQueued = false;
  const parts: Element[] = [];
  if (state && view) {
    const v = view, s = state, scr = (p: XY) => toScreen(v, p);
    // The yardage line under everything: tee, dot, pin, with the yards on each part.
    const dotAt = guideDot();
    if (dotAt && s.tee && s.flag) {
      const tee = local(s.tee), flag = local(s.flag), ends: [XY, XY][] = [[tee, dotAt.at], [dotAt.at, flag]];
      for (const [a, b] of ends) {
        const seen = toScreenLine(v, a, b);
        if (!seen) continue;
        const [p, q] = seen, line = { x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: q[0].toFixed(1), y2: q[1].toFixed(1), "stroke-linecap": "round" };
        parts.push(svg("line", { ...line, stroke: "#0f2a1e", "stroke-opacity": 0.45, "stroke-width": 4 }), svg("line", { ...line, stroke: "#f3ead2", "stroke-width": 1.8 }));
        const far = yards(a, b);
        if (far < 5 || gap(p, q) < 34) continue;
        const g = svg("g", { class: "yards" }), text = `${far}`;
        g.append(svg("rect", { x: -21, y: -12, width: 42, height: 24, rx: 12, fill: "#0f2a1e", "fill-opacity": 0.88 }), svg("text", { "text-anchor": "middle", dy: 5 }, text));
        parts.push(at(g, [(p[0] + q[0]) / 2 + 34, (p[1] + q[1]) / 2]));
      }
      if (!dotAt.mine) { const g = svg("g", {}); g.append(svg("circle", { r: 13, fill: "#f3ead2", "fill-opacity": 0.25, stroke: "#fff", "stroke-width": 2.5 }), svg("circle", { r: 2.5, fill: "#fff" })); parts.push(at(g, scr(dotAt.at))); }
    }
    // Lines: each shot from where it was played. A penalty shot is red and its line stops there.
    s.dots.forEach((dot, i) => {
      const unknown = !s.tee && lineStart(s.dots, i) === "tee", straight = unknown || dot.flight ? null : toScreenLine(v, startOf(i), dotGround(dot));
      const pieces = straight ? [straight] : !unknown && dot.flight ? flightLine(v, startOf(i), dotGround(dot), dot.flight, trace?.key === dot.key ? traced() : 1) : [];
      if (!pieces.length) return;
      parts.push(...lineArt(pieces, dot.penalty ? RED : "#fff"));
    });
    for (const c of s.crowd?.shots ?? []) {
      const pieces = flightLine(v, local(c.from), local(c.to), c.flight, crowdUpTo());
      if (pieces.length) parts.push(...lineArt(pieces, c.color, s.crowd!.pick === null || s.crowd!.pick === c.player ? 1 : DIM));
    }
    // A drop: a small open circle, where the next line starts.
    for (const d of s.dots) if (d.drop && d.key !== trace?.key) parts.push(at(svg("circle", { r: 6, fill: "#0f2a1e", stroke: "#fff", "stroke-width": 2.5 }), scr(local(d.drop))));
    if (s.tee) { const g = svg("g", {}); g.append(teeArt(0.8)); parts.push(at(g, scr(local(s.tee)))); }
    if (s.flag) {
      const g = svg("g", {}); g.append(flagArt(0.85));
      parts.push(at(g, scr(local(s.flag))));
    }
    for (const d of s.dots) {
      if (d.key === trace?.key) continue; // still in the air
      const g = svg("g", { class: "dot" });
      g.append(svg("circle", { r: 10, fill: d.penalty ? RED : "#fff", stroke: d.penalty ? "#fff" : "#0f2a1e", "stroke-width": 2 }), svg("text", { "text-anchor": "middle", dy: 4, ...(d.penalty ? { style: "fill:#fff" } : {}) }, d.label));
      parts.push(at(g, scr(dotGround(d))));
    }
    crowdSpots = [];
    if (s.crowd) parts.push(...crowdBallArt(s.crowd, v));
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
  | { kind: "aim"; id: number; offset: XY }
  | { kind: "pinch"; ids: [number, number]; twisted: number };
let grab: Grab = { kind: "none" };
let swipe = { dx: 0, dy: 0, at: 0 }; // the last swipe's speed (px a frame) and when it was measured
const TWIST_START = 0.14; // radians (8 degrees) before a pinch counts as a twist (as Scout's)
const fingers = new Map<number, XY>(); // where each finger in the gesture was last
const gap = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const spot = (e: PointerEvent): XY => { const r = touch.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

/** The pin's touch area: 44 px wide, from a little below its tip to above its head. */
const onPin = ([x, y]: XY) => { const [tx, ty] = pinScreen(); return Math.abs(x - tx) <= 22 && y >= ty - 50 && y <= ty + 12; };
const dotUnder = (p: XY) => (state?.canMoveDots && view ? state.dots.find((d) => gap(toScreen(view!, dotGround(d)), p) <= 22) ?? null : null);

/** The draggable yardage dot under a finger (never when it is my own spot). */
const aimUnder = (p: XY) => { const d = guideDot(); return !!(d && !d.mine && view && gap(toScreen(view, d.at), p) <= 24); };

/** The ground under a screen spot; in 3D never past this hole (the horizon is far away). */
const under = (p: XY): XY => { const g = toGround(view!, p); return view!.ground ? holdOnHole(shape!, g) : g; };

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
  if (grab.kind === "pin" || grab.kind === "dot" || grab.kind === "aim" || grab.kind === "pinch") return; // dragging: a second finger is ignored
  if (motion?.kind === "fly") view = motion.to; // a touch during a flight: be there already, so the finger lands on what it sees next
  motion = null; swipe = { dx: 0, dy: 0, at: 0 };
  touch.setPointerCapture?.(e.pointerId);
  if (grab.kind === "pan") { // second finger: pinch
    fingers.set(e.pointerId, p);
    grab = { kind: "pinch", ids: [grab.id, e.pointerId], twisted: 0 };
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
  else if (aimUnder(p)) { const d = toScreen(view, guideDot()!.at); grab = { kind: "aim", id: e.pointerId, offset: [d[0] - p[0], d[1] - p[1]] }; }
  else grab = { kind: "pan", id: e.pointerId, start: p, far: 0, flag: flag && gap(flag, p) <= FLAG_TAP_RADIUS ? flag : null };
});

touch.addEventListener("pointermove", (e) => {
  const was = fingers.get(e.pointerId);
  if (!was || !view || !shape) return;
  const p = spot(e);
  fingers.set(e.pointerId, p);
  if (grab.kind === "pin" && grab.id === e.pointerId) {
    if (p[0] === was[0] && p[1] === was[1]) return;
    grab.moved = true; pinAt = under(dragTip(p)); queuePin(); changed();
  }
  else if (grab.kind === "dot" && grab.id === e.pointerId) {
    dotsMoved.set(grab.key, under([p[0] + grab.offset[0], p[1] + grab.offset[1]]));
    queueDot(grab.key); changed();
  } else if (grab.kind === "aim" && grab.id === e.pointerId) {
    aim = under([p[0] + grab.offset[0], p[1] + grab.offset[1]]); changed();
  } else if (grab.kind === "pan" && grab.id === e.pointerId) {
    grab.far = Math.max(grab.far, gap(grab.start, p));
    view = pan(shape, view, p[0] - was[0], p[1] - was[1]); fitted = null; changed();
    const now = performance.now(), frames = Math.max(0.5, (now - swipe.at) / 16.7), fresh = now - swipe.at < 100 ? 0.6 : 1;
    if (swipe.at) swipe = { dx: swipe.dx * (1 - fresh) + ((p[0] - was[0]) / frames) * fresh, dy: swipe.dy * (1 - fresh) + ((p[1] - was[1]) / frames) * fresh, at: now };
    else swipe.at = now;
    if (view.ground) move();
  } else if (grab.kind === "pinch" && grab.ids.includes(e.pointerId)) {
    const other = fingers.get(grab.ids[0] === e.pointerId ? grab.ids[1] : grab.ids[0]);
    if (!other) return;
    const before = gap(was, other), after = gap(p, other);
    const midWas: XY = [(was[0] + other[0]) / 2, (was[1] + other[1]) / 2], mid: XY = [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2];
    if (before > 1) view = zoomAbout(shape, view, after / before, midWas[0], midWas[1]);
    if (view.ground) { // 3D: twist turns, both fingers sideways turn too, both up or down tilt
      const angle = (a: XY) => Math.atan2(a[1] - other[1], a[0] - other[0]), by = angle(p) - angle(was), turned = Math.atan2(Math.sin(by), Math.cos(by)), h = size().h;
      grab.twisted += turned;
      const twist = Math.abs(grab.twisted) < TWIST_START ? 0 : turned;
      view = turnView(shape, view, twist - (Math.PI * (mid[0] - midWas[0])) / h, -(Math.PI * (mid[1] - midWas[1])) / h);
      fitted = null; changed(); move();
      return;
    }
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
  else if (grab.kind === "aim" && grab.id === e.pointerId) grab = { kind: "none" };
  else if (grab.kind === "pan" && grab.id === e.pointerId) {
    if (e.type === "pointerup" && isFlagTap(grab.start, p, grab.far, grab.flag)) post({ t: "flag" });
    if (state?.crowd && e.type === "pointerup" && isTap(grab.far)) { // the nearest ball, or the grass (nobody)
      const near = [...crowdSpots].sort((a, b) => gap(a.at, p) - gap(b.at, p))[0];
      post({ t: "pick", player: near && gap(near.at, p) <= 24 ? near.player : null });
    }
    if (view?.ground && !isTap(grab.far) && Number.isFinite(grab.far) && performance.now() - swipe.at < 80) { motion = { kind: "glide", dx: swipe.dx, dy: swipe.dy }; move(); }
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
    frame = f; shape = holeFrame(found.line, found.green, found.greens); trees = file.scenery.trees;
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
    view: "hole", viewReset: 1, canMoveDots: true, review: null, me: ask.get("me") === "on" ? part(0.55) : null, tilt: ask.get("tilt") === "1", guide: true, inset: { top: top || 0, bottom: bottom || 0 },
  });
}
// ---- end of demo ----

void open();
