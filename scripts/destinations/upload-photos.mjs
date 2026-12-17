// Downloads each destination's chosen photo ONCE, shrinks it to 1200px wide WebP (≤ 200 KB) and uploads it to the public
// "destination-photos" bucket as <slug>.webp, then writes photo.path back into destinations.json (spec "Destination
// snapshots", owner 2026-12-17). Afterwards rebuild the SQL: node scripts/destinations/build-sql.mjs
//   node scripts/destinations/upload-photos.mjs --dry-run   → files go to out/destination-photos/ only (nothing uploaded)
//   node scripts/destinations/upload-photos.mjs             → uploads (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { allowedLicense } from "./photoLicense.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const dryRun = process.argv.includes("--dry-run");
const MAX_BYTES = 200 * 1024;
const HEADERS = { "User-Agent": "BalataDestinations/1.0 (balatagolfapp@gmail.com)" };

function env(name) {
  if (process.env[name]) return process.env[name].trim();
  const file = resolve(root, ".env");
  if (!existsSync(file)) return null;
  const line = readFileSync(file, "utf8").split(/\r?\n/).find((l) => l.startsWith(`${name}=`));
  return line ? line.slice(name.length + 1).trim().replace(/^["']|["']$/g, "") : null;
}

async function shrink(buffer) {
  for (const quality of [72, 64, 56, 48, 40]) {
    const out = await sharp(buffer).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality }).toBuffer();
    if (out.length <= MAX_BYTES) return out;
  }
  throw new Error("still over 200 KB at quality 40");
}

const jsonPath = resolve(here, "destinations.json");
const places = JSON.parse(readFileSync(jsonPath, "utf8"));
const url = env("SUPABASE_URL"), key = env("SUPABASE_SERVICE_ROLE_KEY");
if (!dryRun && (!url || !key)) { console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env"); process.exit(1); }
mkdirSync(resolve(root, "out/destination-photos"), { recursive: true });

let done = 0, failed = 0;
for (const p of places) {
  const photo = p.photo;
  if (!photo?.imageUrl) continue; // no photo chosen yet
  if (!allowedLicense(photo.license) || !photo.credit) { console.error(`${p.slug}: skipped, license/credit not allowed`); failed++; continue; }
  try {
    const res = await fetch(photo.imageUrl, { headers: HEADERS });
    if (!res.ok) throw new Error(`download ${res.status}`);
    const webp = await shrink(Buffer.from(await res.arrayBuffer()));
    const name = `${p.slug}.webp`;
    writeFileSync(resolve(root, "out/destination-photos", name), webp);
    if (!dryRun) {
      const put = await fetch(`${url}/storage/v1/object/destination-photos/${name}`, {
        method: "POST", body: webp,
        headers: { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": "image/webp", "x-upsert": "true", "Cache-Control": "max-age=604800" },
      });
      if (!put.ok) throw new Error(`upload ${put.status} ${await put.text()}`);
      photo.path = name;
    }
    console.log(`${p.slug}: ${Math.round(webp.length / 1024)} KB${dryRun ? " (dry run)" : " uploaded"}`);
    done++;
  } catch (error) {
    console.error(`${p.slug}: ${error.message}`);
    failed++;
  }
  await new Promise((r) => setTimeout(r, 300));
}
if (!dryRun) writeFileSync(jsonPath, JSON.stringify(places, null, 2) + "\n");
console.log(`Done: ${done} photos, ${failed} failed.${dryRun ? " Nothing uploaded (dry run)." : " Now run: node scripts/destinations/build-sql.mjs"}`);
