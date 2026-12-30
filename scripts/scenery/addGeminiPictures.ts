/**
 * Puts finished Gemini pictures on the 3D course (owner 2026-12-19). Names don't matter: each picture is compared with
 * the original square photos to find where it belongs, then checked in 49 spots for anything that moved.
 *   npx tsx scripts/scenery/addGeminiPictures.ts --course=arnold-palmer picture1.png picture2.jpg ...
 * A replaced picture is kept in out/gemini-finished/.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { courseFromArgs } from "./courses";
import { plainGrass } from "./plainGrass";

const ORIGINALS = "out/gemini-squares", MAP = "public/dev/gemini", OLD = "out/gemini-finished";
const METERS = 400;

/** Edge strength, so new colors don't matter, only where things are. */
async function edges(file: string, size: number): Promise<Float32Array> {
  const g = await sharp(file).resize(size, size, { fit: "fill" }).greyscale().blur(1).raw().toBuffer();
  const e = new Float32Array(size * size);
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) { const i = y * size + x; e[i] = Math.hypot(g[i + 1] - g[i - 1], g[i + size] - g[i - size]); }
  return e;
}

/** How alike two patches are (1 = same), with the second one shifted by dx, dy. */
function alike(a: Float32Array, b: Float32Array, size: number, x0: number, y0: number, patch: number, dx = 0, dy = 0): number {
  let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
  for (let y = y0; y < y0 + patch; y += 2) for (let x = x0; x < x0 + patch; x += 2) {
    const u = a[y * size + x], v = b[(y + dy) * size + x + dx];
    n++; sa += u; sb += v; aa += u * u; bb += v * v; ab += u * v;
  }
  return (n * ab - sa * sb) / Math.sqrt(Math.max(1e-9, (n * aa - sa * sa) * (n * bb - sb * sb)));
}

async function main() {
  const { course, rest: files } = courseFromArgs(process.argv.slice(2));
  const squareName = new RegExp(`^${course.name}-square-(\\d+)\\.(png|jpg)$`), numberOf = (f: string) => Number(f.match(squareName)![1]);
  const originals = existsSync(ORIGINALS) ? readdirSync(ORIGINALS).filter((f) => squareName.test(f) && f.endsWith(".png")) : [];
  if (!files.length || !originals.length) throw new Error("Give at least one picture, and run exportSquares.ts first.");
  mkdirSync(MAP, { recursive: true }); mkdirSync(OLD, { recursive: true });
  const small = await Promise.all(originals.map((f) => edges(`${ORIGINALS}/${f}`, 512)));
  for (const file of files) {
    const mine = await edges(file, 512);
    const ranked = originals.map((name, i) => ({ name, score: alike(small[i], mine, 512, 4, 4, 504) })).sort((p, q) => q.score - p.score);
    const [best, next] = ranked;
    if (best.score < 0.4 || best.score - (next?.score ?? 0) < 0.15) { console.log(`${file}: can't tell which square this is (best guess ${best.name}, ${best.score.toFixed(2)}). Not added.`); continue; }
    const a = await edges(`${ORIGINALS}/${best.name}`, 1024), b = await edges(file, 1024);
    let checked = 0, moved = 0, worst = 0;
    for (let py = 0; py < 7; py++) for (let px = 0; px < 7; px++) {
      let top = { score: -2, shift: 0 };
      for (let dy = -20; dy <= 20; dy++) for (let dx = -20; dx <= 20; dx++) {
        const score = alike(a, b, 1024, 32 + px * 138, 32 + py * 138, 128, dx, dy);
        if (score > top.score) top = { score, shift: (Math.hypot(dx, dy) * METERS) / 1024 };
      }
      if (top.score < 0.5) continue; // plain or striped grass: nothing to compare
      checked++; worst = Math.max(worst, top.shift); if (top.shift > 1) moved++;
    }
    if (checked < 15 || moved > 4) { console.log(`${file}: ${best.name}, but things moved (${moved} of ${checked} spots, up to ${worst.toFixed(1)} m). Not added.`); continue; }
    const target = best.name.replace(".png", ".jpg");
    if (existsSync(`${MAP}/${target}`)) copyFileSync(`${MAP}/${target}`, `${OLD}/${Date.now()}-${target}`);
    const finished = course.plainGrass ? await plainGrass(`${ORIGINALS}/${best.name}`, file) : file;
    await sharp(finished).resize(2048, 2048, { fit: "fill" }).jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toFile(`${MAP}/${target}`);
    console.log(`${file}: added as ${target} (${checked} spots checked, ${moved} moved, worst ${worst.toFixed(1)} m)`);
  }
  const done = readdirSync(MAP).filter((f) => squareName.test(f)).map(numberOf);
  const left = originals.map(numberOf).filter((n) => !done.includes(n)).sort((p, q) => p - q);
  console.log(left.length ? `Still to do: ${left.join(", ")}` : "Every square is done.");
}
void main().catch((error) => { console.error(error); process.exit(1); });
