import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// --- Database: supabase/venue_place_savers.sql (who in the group hearted each Venue place) -----------------------------

test("list_trip_place_savers: members get each place's hearts in order; outsiders get nothing", async () => {
  const db = await database();
  for (const file of ["golf_trips.sql", "golf_trip_invitations.sql", "venue_places.sql", "venue_place_savers.sql", "venue_place_savers.sql"]) await db.exec(sqlFile(file));
  const [cade, jake, stranger] = [await profile(db, "cade"), await profile(db, "jake"), await profile(db, "stranger")];
  const draft = { requestId: randomUUID(), tripName: "Scottsdale", destination: "Scottsdale, AZ", startDate: "2027-04-22", endDate: "2027-04-26", playerCount: "8", yourName: "Cade",
    yourEmail: "cade@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "", includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no" };
  const payload = (golfTripPayloadFromBody(draft) as { ok: true; payload: CreateGolfTripPayload }).payload;
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [cade, JSON.stringify(payload)])).rows[0].r.tripId;
  await db.query("select invite_golf_trip_member($1, $2, $3, $4)", [cade, trip, JSON.stringify({ displayName: "Jake", email: "jake@email.com" }), "invite-secret-1-0123456789abcdefghijklmn"]);
  await db.query("select accept_golf_trip_invitation($1, $2)", [jake, "invite-secret-1-0123456789abcdefghijklmn"]);
  await db.query("select store_places('overture', '33.50,-111.95', 'food', $1::jsonb)", [JSON.stringify([
    { sourceId: "a", name: "Steakhouse", latitude: 33.5, longitude: -111.93 }, { sourceId: "b", name: "Tacos", latitude: 33.51, longitude: -111.94 }])]);
  const ids = (await db.query<{ id: string; name: string }>("select id, name from places order by name")).rows;
  const steak = ids.find((p) => p.name === "Steakhouse")!.id;
  const savers = async (who: string) => (await db.query<{ r: Record<string, string[]> }>("select list_trip_place_savers($1, $2) as r", [who, trip])).rows[0].r;

  assert.deepEqual(await savers(cade), {}, "nothing hearted yet");
  await db.query("select set_place_save($1, $2, $3, true)", [jake, trip, steak]);
  await db.query("select set_place_save($1, $2, $3, true)", [cade, trip, steak]);
  assert.deepEqual(await savers(cade), { [steak]: [jake, cade] }, "earliest heart first; unhearted places left out");
  await db.query("select set_place_save($1, $2, $3, false)", [jake, trip, steak]);
  assert.deepEqual(await savers(jake), { [steak]: [cade] }, "an un-heart drops that person");
  assert.deepEqual(await savers(stranger), {}, "someone outside the trip sees nothing");
});
