/**
 * Scout In 3D (owner 2026-12-19): one hole at a time, tee to green. The app shows this page in a web window
 * (mobile/src/app/courses/scout.tsx). Built by scripts/scenery/courseHoles.ts into public/course-3d/.
 *   /course-3d/viewer.html?course=pete-dye&hole=1
 * The app sends the phone's location with window.scoutAt(lng, lat); this page tells the app "loading", "ready" or "failed".
 */
import { startScenery, type HoleInfo, type SceneryData, type TracedShapes } from "../scene";

type HoleFile = { hole: number; meters: number; scenery: SceneryData; shapes: TracedShapes };
declare global { interface Window { ReactNativeWebView?: { postMessage(text: string): void }; scoutAt(lng: number, lat: number): void; scoutRetry(): void } }

const HOLES = 18;
const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const tell = (state: "loading" | "ready" | "failed", hole: number) => window.ReactNativeWebView?.postMessage(JSON.stringify({ state, hole }));

const ask = new URLSearchParams(location.search);
const course = (ask.get("course") ?? "").replace(/[^a-z0-9-]/g, "");
let hole = Math.min(HOLES, Math.max(1, Math.round(Number(ask.get("hole"))) || 1));
let scene: ReturnType<typeof startScenery> | null = null;
let here: number[] | null = null; // the phone's last location, lng-lat
let turn = 0;                     // goes up with every hole change, so a slow old hole never shows over a new one

function show(info: HoleInfo | null) {
  if (!info) return;
  el("front").textContent = String(info.front); el("middle").textContent = String(info.middle); el("back").textContent = String(info.back);
  const cells = info.hazards.length ? ["", "Reach", "Carry", ...info.hazards.flatMap((h) => [h.kind, String(h.reach), String(h.carry)])] : [];
  el("hazards").replaceChildren(...cells.map((text) => Object.assign(document.createElement("span"), { textContent: text })));
}

/** At the course: yardages from you. Anywhere else: from the spot picked on the Tee / Green slider. */
function place() {
  if (!scene) return;
  const mine = here ? scene.standHere(hole, here) : null;
  const onHole = !!mine, was = el("walk").hidden;
  el("walk").hidden = onHole;
  if (mine) show(mine); else if (was || !here) show(scene.walkTo(hole, Number(el<HTMLInputElement>("part").value)));
}

async function open(n: number) {
  const mine = ++turn;
  hole = n;
  el("hole").textContent = `Hole ${n}`; el("tap").textContent = ""; el<HTMLInputElement>("part").value = "0"; el("walk").hidden = false;
  tell("loading", n);
  scene?.dispose(); scene = null;
  try {
    const reply = await fetch(`${course}/${n}.json`);
    if (!reply.ok) throw new Error(String(reply.status));
    const file = (await reply.json()) as HoleFile;
    if (mine !== turn) return;
    scene = startScenery(el("scene"), file.scenery, file.shapes, {
      photo: `${course}/${n}.jpg`, holeMeters: file.meters,
      ready: () => { if (mine === turn) { tell("ready", n); ahead(n === HOLES ? 1 : n + 1); } },
      failed: () => { if (mine === turn) tell("failed", n); },
    });
    scene.renderer.domElement.addEventListener("webglcontextlost", () => { if (mine === turn) tell("failed", n); });
    scene.selectHole(n);
    show(scene.walkTo(n, Number(ask.get("at")) || 0)); // ?at=0.5 = halfway down, for checking
    scene.onTap((tap) => { el("tap").textContent = tap ? `${tap.toTarget} To Spot, ${tap.targetToGreen} To Green` : ""; });
    if (here) place();
  } catch { if (mine === turn) tell("failed", n); }
}

/** Fetch the next hole's two files now, so it opens quickly. */
function ahead(n: number) { for (const kind of ["json", "jpg"]) void fetch(`${course}/${n}.${kind}`).catch(() => {}); }

el("prev").onclick = () => void open(hole === 1 ? HOLES : hole - 1);
el("next").onclick = () => void open(hole === HOLES ? 1 : hole + 1);
el("part").oninput = () => { el("tap").textContent = ""; if (scene) show(scene.walkTo(hole, Number(el<HTMLInputElement>("part").value))); };
window.scoutAt = (lng, lat) => { if (Number.isFinite(lng) && Number.isFinite(lat)) { here = [lng, lat]; place(); } };
window.scoutRetry = () => void open(hole);
void open(hole);
