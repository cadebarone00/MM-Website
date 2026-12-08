// Uploads a board video to the private "board-videos" bucket (project_specs.md "Maroon Masters board video").
// Makes the PRIVATE bucket the first time (max 50 MB per file, mp4 only). Usage:
//   node --env-file=.env scripts/upload-board-video.mjs <small-video.mp4> maroon-masters/mm-2024-hype.mp4
// Shrink big files first (the board screen is tiny), e.g.:
//   ffmpeg -i "MM 2024 Hype.mp4" -vf scale=-2:360 -c:v libx264 -b:v 380k -maxrate 450k -bufsize 900k -c:a aac -b:a 64k -movflags +faststart small.mp4
import { readFile, stat } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const [file, path] = process.argv.slice(2);
if (!file || !path) { console.error("Usage: node --env-file=.env scripts/upload-board-video.mjs <file.mp4> <path-in-bucket.mp4>"); process.exit(1); }
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) { console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (use --env-file=.env)."); process.exit(1); }
const size = (await stat(file)).size;
if (size > 50 * 1024 * 1024) { console.error(`File is ${(size / 1048576).toFixed(0)} MB; the limit is 50 MB. Shrink it first (see top of this file).`); process.exit(1); }

const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: bucket } = await db.storage.getBucket("board-videos");
if (!bucket) {
  const { error: makeError } = await db.storage.createBucket("board-videos", { public: false, fileSizeLimit: 50 * 1024 * 1024, allowedMimeTypes: ["video/mp4"] });
  if (makeError) { console.error(`Could not make the board-videos bucket: ${makeError.message}`); process.exit(1); }
  console.log("Made the private board-videos bucket.");
} else if (bucket.public) { console.error("board-videos bucket is PUBLIC; make it private in Supabase first."); process.exit(1); }
const { error } = await db.storage.from("board-videos").upload(path, await readFile(file), { contentType: "video/mp4", upsert: true });
if (error) { console.error(`Upload failed: ${error.message}`); process.exit(1); }
const { data: check, error: linkError } = await db.storage.from("board-videos").createSignedUrl(path, 60);
if (linkError || !check?.signedUrl) { console.error(`Uploaded, but making a test link failed: ${linkError?.message}`); process.exit(1); }
console.log(`Uploaded ${(size / 1048576).toFixed(1)} MB to board-videos/${path}. Test link works (expires in 60 s).`);
