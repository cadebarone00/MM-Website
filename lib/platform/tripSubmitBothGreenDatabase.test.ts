import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sqlFile } from "./testDatabase.ts";
import { scoringDatabase, tripWithPlayers, startScoring, call, ops, submit } from "./tripScoringDatabase.test.ts";

// REAL database test (PGlite) for supabase/golf_trip_submit_both_green.sql (owner 2026-12-30): a card can only be
// submitted when the card I keep for my player matches that player's own card too.

const CHAIN = ["golf_trip_momentum.sql", "golf_trip_round_pars.sql", "golf_trip_group_initialization.sql", "golf_trip_start_round.sql", "golf_trip_attestation_setting.sql", "golf_trip_optional_attestation_submission.sql"];
const at = () => new Date().toISOString();
const own = (strokes = 4) => Array.from({ length: 18 }, (_, i) => ({ opId: randomUUID(), baseVersion: 0, supersedes: [], clientUpdatedAt: at(),
  entry: { hole: i + 1, strokes, putts: 2, fairway: "center", green: "center" } }));
const kept = (hole: number, strokes = 4, baseVersion = 0) => ({ opId: randomUUID(), baseVersion, supersedes: [], clientUpdatedAt: at(), entry: { hole, strokes } });
const allKept = (wrongHole?: number) => Array.from({ length: 18 }, (_, i) => kept(i + 1, i + 1 === wrongHole ? 5 : 4));
type Entries = { entries: { scoredProfileId: string; enteredByProfileId: string; hole: number; version: number }[] };
const cardVersion = (s: Entries, golfer: string) => s.entries.filter((e) => e.scoredProfileId === golfer).reduce((sum, e) => sum + e.version, 0);

/** A loop of three: Jake keeps Cade's card, Mike keeps Jake's, Cade keeps Mike's. Jake's own card is in and Mike agrees with it. */
async function jakeReady(extra: string[] = []) {
  const db = await scoringDatabase([...CHAIN, ...extra]);
  const { trip, cade, jake, mike } = await tripWithPlayers(db);
  const group = (await startScoring(db, cade, trip, [{ players: [
    { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
  ] }])).groups[0].id;
  await call(db, "start_trip_group", jake, trip, group);
  await ops(db, jake, group, jake, own());
  const scoring = (await ops(db, mike, group, jake, allKept())).scoring as unknown as Entries;
  return { db, trip, cade, jake, mike, group, version: cardVersion(scoring, jake) };
}

test("both green: before the file is run, my own card matching is enough (the old rule)", async () => {
  const { db, jake, group, version } = await jakeReady();
  try {
    assert.equal((await submit(db, jake, group, jake, version)).status, "submitted");
  } finally { await db.close(); }
});

test("both green: the card I keep must match my player's own card on every hole", async () => {
  const { db, cade, jake, group, version } = await jakeReady();
  try {
    await db.exec(sqlFile("golf_trip_submit_both_green.sql"));
    await db.exec(sqlFile("golf_trip_submit_both_green.sql")); // safe to run twice

    // Cade hasn't entered anything and I haven't kept anything: every hole is open.
    const nothing = await submit(db, jake, group, jake, version);
    assert.deepEqual([nothing.status, nothing.reason, nothing.holes?.length], ["rejected", "attest-mismatch", 18]);

    // Cade's card is in (all 4s); I have him at 5 on hole 6.
    await ops(db, cade, group, cade, own());
    const keptRows = await ops(db, jake, group, cade, allKept(6));
    const wrong = await submit(db, jake, group, jake, version);
    assert.deepEqual([wrong.status, wrong.reason, wrong.holes], ["rejected", "attest-mismatch", [6]]);

    // I fix hole 6: both rows agree, the card goes in. My card's own version never moved.
    const six = (keptRows.scoring as unknown as Entries).entries.find((e) => e.scoredProfileId === cade && e.enteredByProfileId === jake && e.hole === 6)!;
    await ops(db, jake, group, cade, [kept(6, 4, six.version)]);
    assert.equal((await submit(db, jake, group, jake, version)).status, "submitted");
    assert.equal((await submit(db, jake, group, jake, version)).status, "already-submitted");
  } finally { await db.close(); }
});

test("both green: my own card is still checked first", async () => {
  const { db, mike, group } = await jakeReady();
  try {
    await db.exec(sqlFile("golf_trip_submit_both_green.sql"));
    // Mike's own card is in but nobody (Cade) has attested it: the old "mismatch" still comes first.
    const mine = (await ops(db, mike, group, mike, own())).scoring as unknown as Entries;
    assert.equal((await submit(db, mike, group, mike, cardVersion(mine, mike))).reason, "mismatch");
  } finally { await db.close(); }
});

test("both green: a round with attesting off asks for neither row", async () => {
  const db = await scoringDatabase([...CHAIN, "golf_trip_submit_both_green.sql"]);
  try {
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    await call(db, "set_trip_attestation_required", cade, trip, 1, false);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);
    const mine = (await ops(db, jake, group, jake, own())).scoring as unknown as Entries;
    assert.equal((await submit(db, jake, group, jake, cardVersion(mine, jake))).status, "submitted");
  } finally { await db.close(); }
});

