import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { golfTripPayloadFromBody, type CreateGolfTripPayload } from "./golfTripCreate.ts";
import { database, profile, sqlFile } from "./testDatabase.ts";

// supabase/golf_trip_shared_plans.sql in the practice database (project_specs.md "Itinerary: real Invite + organizer Save & Assign").
const TRIP_DRAFT = {
  requestId: "", tripName: "Pinehurst", destination: "Pinehurst, NC", startDate: "2027-04-22", endDate: "2027-04-26",
  playerCount: "8", yourName: "Cade", yourEmail: "cade@example.com", golfDays: "1", day1Date: "2027-04-23", day1Rounds: "1", round1Course: "",
  includesTournament: "no", knowsLodging: "no", knowsFlights: "yes", knowsTransportation: "no",
};
const item = (id: string) => JSON.stringify([{ id, kind: "other", details: { name: "Dinner" }, startsAt: "2027-04-23T19:00", joinPolicy: "invite" }]);

test("shared plans SQL: runs twice, stores a plan + people, assigned must be going, deleting the plan removes its people", async () => {
  const db = await database();
  await db.exec(sqlFile("golf_trips.sql"));
  await db.exec(sqlFile("golf_trip_shared_plans.sql"));
  await db.exec(sqlFile("golf_trip_shared_plans.sql")); // safe to run twice
  const cade = await profile(db, "cade"), cam = await profile(db, "cam");
  const payload = golfTripPayloadFromBody({ ...TRIP_DRAFT, requestId: randomUUID() }) as { ok: true; payload: CreateGolfTripPayload };
  const trip = (await db.query<{ r: { tripId: string } }>("select create_golf_trip($1, $2) as r", [cade, JSON.stringify(payload.payload)])).rows[0].r.tripId;
  const owner = (await db.query<{ id: string }>("select id from golf_trip_members where golf_trip_id = $1 and profile_id = $2", [trip, cade])).rows[0].id;
  const member = (await db.query<{ id: string }>("insert into golf_trip_members (golf_trip_id, profile_id, display_name, role, invitation_status) values ($1, $2, 'Cam', 'member', 'accepted') returning id", [trip, cam])).rows[0].id;

  await db.query("insert into golf_trip_shared_plans (golf_trip_id, id, owner_member_id, owner_profile_id, items) values ($1, 'tr-d', $2, $3, $4)", [trip, owner, cade, item("tr-d")]);
  await db.query("insert into golf_trip_shared_plan_people (golf_trip_id, plan_id, member_id, profile_id, status, assigned) values ($1, 'tr-d', $2, $3, 'going', true)", [trip, member, cam]);
  assert.equal((await db.query<{ n: number }>("select count(*)::int n from golf_trip_shared_plan_people")).rows[0].n, 1);

  await assert.rejects(db.query("update golf_trip_shared_plan_people set status = 'declined' where plan_id = 'tr-d'"), "an assigned plan can't be declined");
  await assert.rejects(db.query("insert into golf_trip_shared_plans (golf_trip_id, id, owner_member_id, owner_profile_id, items) values ($1, 'bad id!', $2, $3, $4)", [trip, owner, cade, item("x")]), "plan ids are checked");
  await assert.rejects(db.query("insert into golf_trip_shared_plans (golf_trip_id, id, owner_member_id, owner_profile_id, items) values ($1, 'tr-e', $2, $3, '[]')", [trip, owner, cade]), "a plan needs an item");

  await db.query("delete from golf_trip_shared_plans where id = 'tr-d'");
  assert.equal((await db.query<{ n: number }>("select count(*)::int n from golf_trip_shared_plan_people")).rows[0].n, 0, "people go with the plan");
  await db.close();
});
