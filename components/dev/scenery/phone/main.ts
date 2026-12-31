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
let onHole = false;               // that location is on the open hole
let turn = 0;                     // goes up with every hole change, so a slow old hole never shows over a new one

function show(info: HoleInfo | null) {
  if (!info) return;
  el("front").textContent = String(info.front); el("middle").textContent = String(info.middle); el("back").textContent = String(info.back);
}

/** At the course: yardages from you. Anywhere else: from the tee (the view roams freely, owner 2026-12-30). */
function place() {
  if (!scene || !here) return;
  const mine = scene.standHere(hole, here), was = onHole;
  onHole = !!mine;
  if (mine) show(mine); else if (was) show(scene.walkTo(hole, 0));
}

/** The row of hole numbers: the open one is gold and slides to the middle. */
const holeButtons = Array.from({ length: HOLES }, (_, i) => {
  const button = Object.assign(document.createElement("button"), { textContent: String(i + 1), onclick: () => { if (hole !== i + 1) void open(i + 1); } });
  button.setAttribute("aria-label", `Hole ${i + 1}`);
  return button;
});
el("holes").append(...holeButtons);
let picked = false;
function pick(n: number) {
  holeButtons.forEach((b, i) => b.setAttribute("aria-current", String(i + 1 === n)));
  const row = el("holes"), b = holeButtons[n - 1];
  row.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - row.clientWidth / 2, behavior: picked ? "smooth" : "auto" });
  picked = true;
}

async function open(n: number) {
  const mine = ++turn;
  hole = n;
  pick(n); el("tap").hidden = true; onHole = false;
  tell("loading", n);
  scene?.dispose(); scene = null;
  try {
    const reply = await fetch(`${course}/${n}.json`);
    if (!reply.ok) throw new Error(String(reply.status));
    const file = (await reply.json()) as HoleFile;
    if (mine !== turn) return;
    scene = startScenery(el("scene"), file.scenery, file.shapes, {
      photo: `${course}/${n}.jpg`, holeMeters: file.meters, roam: true,
      tapAt: (spot) => { if (mine !== turn) return; el("tap").hidden = !spot; if (spot) el("tap").style.transform = `translate(${spot.x}px, ${spot.y}px)`; },
      ready: () => { if (mine === turn) { tell("ready", n); ahead(n === HOLES ? 1 : n + 1); } },
      failed: () => { if (mine === turn) tell("failed", n); },
    });
    scene.renderer.domElement.addEventListener("webglcontextlost", () => { if (mine === turn) tell("failed", n); });
    scene.selectHole(n);
    show(scene.walkTo(n, Number(ask.get("at")) || 0)); // ?at=0.5 = halfway down, for checking
    scene.onTap((tap) => { if (tap) { el("spot").textContent = `${tap.toTarget} To Spot`; el("togreen").textContent = `${tap.targetToGreen} To Green`; } });
    if (here) place();
  } catch { if (mine === turn) tell("failed", n); }
}

/** Fetch the next hole's two files now, so it opens quickly. */
function ahead(n: number) { for (const kind of ["json", "jpg"]) void fetch(`${course}/${n}.${kind}`).catch(() => {}); }

el("reset").onclick = () => scene?.resetView(hole);
window.scoutAt = (lng, lat) => { if (Number.isFinite(lng) && Number.isFinite(lat)) { here = [lng, lat]; place(); } };
window.scoutRetry = () => void open(hole);
void open(hole);