test("both green: a player who withdrew never blocks the person keeping their card", async () => {
  const { db, trip, cade, jake, group, version } = await jakeReady();
  try {
    await db.exec(sqlFile("golf_trip_submit_both_green.sql"));
    assert.equal((await submit(db, jake, group, jake, version)).reason, "attest-mismatch");
    // The two columns the check reads from supabase/golf_trip_withdrawals.sql (the full file needs Round Moments).
    await db.exec("create table public.golf_trip_withdrawals (golf_trip_id uuid not null, profile_id uuid not null)");
    await db.query("insert into golf_trip_withdrawals values ($1, $2)", [trip, cade]);
    assert.equal((await submit(db, jake, group, jake, version)).status, "submitted");
  } finally { await db.close(); }
});

test("both green file: putts equal to the score are refused at submit, a hole in one with no putts is fine", async () => {
  const db = await scoringDatabase([...CHAIN, "golf_trip_submit_both_green.sql"]);
  try {
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    await call(db, "set_trip_attestation_required", cade, trip, 1, false);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);
    const card = own().map((o) => (o.entry.hole === 3 ? { ...o, entry: { ...o.entry, strokes: 2, putts: 2 } } : o.entry.hole === 7 ? { ...o, entry: { ...o.entry, strokes: 1, putts: 0 } } : o));
    const saved = (await ops(db, jake, group, jake, card)).scoring as unknown as Entries;
    const refusal = await submit(db, jake, group, jake, cardVersion(saved, jake));
    assert.deepEqual([refusal.status, refusal.reason, refusal.holes], ["rejected", "inconsistent", [3]]);
  } finally { await db.close(); }
});

test("both green file: a round with stats switched off is submitted on scores alone", async () => {
  const db = await scoringDatabase([...CHAIN, "golf_trip_submit_both_green.sql"]);
  try {
    const { trip, cade, jake, mike } = await tripWithPlayers(db);
    await call(db, "set_trip_attestation_required", cade, trip, 1, false);
    const group = (await startScoring(db, cade, trip, [{ players: [
      { profileId: cade, attesterProfileId: jake, side: null }, { profileId: jake, attesterProfileId: mike, side: null }, { profileId: mike, attesterProfileId: cade, side: null },
    ] }])).groups[0].id;
    await call(db, "start_trip_group", jake, trip, group);
    const bare = own().map((o) => ({ ...o, entry: { hole: o.entry.hole, strokes: 4 } }));
    const saved = (await ops(db, jake, group, jake, bare)).scoring as unknown as Entries;
    // Stats on (nothing saved in Trip Settings): the same card is incomplete, as before.
    assert.equal((await submit(db, jake, group, jake, cardVersion(saved, jake))).reason, "incomplete");
    // The organizer switched this round's stats off (the two columns the check reads from supabase/golf_trip_setup.sql).
    await db.exec("create table if not exists public.golf_trip_setup (golf_trip_id uuid primary key, settings jsonb not null default '{}')");
    await db.query("insert into golf_trip_setup values ($1, $2)", [trip, JSON.stringify({ roundStats: { "1": false } })]);
    assert.equal((await submit(db, jake, group, jake, cardVersion(saved, jake))).status, "submitted");
  } finally { await db.close(); }
});
