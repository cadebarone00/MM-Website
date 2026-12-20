import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import env from "@next/env";
/** Runs the Records server code for the owner's own trips, straight from this computer, and checks it gives the audited
 *  records. Read only. npx tsx --import ./scripts/auth-local/register.mjs scripts/records/route.mts */
env.loadEnvConfig(process.cwd());
const { readTripRecords } = await import("../../lib/platform/tripRecordsServer.ts");
const { database } = await import("./env.ts");
const app = JSON.parse(readFileSync("out/records/app.json", "utf8"));
const { data: me } = await database().from("golf_trips").select("created_by").eq("name", "The Maroon Masters 2026").single();
const current = { status: "ok", profile: { profileId: me!.created_by } } as unknown as Parameters<typeof readTripRecords>[0];
for (const year of [0, ...Object.keys(app.scopes).map(Number).filter(Boolean)]) {
  const at = Date.now(), reply = await readTripRecords(current, null, year), body = JSON.stringify(reply);
  assert.deepEqual(JSON.parse(JSON.stringify(reply.view!.records)), app.scopes[year || "all"]);
  for (const r of reply.view!.records) for (const x of r.rows) { for (const c of x.cards ?? []) assert.ok(reply.view!.cards[c], c); for (const m of [...(x.match ? [x.match] : []), ...(x.matches ?? [])]) assert.ok(reply.view!.matches[m], m); for (const w of x.who) assert.ok(w.startsWith("team:") || reply.view!.people[w], w); }
  console.log(year || "all", reply.series, reply.view!.trips.map((t) => t.name), `same as audited; ${Date.now() - at} ms, ${Math.round(body.length / 1024)} KB, ${Math.round(gzipSync(body).length / 1024)} KB sent`);
}
