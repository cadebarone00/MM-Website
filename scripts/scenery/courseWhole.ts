/**
 * The whole course as desktop-friendly static files (official 3D, 2026-12-20): one course file, one saved base photo
 * (so the browser never asks the US government's USGS server on every load) and a small 512 px copy of every
 * Gemini picture (so the scene can show them fast, then swap in the full size picture nearest-first).
 *   npx tsx scripts/scenery/courseWhole.ts
 * Add --course=arnold-palmer for another course (courses.ts); Pete Dye when left out.
 * Needs public/dev/gemini/ and the course's files in lib/dev/. Writes public/course-3d/<course>/course.json, base.jpg and
 * small/. It never touches the one-hole files (courseHoles.ts) or the Gemini pictures themselves.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import sharp, { type OverlayOptions } from "sharp";
import type { SceneryData, TracedShapes } from "../../components/dev/scenery/scene";
import type { PictureFiles, WholeCourseFile } from "../../components/dev/scenery/wholeCourse";
import { courseFromArgs } from "./courses";

const { course } = courseFromArgs(process.argv.slice(2));
const COURSE = course.name, GEMINI = "/dev/gemini", GEMINI_PREFIX = `${COURSE}-`, SITE = `/course-3d/${COURSE}`, OUT = `public${SITE}`;
const PHOTO = "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage";
const PHOTO_WIDE = 4096, SERVICE_MAX = 4000, SMALL_WIDE = 512; // the service gives at most about 4000 pixels a side

const scenery = JSON.parse(readFileSync(course.scenery, "utf8")) as SceneryData;
const shapes = JSON.parse(readFileSync(course.shapes, "utf8")) as TracedShapes;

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

// The base photo: fetched in pieces (same boxes the scene works out), joined, then the scene's touch-up.
async function basePhoto() {
  const [x0, y0, x1, y1] = scenery.mercatorBox;
  const fullW = PHOTO_WIDE, fullH = Math.round((PHOTO_WIDE * scenery.depthMeters) / scenery.widthMeters);
  const cols = Math.ceil(fullW / SERVICE_MAX), rowsN = Math.ceil(fullH / SERVICE_MAX);
  const pieces: OverlayOptions[] = [];
  for (let cy = 0; cy < rowsN; cy++) for (let cx = 0; cx < cols; cx++) {
    const px0 = Math.round((cx * fullW) / cols), px1 = Math.round(((cx + 1) * fullW) / cols);
    const py0 = Math.round((cy * fullH) / rowsN), py1 = Math.round(((cy + 1) * fullH) / rowsN);
    const bx0 = x0 + ((x1 - x0) * px0) / fullW, bx1 = x0 + ((x1 - x0) * px1) / fullW;
    const by1 = y1 - ((y1 - y0) * py0) / fullH, by0 = y1 - ((y1 - y0) * py1) / fullH; // image rows run north to south
    const piece = await sharp(await usgs([bx0, by0, bx1, by1], px1 - px0, py1 - py0)).resize(px1 - px0, py1 - py0, { fit: "fill" }).png().toBuffer();
    pieces.push({ input: piece, left: px0, top: py0 });
  }
  const joined = await sharp({ create: { width: fullW, height: fullH, channels: 3, background: "#6f7a55" } }).composite(pieces).png().toBuffer();
  // The same light touch-up the scene gives the photo in the browser: blur 0.7 px, saturation 1.12, contrast 1.06.
  await sharp(joined).blur(0.7).modulate({ saturation: 1.12 }).linear(1.06, -(128 * 0.06)).jpeg({ quality: 82 }).toFile(`${OUT}/base.jpg`);
  return { fullW, fullH };
}

async function smallPictures() {
  mkdirSync(`${OUT}/small`, { recursive: true });
  const pictures: Record<string, PictureFiles> = {};
  const found = readdirSync("public/dev/gemini").map((f) => f.match(new RegExp(`^${GEMINI_PREFIX}(hole|square)-(\\d+)\\.jpg$`))).filter((m) => m !== null);
  for (const m of found) {
    const key = `${m[1]}-${m[2]}`;
    await sharp(`public${GEMINI}/${m[0]}`).resize({ width: SMALL_WIDE }).jpeg({ quality: 78 }).toFile(`${OUT}/small/${key}.jpg`);
    pictures[key] = { small: `${SITE}/small/${key}.jpg`, full: `${GEMINI}/${m[0]}` };
  }
  return Object.fromEntries(Object.entries(pictures).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const pictures = await smallPictures();
  const { fullW, fullH } = await basePhoto();
  const file: WholeCourseFile = { scenery, shapes, photo: `${SITE}/base.jpg`, pictures };
  writeFileSync(`${OUT}/course.json`, JSON.stringify(file));
  const kb = (f: string) => `${Math.round(statSync(`${OUT}/${f}`).size / 1000)} KB`;
  console.log(`Base photo ${fullW} x ${fullH}, ${kb("base.jpg")}; ${Object.keys(pictures).length} small pictures; course.json ${kb("course.json")}`);
}

void main().catch((error) => { console.error(error); process.exit(1); });
