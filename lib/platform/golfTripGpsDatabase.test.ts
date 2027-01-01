import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";

// REAL database test (PGlite) for supabase/golf_trip_gps_scoring.sql: who may set a missing pin, the time kept per shot,
// the watch read, and who may pick the pin setters.
const FILES = ["golf_trips.sql", "golf_trip_co_organizers.sql", "golf_trip_setup.sql", "golf_trip_invitations.sql", "golf_trip_flights.sql",
  "golf_trip_scoring.sql", "golf_trip_scoring_fix_groups.sql", "golf_trip_scoring_realtime.sql", "golf_trip_scoring_offline.sql",
  "golf_trip_scoring_submission.sql", "player_rounds.sql", "golf_trip_scoring_corrections.sql", "golf_trip_start_round.sql",
  "golf_trip_round_moments.sql", "shared_rounds.sql", "round_hole_markers.sql", "round_hole_shots.sql", "golf_trip_gps_scoring.sql", "golf_trip_gps_scoring.sql"];

test("GPS scoring on a trip: missing pins, shot times, the watch read and the pin setters", async () => {
  const db = await database();
  for (const file of FILES) await db.exec(sqlFile(file));
  const code = (expected: string) => (e: unknown) => (e as { code?: string }).code === expected;
  const [o, cap, player, away, s] = [await profile(db, "olivia"), await profile(db, "cap"), await profile(db, "player"), await profile(db, "away"), await profile(db, "sam")];
  const input = golfTripPayloadFromBody({ requestId: randomUUID(), tripName: "Trip", destination: "NC", startDate: "2027-04-22", endDate: "2027-04-26", playerCount: "8", yourName: "Olivia", yourEmail: "olivia@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "", includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no" }) as { ok: true; payload: CreateGolfTripPayload };
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1,$2) r", [o, JSON.stringify(input.payload)])).rows[0].r.tripId;
  for (const [id, name] of [[cap, "Cap"], [player, "Player"], [away, "Away"]]) await db.query("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,$2,$3,'member','accepted')", [trip, id, name]);
  const round = (await db.query<{ id: string }>("select id from golf_trip_rounds where golf_trip_id=$1 order by round_number limit 1", [trip])).rows[0].id;
  await db.query("insert into golf_trip_setup(golf_trip_id,settings,basis,last_write_id) values($1,$2,'{}',$3)", [trip, JSON.stringify({ teesAndPins: "setters", gpsScoring: true, draftCaptains: { 0: cap }, teamNames: ["A", "B"] }), randomUUID()]);
  const group = (await db.query<{ id: string }>("insert into scoring_groups(source,golf_trip_id,golf_trip_round_id,group_number,created_by) values('trip',$1,$2,1,$3) returning id", [trip, round, o])).rows[0].id;
  await db.query("insert into scoring_group_players(group_id,profile_id,play_order) values($1,$2,1)", [group, player]);

  const set = async (who: string, hole: number, lat: number, shared = true) => (await db.query<{ r: { status: string; marker: { id: string; lat: number; revision: number } } }>("select set_round_hole_marker($1,'trip',$2,$3,'pin',$4,-116.4,$5) r", [who, round, hole, lat, shared])).rows[0].r;
  const first = await set(player, 1, 33.8);
  assert.equal(first.status, "saved", "a player in the round fills in a missing pin");
  const second = await set(player, 1, 33.9);
  assert.deepEqual([second.status, second.marker.lat], ["already_set", 33.8], "the first save wins");
  await assert.rejects(set(away, 2, 33.8), code("42501"), "not in a group on this round");
  await assert.rejects(set(s, 2, 33.8), code("42501"), "a stranger");
  await assert.rejects(set(player, 2, 33.8, false), code("42501"), "no personal pins with pin setters");
  const move = (who: string, revision: number) => db.query<{ r: { status: string } }>("select change_round_hole_marker($1,'trip',$2,$3,$4,33.81,-116.4) r", [who, round, first.marker.id, revision]);
  await assert.rejects(move(player, 1), code("42501"), "only a setter moves a saved pin");
  assert.equal((await move(o, 1)).rows[0].r.status, "changed");

  const setters = async (who: string, ids: string[]) => (await db.query<{ r: { pinSetters: string[]; added: string[] } }>("select set_trip_pin_setters($1,$2,$3) r", [who, trip, `{${ids}}`])).rows[0].r;
  assert.deepEqual((await setters(cap, [player])).added, [player], "a captain may pick");
  assert.deepEqual((await setters(o, [player, cap])).added, [cap], "only the new one is told");
  await assert.rejects(setters(player, [player]), code("42501"), "a regular player may not");
  await assert.rejects(setters(o, [s]), code("22023"), "only players on the trip");
  const saved = (await db.query<{ settings: Record<string, unknown> }>("select settings from golf_trip_setup where golf_trip_id=$1", [trip])).rows[0].settings;
  assert.deepEqual([(saved.pinSetters as string[]).length, saved.teamNames, saved.gpsScoring], [2, ["A", "B"], true], "nothing else changed");
  assert.equal((await move(player, 2)).rows[0].r.status, "changed", "now a setter");

  const save = (shots: unknown[]) => db.query("select save_round_hole_shots($1,'trip',$2,1,$3)", [player, round, JSON.stringify({ hole: 1, shots })]);
  const recent = async () => (await db.query<{ profile_id: string; ages: number[] }>("select * from trip_round_recent_shots($1)", [round])).rows;
  await save([{ a: 1 }]);
  await db.query("update round_hole_shots set shot_times = jsonb_build_array(now() - interval '70 seconds')");
  await save([{ a: 1 }, { a: 2 }]);
  let ages = (await recent())[0].ages;
  assert.ok(ages[0] >= 70 && ages[0] < 80 && ages[1] < 5, `an untouched shot keeps its time: ${ages}`);
  await save([{ a: 9 }, { a: 2 }]);
  ages = (await recent())[0].ages;
  assert.ok(ages[0] < 5, "a changed shot starts its wait again");
  await save([]);
  assert.deepEqual((await recent())[0].ages, []);
  const play = (await db.query<{ r: string }>("select create_shared_round($1,$2,$3) r", [player, JSON.stringify({ course: "X" }), "{}"])).rows[0].r;
  await db.query("select save_round_hole_shots($1,'play',$2,1,$3)", [player, play, JSON.stringify({ hole: 1, shots: [{ a: 1 }] })]);
  assert.equal((await db.query("select * from trip_round_recent_shots($1)", [play])).rows.length, 0, "Play shots stay private");
});
