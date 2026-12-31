/**
 * The 3D holes the app shows (Scout In 3D, owner 2026-12-19): every hole is its own small file, tee to green only, with
 * the Gemini pictures joined into one ground picture. Our website serves them, so fixing one needs no app update.
 *   npx tsx scripts/scenery/courseHoles.ts          all 18 holes + the viewer page
 *   npx tsx scripts/scenery/courseHoles.ts 12 18    just those holes
 *   npx tsx scripts/scenery/courseHoles.ts viewer   just the viewer page
 * Add --course=arnold-palmer for another course (courses.ts); Pete Dye when left out.
 * Needs public/dev/gemini/ and the course's files in lib/dev/. Writes public/course-3d/.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { along } from "../../components/dev/scenery/nearHoles";
import { courseSquares, SQUARE_SIDE } from "../../components/dev/scenery/squares";
import type { SceneryData, TracedShapes } from "../../components/dev/scenery/scene";
import { COURSES, courseFromArgs } from "./courses";

const { course, rest: asked } = courseFromArgs(process.argv.slice(2));
const SITE = "public/course-3d", COURSE = course.name, OUT = `${SITE}/${COURSE}`, MAX = 4096; // 4096 = largest picture every phone's graphics chip takes
const PHOTO = "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage";
const SIDE = 90, BEHIND = 60, BEYOND = 130, EDGE = 30; // meters kept around the hole, and how softly the picture ends
const FADE = 12; // soft edge between two Gemini pictures
const LAND = { r: 0x6f, g: 0x7a, b: 0x4c }; // same as the plain land around a hole (scene.ts)

const full = JSON.parse(readFileSync(course.scenery, "utf8")) as SceneryData;
const shapes = JSON.parse(readFileSync(course.shapes, "utf8")) as TracedShapes;
const [x0, y0, x1, y1] = full.mercatorBox, W = full.widthMeters, D = full.depthMeters;
const k = W / (x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
const cm = (v: number) => Math.round(v * 100) / 100;
const local = ([lng, lat]: number[]) => [(((lng * Math.PI) / 180) * 6378137 - mx) * k, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 6378137 - my) * k];

async function usgs(box: number[], w: number, h: number): Promise<Buffer> {
  const url = `${PHOTO}?bbox=${box.join(",")}&bboxSR=3857&imageSR=3857&size=${w},${h}&format=jpg&f=image`;
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(90_000) }).catch(() => null);
    const photo = res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
    if (photo?.[0] === 0xff && photo[1] === 0xd8) return photo; // a real JPEG (its errors also claim to be pictures)
    await new Promise((done) => setTimeout(done, attempt * 4000));
  }
  throw new Error("The USGS photo service isn't answering. Try again in a few minutes.");
}

async function build(hole: number) {
  const line = shapes.features.find((f) => f.properties.kind === "hole_line" && f.properties.holes?.includes(hole));
  if (!line) throw new Error(`No hole line for hole ${hole}.`);
  const pts = (line.geometry.coordinates as number[][]).map(local), tee = pts[0], green = pts[pts.length - 1];
  const len = Math.hypot(green[0] - tee[0], green[1] - tee[1]), ux = (green[0] - tee[0]) / len, uy = (green[1] - tee[1]) / len;
  // The hole line, carried on a little behind the tee and past the green; everything kept is within SIDE of it.
  const spine = along([[tee[0] - ux * BEHIND, tee[1] - uy * BEHIND], ...pts, [green[0] + ux * (BEYOND - SIDE), green[1] + uy * (BEYOND - SIDE)]], 8);
  const away = (x: number, y: number) => { let best = Infinity; for (const p of spine) best = Math.min(best, (p[0] - x) ** 2 + (p[1] - y) ** 2); return Math.sqrt(best); };
  const room = SIDE + EDGE, corners = spine.flatMap(([x, y]) => [[x - room, y - room], [x + room, y + room]]);
  const { columns, rows, heights } = full.terrain, cellX = W / (columns - 1), cellY = D / (rows - 1);
  const clamp = (v: number, top: number) => Math.min(top, Math.max(0, v));
  const c0 = clamp(Math.floor((Math.min(...corners.map((p) => p[0])) + W / 2) / cellX), columns - 1), c1 = clamp(Math.ceil((Math.max(...corners.map((p) => p[0])) + W / 2) / cellX), columns - 1);
  const r0 = clamp(Math.floor((Math.min(...corners.map((p) => p[1])) + D / 2) / cellY), rows - 1), r1 = clamp(Math.ceil((Math.max(...corners.map((p) => p[1])) + D / 2) / cellY), rows - 1);
  const west = c0 * cellX - W / 2, east = c1 * cellX - W / 2, south = r0 * cellY - D / 2, north = r1 * cellY - D / 2;
  const w = east - west, d = north - south, cx = (west + east) / 2, cy = (south + north) / 2;
  const inside = (x: number, y: number) => x > west && x < east && y > south && y < north;
  const box = [west / k + mx, south / k + my, east / k + mx, north / k + my];

  const scenery: SceneryData = {
    mercatorBox: box, widthMeters: w, depthMeters: d,
    terrain: { columns: c1 - c0 + 1, rows: r1 - r0 + 1, heights: Array.from({ length: r1 - r0 + 1 }, (_, r) => heights.slice((r0 + r) * columns + c0, (r0 + r) * columns + c1 + 1)).flat() },
    buildings: full.buildings.filter((b) => b.outline.every(([x, y]) => inside(x, y) && away(x, y) < room)).map((b) => ({ ...b, outline: b.outline.map(([x, y]) => [cm(x - cx), cm(y - cy)]) })),
    trees: full.trees.filter((t) => inside(t.x, t.y) && away(t.x, t.y) < room).map((t) => ({ ...t, x: cm(t.x - cx), y: cm(t.y - cy) })),
  };
  // Every hole line stays (they decide whose bunker is whose); other shapes only when they touch this hole's land.
  const kept = shapes.features.filter((f) => f.properties.kind === "hole_line"
    || (["bunker", "water", "penalty_area", "green"].includes(f.properties.kind) && f.geometry.type === "Polygon" && (f.geometry.coordinates as number[][][])[0].map(local).some(([x, y]) => inside(x, y) && away(x, y) < room)));

  // Ground picture: USGS photo first, then every Gemini square that touches this hole, with soft edges.
  const scale = Math.min(MAX / Math.max(w, d), 2048 / SQUARE_SIDE), pw = Math.round(w * scale), ph = Math.round(d * scale);
  const size = Math.round(SQUARE_SIDE * scale), fade = Math.round(FADE * scale);
  const soft = await sharp({ create: { width: size - fade * 2, height: size - fade * 2, channels: 3, background: "#fff" } })
    .extend({ top: fade, bottom: fade, left: fade, right: fade, background: "#000" }).png().toBuffer().then((b) => sharp(b).blur(fade / 2.5).toColourspace("b-w").raw().toBuffer());
  const ask = Math.min(1, 3900 / Math.max(pw, ph)); // the service gives at most 4000 pixels a side
  let picture = await sharp(await usgs(box, Math.round(pw * ask), Math.round(ph * ask))).resize(pw, ph, { fit: "fill" }).modulate({ saturation: 1.12 }).png().toBuffer();
  const used: number[] = [];
  for (const s of courseSquares(W, D)) {
    const file = `public/dev/gemini/${COURSE}-square-${s.n}.jpg`;
    const left = Math.round((s.cx - SQUARE_SIDE / 2 - west) * scale), top = Math.round((north - s.cy - SQUARE_SIDE / 2) * scale);
    const a = Math.max(0, left), b = Math.max(0, top), right = Math.min(pw, left + size), bottom = Math.min(ph, top + size);
    if (right - a < 1 || bottom - b < 1 || !existsSync(file)) continue;
    const tile = await sharp(await sharp(file).resize(size, size).removeAlpha().raw().toBuffer(), { raw: { width: size, height: size, channels: 3 } })
      .joinChannel(soft, { raw: { width: size, height: size, channels: 1 } }).png().toBuffer();
    const part = await sharp(tile).extract({ left: a - left, top: b - top, width: right - a, height: bottom - b }).png().toBuffer();
    picture = await sharp(picture).composite([{ input: part, left: a, top: b }]).png().toBuffer();
    used.push(s.n);
  }
  // Past the boundary the picture melts into plain land (worked out on a coarse grid, then smoothed).
  const mw = Math.ceil(w / 2), mh = Math.ceil(d / 2), keep = Buffer.alloc(mw * mh);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const v = Math.min(1, Math.max(0, (room - 4 - away(west + x * 2 + 1, north - y * 2 - 1)) / EDGE));
    keep[y * mw + x] = Math.round(255 * v * v * (3 - 2 * v));
  }
  const mask = await sharp(keep, { raw: { width: mw, height: mh, channels: 1 } }).resize(pw, ph, { fit: "fill" }).toColourspace("b-w").raw().toBuffer();
  const held = await sharp(await sharp(picture).removeAlpha().raw().toBuffer(), { raw: { width: pw, height: ph, channels: 3 } }).joinChannel(mask, { raw: { width: pw, height: ph, channels: 1 } }).png().toBuffer();
  await sharp(held).flatten({ background: LAND }).jpeg({ quality: 80 }).toFile(`${OUT}/${hole}.jpg`);
  writeFileSync(`${OUT}/${hole}.json`, JSON.stringify({ hole, meters: Math.round(len), scenery, shapes: { features: kept } }));
  const kb = (f: string) => `${Math.round(statSync(`${OUT}/${f}`).size / 1000)} KB`;
  console.log(`Hole ${hole}: ${Math.round(w)} x ${Math.round(d)} m, ${scenery.trees.length} trees, ${scenery.buildings.length} buildings, squares ${used.join(" ")}, picture ${pw} x ${ph} ${kb(`${hole}.jpg`)}, data ${kb(`${hole}.json`)}`);
}

function viewer() {
  copyFileSync("components/dev/scenery/phone/page.html", `${SITE}/viewer.html`);
  execFileSync("node_modules/.bin/esbuild", ["components/dev/scenery/phone/main.ts", "--bundle", "--minify", "--target=safari16", "--log-level=warning", `--outfile=${SITE}/viewer.js`], { stdio: "inherit" });
  // GPS scoring from straight above (owner 2026-12-19): /course-3d/score.html, shown full screen by the app's GPS hole screen.
  copyFileSync("components/dev/scenery/phone/score.html", `${SITE}/score.html`);
  execFileSync("node_modules/.bin/esbuild", ["components/dev/scenery/phone/score.ts", "--bundle", "--minify", "--target=safari16", "--log-level=warning", `--outfile=${SITE}/score.js`], { stdio: "inherit" });
  // Which courses have 3D holes: the app reads this list, so a new course needs no app update. Only courses with all 18.
  const finished = COURSES.filter((c) => Array.from({ length: 18 }, (_, i) => i + 1).every((n) => existsSync(`${SITE}/${c.name}/${n}.json`)));
  writeFileSync(`${SITE}/courses.json`, `${JSON.stringify(Object.fromEntries(finished.map((c) => [c.id, c.name])), null, 2)}\n`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  if (asked[0] === "viewer") return viewer();
  for (const hole of asked.length ? asked.map(Number) : Array.from({ length: 18 }, (_, i) => i + 1)) await build(hole);
  viewer(); // last, so a course joins the list only once its holes exist
}
void main().catch((error) => { console.error(error); process.exit(1); });
