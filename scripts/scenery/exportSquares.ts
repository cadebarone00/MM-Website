/**
 * Saves the USGS photo of each course square that has golf in it, ready to give to Gemini (owner 2026-12-19).
 *   npx tsx scripts/scenery/exportSquares.ts --course=arnold-palmer [outFolder]
 * Finished pictures: scripts/scenery/addGeminiPictures.ts puts them on the map.
 */
import { mkdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { courseSquares, SQUARE_SIDE } from "../../components/dev/scenery/squares";
import { courseFromArgs } from "./courses";

const { course, rest } = courseFromArgs(process.argv.slice(2)), out = rest[0] ?? "out/gemini-squares";
const PHOTO = "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage";
const SIZE = 2048;

type Feature = { properties: { kind: string }; geometry: { type: string; coordinates: number[][][] } };
const scenery = JSON.parse(readFileSync(course.scenery, "utf8"));
const shapes: Feature[] = JSON.parse(readFileSync(course.shapes, "utf8")).features;
const [x0, y0, x1, y1] = scenery.mercatorBox as number[];
const k = scenery.widthMeters / (x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
const golf = shapes.filter((f) => ["fairway", "green", "tee", "bunker"].includes(f.properties.kind) && f.geometry.type === "Polygon")
  .flatMap((f) => f.geometry.coordinates[0]).map(([lng, lat]) => [
    (((lng * Math.PI) / 180) * 6378137 - mx) * k, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 6378137 - my) * k]);

/** The photo service often answers "busy" (502) for a moment, so try a few times. */
async function fetchPhoto(url: string, n: number): Promise<Buffer> {
  let problem = "";
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (res.ok && res.headers.get("content-type")?.startsWith("image/")) return Buffer.from(await res.arrayBuffer());
      problem = `answered ${res.status}`;
    } catch (error) { problem = String(error); }
    await new Promise((done) => setTimeout(done, attempt * 4000));
  }
  throw new Error(`square ${n}: photo service ${problem}`);
}

async function main() {
  mkdirSync(out, { recursive: true });
  for (const s of courseSquares(scenery.widthMeters, scenery.depthMeters)) {
    const half = SQUARE_SIDE / 2;
    const points = golf.filter(([x, y]) => Math.abs(x - s.cx) < half && Math.abs(y - s.cy) < half).length;
    if (!points) { console.log(`square ${s.n}: no golf, skipped`); continue; }
    const box = [(s.cx - half) / k + mx, (s.cy - half) / k + my, (s.cx + half) / k + mx, (s.cy + half) / k + my];
    const url = `${PHOTO}?bbox=${box.join(",")}&bboxSR=3857&imageSR=3857&size=${SIZE},${SIZE}&format=png&interpolation=RSP_CubicConvolution&f=image`;
    const photo = await fetchPhoto(url, s.n);
    const file = `${out}/${course.name}-square-${s.n}.png`;
    // Same light touch-up as the 3D page, so squares match the ground around them.
    await sharp(photo).removeAlpha().modulate({ saturation: 1.12 }).png().toFile(file);
    console.log(`square ${s.n}: ${points} golf points, saved ${file}`);
  }
}
void main().catch((error) => { console.error(error); process.exit(1); });
