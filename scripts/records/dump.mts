import { writeFileSync } from "node:fs";
import { database } from "./env.ts";
/** Saves every past trip's raw results (as stored) to out/records/trips.json for build.ts and audit.py. Read only. */
const db = database();
const { data: trips, error } = await db.from("golf_trips").select("id,name,start_date").eq("imported", true).order("start_date");
if (error) throw error;
const out = [];
for (const t of trips!) {
  const { data: row } = await db.from("golf_trip_imported_results").select("results").eq("golf_trip_id", t.id).single();
  const { data: members } = await db.from("golf_trip_members").select("id,profile_id").eq("golf_trip_id", t.id);
  out.push({ id: t.id, results: row!.results, accounts: Object.fromEntries((members ?? []).filter((m) => m.profile_id).map((m) => [m.id, m.profile_id])) });
}
writeFileSync("out/records/trips.json", JSON.stringify(out));
console.log(out.map((t) => `${t.results.name}: ${t.results.scores.length} cards`).join("\n"));
for (const t of out) { const n: Record<string, number> = {}; for (const s of t.results.scores) for (const f of s.fairway ?? []) n[f] = (n[f] ?? 0) + 1; console.log(t.results.name, n); }
