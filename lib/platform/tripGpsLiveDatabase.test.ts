import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import * as nodeModule from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { PGlite } from "@electric-sql/pglite";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { nextShots, type LiveShots } from "./liveShots.ts";
import { sampleRound } from "../courseKit/playRound.ts";
import type { HoleShots } from "./golfGps/shots/model.ts";

/**
 * GPS scoring on a trip → Balata Live, end to end (project_specs.md "GPS scoring on trips + 3D shots on Balata Live"):
 * two players plot holes, and the REAL server code (roundShotsServer, watchShotsServer) reads and writes a practice
 * database. Only the Supabase client is a stand-in, passing each call to PGlite.
 */
const g = globalThis as unknown as { practiceDb: PGlite; practiceWatch: unknown };
const CLIENT = `
exports.createSupabaseServiceRoleClient = () => ({
  async rpc(fn, args = {}) {
    if (fn === "find_watch_code") return { data: globalThis.practiceWatch, error: null };
    const names = Object.keys(args), values = names.map((n) => args[n] !== null && typeof args[n] === "object" ? JSON.stringify(args[n]) : args[n]);
    try {
      const { rows } = await globalThis.practiceDb.query("select * from " + fn + "(" + names.map((n, i) => n + " => $" + (i + 1)).join(", ") + ")", values);
      const one = rows.length === 1 && Object.keys(rows[0]).length === 1 && fn in rows[0];
      return { data: one ? rows[0][fn] : rows, error: null };
    } catch (e) { return { data: null, error: { code: e.code, message: e.message } }; }
  },
  from(table) {
    let columns = "*"; const where = [], values = []; let order = "";
    const run = async () => { try { return { data: (await globalThis.practiceDb.query("select " + columns + " from " + table + (where.length ? " where " + where.join(" and ") : "") + order, values)).rows, error: null }; } catch (e) { return { data: null, error: { code: e.code, message: e.message } }; } };
    const q = { select(c) { columns = c; return q; }, eq(c, v) { values.push(v); where.push(c.replace(/->>(\\w+)/, "->>'$1'") + " = $" + values.length); return q; },
      order(c, o) { order = " order by " + c + (o && o.ascending === false ? " desc" : ""); return q; },
      async maybeSingle() { const r = await run(); return { data: r.data?.[0] ?? null, error: r.error }; }, then(ok, no) { return run().then(ok, no); } };
    return q;
  },
});
`;
const stubs = mkdtempSync(join(tmpdir(), "gps-live-"));
const asModule = (code: string, name = `${createHash("sha1").update(code).digest("hex")}.cjs`) => { writeFileSync(join(stubs, name), code); return pathToFileURL(join(stubs, name)).href; };
after(() => rmSync(stubs, { recursive: true, force: true }));
type Next = (specifier: string, context: unknown) => unknown;
// Not in this project's Node types yet.
const { registerHooks } = nodeModule as unknown as { registerHooks(hooks: { resolve(specifier: string, context: unknown, next: Next): unknown }): void };
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: asModule(""), shortCircuit: true };
    if (specifier === "@/lib/supabase/server") return { url: asModule(CLIENT), shortCircuit: true };
    if (specifier === "@/lib/profile/currentProfile") return { url: asModule("exports.getCurrentProfileForRequest = async () => null; exports.tripProfileId = () => null;"), shortCircuit: true };
    return next(specifier, context);
  },
});

const FILES = ["golf_trips.sql", "golf_trip_co_organizers.sql", "golf_trip_setup.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql",
  "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql", "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql",
  "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql", "golf_trip_start_round.sql",
  "golf_trip_round_moments.sql", "shared_rounds.sql", "golf_trip_momentum.sql", "round_hole_markers.sql", "round_hole_shots.sql", "golf_trip_gps_scoring.sql"];
const PETE_DYE = "8d216375-78d5-4c7a-aaa2-a70a947c7834";

