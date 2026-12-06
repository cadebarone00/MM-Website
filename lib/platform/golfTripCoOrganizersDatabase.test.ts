import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, profile, sqlFile } from "./testDatabase.ts";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";

test("only an organizer can grant or revoke an accepted member's co-organizer role", async () => {
  const db = await database();
  await db.exec(sqlFile("golf_trips.sql"));
  await db.exec(sqlFile("golf_trip_co_organizers.sql"));
  const owner = await profile(db, "owner"), member = await profile(db, "member"), other = await profile(db, "other");
  const input = golfTripPayloadFromBody({ requestId: randomUUID(), tripName: "Trip", destination: "NC", startDate: "2027-04-22", endDate: "2027-04-26", playerCount: "8", yourName: "Owner", yourEmail: "owner@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "", includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no" }) as { ok: true; payload: CreateGolfTripPayload };
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1,$2) r", [owner, JSON.stringify(input.payload)])).rows[0].r.tripId;
  const target = (await db.query<{ id: string }>("insert into golf_trip_members(golf_trip_id,profile_id,display_name,role,invitation_status) values($1,$2,'Member','member','accepted') returning id", [trip, member])).rows[0].id;
  const call = (actor: string, enabled: boolean) => db.query("select set_golf_trip_co_organizer($1,$2,$3,$4)", [actor,trip,target,enabled]);
  await assert.rejects(call(member, true));
  await assert.rejects(call(other, true));
  await call(owner, true);
  assert.equal((await db.query("select * from golf_trip_co_organizers")).rows.length, 1);
  await call(owner, false);
  assert.equal((await db.query("select * from golf_trip_co_organizers")).rows.length, 0);
  await db.close();
});
