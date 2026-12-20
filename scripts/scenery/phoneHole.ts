/**
 * One hole, cut down for a phone (owner 2026-12-19): only the ground, trees and buildings around it, and the Gemini
 * pictures joined into a single ground picture. Writes out/phone-hole/ and serves just that folder on this Wi-Fi.
 *   npx tsx scripts/scenery/phoneHole.ts 18
 * Needs public/dev/gemini/ and lib/dev/sceneryDye*.json.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import sharp from "sharp";
import { courseSquares, SQUARE_SIDE } from "../../components/dev/scenery/squares";
import type { SceneryData, TracedShapes } from "../../components/dev/scenery/scene";

const OUT = "out/phone-hole", PORT = 3002, MAX = 4096; // 4096 = largest picture every phone's graphics chip takes
const PHOTO = "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage";
const SIDE = 190, BEHIND = 110, BEYOND = 300, FADE = 12; // meters kept around the hole; soft edge between pictures

const hole = Number(process.argv[2] ?? 18);
const full = JSON.parse(readFileSync("lib/dev/sceneryDye.json", "utf8")) as SceneryData;
const shapes = JSON.parse(readFileSync("lib/dev/sceneryDyeShapes.json", "utf8")) as TracedShapes;
const [x0, y0, x1, y1] = full.mercatorBox, W = full.widthMeters, D = full.depthMeters;
const k = W / (x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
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

async function build() {
  const line = shapes.features.find((f) => f.properties.kind === "hole_line" && f.properties.holes?.includes(hole));
  if (!line) throw new Error(`No hole line for hole ${hole}.`);
  const pts = (line.geometry.coordinates as number[][]).map(local), tee = pts[0], green = pts[pts.length - 1];
  const len = Math.hypot(green[0] - tee[0], green[1] - tee[1]), ux = (green[0] - tee[0]) / len, uy = (green[1] - tee[1]) / len;
  // Room behind the tee, room past the green, and both sides.
  const corners = [...pts.flatMap(([x, y]) => [[x - SIDE, y - SIDE], [x + SIDE, y + SIDE]]).map(([x, y]) => [x, y]),
    [tee[0] - ux * BEHIND, tee[1] - uy * BEHIND], [green[0] + ux * BEYOND, green[1] + uy * BEYOND]];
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
    buildings: full.buildings.filter((b) => b.outline.every(([x, y]) => inside(x, y))).map((b) => ({ ...b, outline: b.outline.map(([x, y]) => [x - cx, y - cy]) })),
    trees: full.trees.filter((t) => inside(t.x, t.y)).map((t) => ({ ...t, x: t.x - cx, y: t.y - cy })),
  };
  const kept = shapes.features.filter((f) => f.properties.kind === "hole_line" || (f.geometry.type === "Polygon" && (f.geometry.coordinates as number[][][])[0].map(local).every(([x, y]) => inside(x, y))));

  // Ground picture: USGS photo first, then every Gemini square that touches this hole, with soft edges.
  const scale = Math.min(MAX / Math.max(w, d), 2048 / SQUARE_SIDE), pw = Math.round(w * scale), ph = Math.round(d * scale);
  const size = Math.round(SQUARE_SIDE * scale), fade = Math.round(FADE * scale);
  const soft = await sharp({ create: { width: size - fade * 2, height: size - fade * 2, channels: 3, background: "#fff" } })
    .extend({ top: fade, bottom: fade, left: fade, right: fade, background: "#000" }).png().toBuffer().then((b) => sharp(b).blur(fade / 2.5).toColourspace("b-w").raw().toBuffer());
  const ask = Math.min(1, 3900 / Math.max(pw, ph)); // the service gives at most 4000 pixels a side
  let picture = await sharp(await usgs(box, Math.round(pw * ask), Math.round(ph * ask))).resize(pw, ph, { fit: "fill" }).modulate({ saturation: 1.12 }).png().toBuffer();
  const used: number[] = [];
  for (const s of courseSquares(W, D)) {
    const file = `public/dev/gemini/pete-dye-square-${s.n}.jpg`;
    const left = Math.round((s.cx - SQUARE_SIDE / 2 - west) * scale), top = Math.round((north - s.cy - SQUARE_SIDE / 2) * scale);
    const a = Math.max(0, left), b = Math.max(0, top), right = Math.min(pw, left + size), bottom = Math.min(ph, top + size);
    if (right - a < 1 || bottom - b < 1 || !existsSync(file)) continue;
    const tile = await sharp(await sharp(file).resize(size, size).removeAlpha().raw().toBuffer(), { raw: { width: size, height: size, channels: 3 } })
      .joinChannel(soft, { raw: { width: size, height: size, channels: 1 } }).png().toBuffer();
    const part = await sharp(tile).extract({ left: a - left, top: b - top, width: right - a, height: bottom - b }).png().toBuffer();
    picture = await sharp(picture).composite([{ input: part, left: a, top: b }]).png().toBuffer();
    used.push(s.n);
  }
  mkdirSync(OUT, { recursive: true });
  await sharp(picture).removeAlpha().jpeg({ quality: 82 }).toFile(`${OUT}/ground.jpg`);
  writeFileSync(`${OUT}/hole.json`, JSON.stringify({ hole, scenery, shapes: { features: kept } }));
  copyFileSync("components/dev/scenery/phone/page.html", `${OUT}/index.html`);
  execFileSync("node_modules/.bin/esbuild", ["components/dev/scenery/phone/main.ts", "--bundle", "--minify", "--target=safari16", `--outfile=${OUT}/phone.js`], { stdio: "inherit" });
  const mb = ["ground.jpg", "hole.json", "phone.js"].map((f) => `${f} ${(statSync(`${OUT}/${f}`).size / 1e6).toFixed(1)} MB`).join(", ");
  console.log(`Hole ${hole}: ${Math.round(w)} x ${Math.round(d)} m, ${scenery.trees.length} trees, ${scenery.buildings.length} buildings, squares ${used.join(", ")}, picture ${pw} x ${ph}\n${mb}`);
}

/** Only these four files are shared, nothing else on the Mac. */
function serve() {
  const files: Record<string, string> = { "/": "text/html", "/phone.js": "text/javascript", "/hole.json": "application/json", "/ground.jpg": "image/jpeg" };
  createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0];
    if (req.method === "POST" && path === "/report") {
      let body = "";
      req.on("data", (part) => { if (body.length < 4000) body += part; });
      req.on("end", () => { const note = `${new Date().toISOString()} ${body.replace(/[\r\n]/g, " ")}`; console.log(note); appendFileSync(`${OUT}/results.txt`, `${note}\n`); res.writeHead(204).end(); });
      return;
    }
    if (req.method !== "GET" || !files[path]) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": files[path], "Cache-Control": "no-store" }).end(readFileSync(`${OUT}${path === "/" ? "/index.html" : path}`));
  }).listen(PORT, () => {
    const wifi = Object.values(networkInterfaces()).flat().filter((n) => n?.family === "IPv4" && !n.internal).map((n) => `http://${n!.address}:${PORT}`);
    console.log(`On the phone (same Wi-Fi): ${wifi.join(" or ") || "no Wi-Fi found"}`);
  });
}
void build().then(serve).catch((error) => { console.error(error); process.exit(1); });
