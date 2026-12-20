/**
 * Phone speed test for one hole (owner 2026-12-19). Built and served by scripts/scenery/phoneHole.ts; later the app can
 * show this same page. "Walk Hole" moves the dot from tee to green so yardages and smoothness can be checked anywhere.
 */
import { startScenery, type HoleInfo, type SceneryData, type TracedShapes } from "../scene";

const el = (id: string) => document.getElementById(id)!;
const WALK_MS = 20_000;

/** Sends what happened to the Mac that serves this page, so the numbers can be read there. */
const report = (what: string, numbers: object) => void fetch("report", { method: "POST", body: JSON.stringify({ what, ...numbers, screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, phone: navigator.userAgent }) }).catch(() => {});
addEventListener("error", (e) => { el("speed").textContent = "Error"; report("error", { message: e.message }); });
addEventListener("unhandledrejection", (e) => report("error", { message: String(e.reason) }));

async function main() {
  const began = performance.now();
  const { hole, scenery, shapes } = (await (await fetch("hole.json")).json()) as { hole: number; scenery: SceneryData; shapes: TracedShapes };
  const show = (info: HoleInfo | null) => {
    if (!info) return;
    el("hole").textContent = `Hole ${info.hole}`;
    el("front").textContent = String(info.front); el("middle").textContent = String(info.middle); el("back").textContent = String(info.back);
    const cells = info.hazards.length ? ["", "Reach", "Carry", ...info.hazards.flatMap((h) => [h.kind, String(h.reach), String(h.carry)])] : [];
    el("hazards").replaceChildren(...cells.map((text) => Object.assign(document.createElement("span"), { textContent: text })));
  };

  let loaded = 0, walkFrom = 0, last = 0;
  let recent: number[] = [], walked: number[] = [];
  const scene = startScenery(el("scene"), scenery, shapes, { photo: "ground.jpg", ready: () => { loaded = performance.now() - began; report("loaded", { seconds: +(loaded / 1000).toFixed(1) }); } });
  scene.renderer.domElement.addEventListener("webglcontextlost", () => { el("speed").textContent = "Out Of Memory"; report("lost", {}); });
  scene.selectHole(hole);
  // ?at=0.5 starts halfway down the hole, ?walk=1 walks right away (for checking from the Mac).
  const ask = new URLSearchParams(location.search);
  show(scene.walkTo(hole, Number(ask.get("at")) || 0));
  scene.onTap((tap) => { el("tap").textContent = tap ? `${tap.toTarget} to spot, ${tap.targetToGreen} to green` : ""; });
  el("walk").onclick = () => { el("tap").textContent = ""; walkFrom = performance.now(); walked = []; };

  if (ask.get("walk")) el("walk").click();

  const step = (now: number) => {
    if (last) { recent.push(now - last); if (walkFrom) walked.push(now - last); }
    last = now;
    if (walkFrom) {
      const part = Math.min(1, (now - walkFrom) / WALK_MS);
      show(scene.walkTo(hole, part * 0.96));
      if (part === 1) {
        const sorted = [...walked].sort((a, b) => a - b), total = walked.reduce((s, v) => s + v, 0);
        report("walked", { fps: Math.round((walked.length * 1000) / total), slowestFrames: Math.round(1000 / sorted[Math.floor(sorted.length * 0.99)]), ...scene.load() });
        walkFrom = 0;
      }
    }
    const spent = recent.reduce((s, v) => s + v, 0);
    if (spent > 1000) {
      el("speed").textContent = `Speed ${Math.round((recent.length * 1000) / spent)}${loaded ? `\nLoaded ${(loaded / 1000).toFixed(1)}s` : ""}`;
      recent = [];
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
void main();
