// One-time "photo diet" for profile photos uploaded before the app shrank them (project_specs.md "Database shortcuts +
// photo diet + green checks" Part B; docs/architecture/scaling.md).
//
//   npx tsx scripts/shrink-profile-photos.ts           → report only: lists every photo and its size, changes nothing
//   npx tsx scripts/shrink-profile-photos.ts --apply   → makes a 512 px copy of each photo over 150 KB and switches to it
//
// Same steps as a normal photo change (lib/profile/profilePhoto.ts setMyPhoto): upload the small copy under a NEW
// name, point the profile at it (only if the person didn't change their photo meanwhile), then remove the big one.
// Loads the database keys from .env without printing them.
import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

loadEnvConfig(process.cwd());
const BUCKET = "profile-photos";
const BIG = 150 * 1024;
const apply = process.argv.includes("--apply");
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

async function main() {
  const { data, error } = await db.from("profiles").select("id, avatar_path").not("avatar_path", "is", null).limit(5000);
  if (error) throw new Error(`Couldn't read profiles: ${error.message}`);
  const rows = (data ?? []) as { id: string; avatar_path: string }[];
  let before = 0, after = 0, shrunk = 0, failed = 0;
  for (const row of rows) {
    const file = await db.storage.from(BUCKET).download(row.avatar_path);
    if (file.error || !file.data) { failed++; console.log(`  ? ${row.avatar_path}: couldn't download`); continue; }
    const original = Buffer.from(await file.data.arrayBuffer());
    before += original.length;
    if (original.length <= BIG) { after += original.length; continue; }
    const small = await sharp(original).rotate().resize(512, 512, { fit: "cover" }).jpeg({ quality: 75, mozjpeg: true }).toBuffer();
    after += small.length;
    console.log(`  ${row.avatar_path}: ${kb(original.length)} → ${kb(small.length)}${apply ? "" : " (report only)"}`);
    if (!apply) { shrunk++; continue; }
    const path = `${row.id}/${Date.now()}.jpg`;
    const up = await db.storage.from(BUCKET).upload(path, small, { contentType: "image/jpeg", upsert: false, cacheControl: "31536000" });
    if (up.error) { failed++; console.log(`    upload failed: ${up.error.message}`); continue; }
    const moved = await db.from("profiles").update({ avatar_path: path }).eq("id", row.id).eq("avatar_path", row.avatar_path).select("id");
    if (moved.error || !moved.data?.length) { failed++; await db.storage.from(BUCKET).remove([path]); console.log("    skipped: the photo changed meanwhile"); continue; }
    await db.storage.from(BUCKET).remove([row.avatar_path]);
    shrunk++;
  }
  console.log(`\n${rows.length} photos, ${shrunk} ${apply ? "shrunk" : "would be shrunk"}, ${failed} problems. Total ${kb(before)} → ${kb(after)}.`);
  if (!apply && shrunk) console.log("Nothing changed. Run again with --apply to switch to the small copies.");
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