test("two players plot holes on Pete Dye, and Balata Live gets the right shots 30 seconds later", async () => {
  const db = g.practiceDb = await database();
  for (const file of FILES) await db.exec(sqlFile(file));
  const [o, a, b] = [await profile(db, "olivia"), await profile(db, "ann"), await profile(db, "ben")];
  const input = golfTripPayloadFromBody({ requestId: randomUUID(), tripName: "Trip", destination: "CA", startDate: "2027-04-22", endDate: "2027-04-26", playerCount: "8", yourName: "Olivia", yourEmail: "olivia@example.com", golfDays: "2", plannedRounds: "1", tournament: "no", lodging: "no", flights: "no", transportation: "no", rounds: [{ dayNumber: 2, playDate: "2027-04-23", courseName: "Pete Dye", courseRef: null }] }) as { ok: true; payload: CreateGolfTripPayload } | { ok: false };
  assert.ok(input.ok, JSON.stringify(input));
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1,$2) r", [o, JSON.stringify(input.payload)])).rows[0].r.tripId;
  for (const [id, name] of [[a, "Ann Ace"], [b, "Ben Birdie"]]) await db.query("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,$2,$3,'member','accepted')", [trip, id, name]);
  await db.query("delete from golf_trip_rounds where golf_trip_id=$1 and round_number > 1", [trip]);
  const pars = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  const round = (await db.query<{ id: string }>("update golf_trip_rounds set momentum_pars=$2::jsonb where golf_trip_id=$1 and round_number=1 returning id", [trip, JSON.stringify(pars)]).catch(() =>
    db.query<{ id: string }>("update golf_trip_rounds set momentum_pars=$2::smallint[] where golf_trip_id=$1 and round_number=1 returning id", [trip, `{${pars}}`]))).rows[0].id;
  const settings = { dayCount: 1, golfOnArrival: true, golfOnDeparture: true, roundsPerDay: { 0: 1 }, gpsScoring: true, teesAndPins: "setters", pickedCourses: { "0-0": { name: "Pete Dye", ref: `maroon:${PETE_DYE}` } } };
  const setup = async (values: object) => db.query("insert into golf_trip_setup(golf_trip_id,settings,basis,last_write_id) values($1,$2,$3,$4) on conflict (golf_trip_id) do update set settings=excluded.settings", [trip, JSON.stringify(values), JSON.stringify({ startDate: "2027-04-22", endDate: "2027-04-22", rounds: [] }), randomUUID()]);
  await setup(settings);
  const group = (await db.query<{ id: string }>("insert into scoring_groups(source,golf_trip_id,golf_trip_round_id,group_number,created_by,assignments_locked_at) values('trip',$1,$2,1,$3,now()) returning id", [trip, round, o])).rows[0].id;
  for (const [i, id] of [a, b].entries()) await db.query("insert into scoring_group_players(group_id,profile_id,play_order) values($1,$2,$3)", [group, id, i + 1]);

  const { saveRoundShots } = await import("./roundShotsServer.ts"), { loadWatchShots } = await import("./watchShotsServer.ts");
  g.practiceWatch = { kind: "trip", id: trip, organizer: o };
  const realNow = Date.now; let skip = 0; Date.now = () => realNow() + skip;       // steps past the 5 second shared answer
  const watch = async () => { skip += 6_000; return await loadWatchShots("WAAAAA") as LiveShots; };
  const wait = (who: string, seconds: number) => db.query("update round_hole_shots set shot_times = (select jsonb_agg((t.value #>> '{}')::timestamptz - make_interval(secs => $2)) from jsonb_array_elements(shot_times) t) where profile_id=$1 and jsonb_array_length(shot_times) > 0", [who, seconds]);

  try {
    const [one, two] = sampleRound(pars.slice(0, 2).map((par, i) => ({ number: i + 1, par, line: [[-116.42, 33.8 + i * 0.01], [-116.42, 33.8035 + i * 0.01]] as [number, number][] })));
    const part = (hole: HoleShots, n: number): HoleShots => ({ ...hole, shots: hole.shots.slice(0, n), ending: n === hole.shots.length ? hole.ending : null });

    // Ann's tee shot.
    assert.equal(await saveRoundShots(a, "trip", round, part(one, 1)), "saved");
    assert.equal((await watch()).holes.length, 0, "still in its 30 seconds");
    await wait(a, 31);
    let live = await watch();
    assert.equal(live.course, "pete-dye");
    assert.deepEqual(live.holes.map((h) => [h.name, h.hole, h.par, h.shots.length, h.shots[0].club]), [["Ann Ace", 1, 4, 1, "Driver"]]);
    const played = new Set(nextShots(live, new Set(), () => ({ place: null, matchMargin: null })).map((p) => p.key));
    assert.equal(played.size, 1);

    // Ann's second shot: the first keeps its time and isn't played again.
    await saveRoundShots(a, "trip", round, part(one, 2)); await wait(a, 31);
    assert.deepEqual(nextShots(await watch(), played, () => ({ place: null, matchMargin: null })).map((p) => [p.at.name, p.index]), [["Ann Ace", 1]]);

    // Ben plots all of hole 2 at once: it plays whole, in order.
    await saveRoundShots(b, "trip", round, two); await wait(b, 31);
    live = await watch();
    for (const p of nextShots(live, played, () => ({ place: null, matchMargin: null }))) assert.ok(["Ann Ace", "Ben Birdie"].includes(p.at.name));
    const seen = new Set([...played, ...live.holes.filter((h) => h.name === "Ann Ace").flatMap((h) => h.fresh.map((i) => `${h.player}:${h.hole}:${i}`))]);
    assert.deepEqual(nextShots(live, seen, () => ({ place: null, matchMargin: null })).map((p) => [p.at.name, p.at.hole, p.index]), two.shots.map((_, i) => ["Ben Birdie", 2, i]));

    // Nothing private goes out.
    const text = JSON.stringify(live);
    for (const secret of [a, b, o, trip, round, "@test", "example.com"]) assert.ok(!text.includes(secret), secret);

    // Someone not in the round can't add shots; switching GPS Scoring off stops the feed.
    assert.notEqual(await saveRoundShots(await profile(db, "sam"), "trip", round, part(one, 1)), "saved");
    await setup({ ...settings, gpsScoring: false });
    assert.equal(await watch(), null);
  } finally { Date.now = realNow; await db.close(); }
});
