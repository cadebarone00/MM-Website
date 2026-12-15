import { test } from "node:test";
import { strict as assert } from "node:assert";
import { decideAsk, isMilestone, MILESTONE_IDS, submissionFromBody, type AskFacts, type AskRow } from "./testimonialAsk.ts";

const now = new Date("2026-12-14T12:00:00Z");
const none: AskFacts = { rounds: 0, finishedTrips: 0, endedTourneys: 0, endedLeagues: 0, joinedAt: "2026-12-10T00:00:00Z", now };
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

test("nothing to ask until a milestone is hit", () => {
  assert.equal(decideAsk(none, []), null);
  assert.equal(decideAsk({ ...none, rounds: 4 }, []), null);
});

test("each milestone fires", () => {
  assert.equal(decideAsk({ ...none, rounds: 5 }, []), "fifthRound");
  assert.equal(decideAsk({ ...none, finishedTrips: 1 }, []), "firstTrip");
  assert.equal(decideAsk({ ...none, endedTourneys: 1 }, []), "firstTourney");
  assert.equal(decideAsk({ ...none, endedLeagues: 1 }, []), "firstLeague");
  assert.equal(decideAsk({ ...none, rounds: 3, joinedAt: ago(31) }, []), "thirtyDays");
});

test("30 days needs 3+ rounds and a full 30 days", () => {
  assert.equal(decideAsk({ ...none, rounds: 2, joinedAt: ago(40) }, []), null);
  assert.equal(decideAsk({ ...none, rounds: 3, joinedAt: ago(29) }, []), null);
});

test("when several are met the trip wins; the others wait for a later ask", () => {
  assert.equal(decideAsk({ ...none, rounds: 9, finishedTrips: 1, endedLeagues: 1 }, []), "firstTrip");
  const later: AskRow[] = [{ milestone: "firstTrip", askedAt: ago(100), outcome: "dismissed" }];
  assert.equal(decideAsk({ ...none, rounds: 9, finishedTrips: 1, endedLeagues: 1 }, later), "firstLeague");
});

test("one ask per 90 days", () => {
  const recent: AskRow[] = [{ milestone: "fifthRound", askedAt: ago(30), outcome: "dismissed" }];
  assert.equal(decideAsk({ ...none, rounds: 9, finishedTrips: 1 }, recent), null);
  const old: AskRow[] = [{ milestone: "fifthRound", askedAt: ago(91), outcome: "dismissed" }];
  assert.equal(decideAsk({ ...none, rounds: 9, finishedTrips: 1 }, old), "firstTrip");
});

test("never the same milestone twice", () => {
  const old: AskRow[] = [{ milestone: "fifthRound", askedAt: ago(200), outcome: "shown" }];
  assert.equal(decideAsk({ ...none, rounds: 9 }, old), null);
});

test("people who shared one, or said not now twice, are left alone", () => {
  assert.equal(decideAsk({ ...none, rounds: 9 }, [{ milestone: "firstTrip", askedAt: ago(300), outcome: "submitted" }]), null);
  const twice: AskRow[] = [{ milestone: "firstTrip", askedAt: ago(300), outcome: "dismissed" }, { milestone: "firstLeague", askedAt: ago(200), outcome: "dismissed" }];
  assert.equal(decideAsk({ ...none, rounds: 9 }, twice), null);
});

test("milestone ids", () => {
  assert.equal(MILESTONE_IDS.length, 5);
  assert.equal(isMilestone("firstTrip"), true);
  assert.equal(isMilestone("nope"), false);
});

test("a review from the app needs a milestone, real words, the permission tick, and a name unless anonymous", () => {
  const ok = { milestone: "firstTrip", quote: "Balata made our trip easy.", name: "Cade Barone", anonymous: false, rating: 5, permission: true };
  const parsed = submissionFromBody(ok);
  assert.ok(parsed.ok && parsed.value.name === "Cade Barone" && parsed.value.rating === 5);
  assert.equal(submissionFromBody({ ...ok, milestone: "x" }).ok, false);
  assert.equal(submissionFromBody({ ...ok, quote: "short" }).ok, false);
  assert.equal(submissionFromBody({ ...ok, quote: "x".repeat(601) }).ok, false);
  assert.equal(submissionFromBody({ ...ok, permission: false }).ok, false);
  assert.equal(submissionFromBody({ ...ok, name: " " }).ok, false);
  assert.equal(submissionFromBody({ ...ok, name: " ", anonymous: true }).ok, true);
  assert.equal(submissionFromBody({ ...ok, rating: 9 }).ok, false);
  assert.equal(submissionFromBody({ ...ok, rating: null }).ok, true);
  assert.equal(submissionFromBody(null).ok, false);
});
