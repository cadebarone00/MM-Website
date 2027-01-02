import { test } from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_TRIP_ID, sampleTripPage, type SampleTripOptions } from "../../../lib/dev/sampleTripPage.ts";
import { finishMockTripOthers, mockReply, setMockMatchComments, setMockTripViewer, startMockTrip, stopMockTrip } from "./mockTripServer.ts";
import { matchCommentSummary } from "../../../lib/platform/matchComments.ts";
import { cardVersion } from "../../../lib/platform/tripSubmission.ts";

const options: SampleTripOptions = { competition: "both", players: 8, moment: { kind: "round", round: 3, phase: "live" }, seed: 2, predict: false, stats: false,
  teamColors: [null, null], viewAs: "organizer", today: "2027-04-23", now: "2027-04-23T15:00:00.000Z", nowLocal: "10:00" };
const app = `/api/app/golf-trips/${SAMPLE_TRIP_ID}`, site = `/api/golf-trips/${SAMPLE_TRIP_ID}`;
const body = (reply: { text: string } | null) => JSON.parse(reply!.text);

test("scoring practice runs from organizer day start to player submission and round end", () => {
  const page = sampleTripPage({ ...options, players: 2, moment: { kind: "round", round: 1, phase: "before" } });
  startMockTrip(page, true);
  const call = (path: string, request: unknown) => mockReply(`${site}${path}`, "POST", request)!;
  const current = () => body(mockReply(`${site}/scoring?round=1`, "GET", null)).scoring;
  const group = current().groups[0], organizer = page.viewer.profileId;
  assert.equal(call("/scoring/start", { roundNumber: 1, turnOn: true }).status, 400);
  assert.equal(call("/competition", { action: "start" }).status, 200);
  assert.equal(call("/competition", { action: "startDay", day: "0" }).status, 200);
  assert.equal(call("/scoring/start", { roundNumber: 1, turnOn: true }).status, 200);
  setMockTripViewer(1);
  const me = group.players.find((p: { profileId: string }) => p.profileId !== organizer).profileId;
  assert.equal(call("/scoring/start", { groupId: group.id }).status, 200);
  assert.equal(current().groups[0].players.find((p: { profileId: string }) => p.profileId === me).startedAt !== null, true);
  assert.equal(call("/scoring/submit", { golferProfileId: me, cardVersion: 0 }).status, 200);
  assert.equal(body(call("/scoring/submit", { golferProfileId: me, cardVersion: 0 })).status, "rejected");
  const other = group.players.find((p: { profileId: string }) => p.profileId !== me).profileId;
  for (let hole = 1; hole <= 18; hole++) for (const scoredProfileId of [me, other]) {
    const op = { opId: `00000000-0000-4000-8000-${String(hole * 2 + (scoredProfileId === me ? 0 : 1)).padStart(12, "0")}`, baseVersion: 0, supersedes: [], clientUpdatedAt: "2027-04-23T15:05:00.000Z", entry: { hole, strokes: 4 } };
    assert.equal(mockReply(`${app}/scoring`, "POST", { groupId: group.id, scoredProfileId, expectedProfileId: me, ops: [op] })!.status, 200);
  }
  assert.equal(body(call("/scoring/submit", { golferProfileId: me, cardVersion: cardVersion(current(), me) })).status, "submitted");
  finishMockTripOthers();
  setMockTripViewer(0);
  assert.equal(call("/scoring/round-control", { action: "end", roundNumber: 1 }).status, 200);
  const earlyEnd = call("/competition", { action: "end" });
  assert.equal(earlyEnd.status, 400);
  assert.match(body(earlyEnd).error, /End Day 1 first/);
  assert.equal(call("/competition", { action: "endDay", day: "0" }).status, 200);
  assert.equal(call("/competition", { action: "end" }).status, 200);
  assert.equal(body(mockReply(`${site}/scoring/round-control`, "GET", null)).flow.comp.ended, true);
  assert.equal(call("/competition", { action: "reopen" }).status, 200);
  assert.equal(body(mockReply(`${site}/scoring/round-control`, "GET", null)).flow.comp.ended, false);
  stopMockTrip();
});

test("played=skip leaves out played rounds but keeps net inputs; a full load has them", () => {
  startMockTrip(sampleTripPage(options));
  const full = body(mockReply(app, "GET", null)).data;
  assert.deepEqual(full.played.map((s: { roundNumber: number }) => s.roundNumber), [1, 2]);
  const skip = body(mockReply(`${app}?played=skip`, "GET", null)).data;
  assert.equal(skip.played, undefined);
  assert.deepEqual(Object.keys(skip.netInputs).sort(), ["1", "2", "3"]);
  stopMockTrip();
});

test("any played round's scores can be fetched, and the live one; an unplayed round → 404", () => {
  startMockTrip(sampleTripPage(options));
  for (const round of [1, 2, 3]) {
    const reply = mockReply(`${site}/scoring?round=${round}`, "GET", null)!;
    assert.equal(reply.status, 200, `round ${round}`);
    assert.equal(body(reply).scoring.roundNumber, round);
  }
  assert.equal(mockReply(`${site}/scoring?round=5`, "GET", null)!.status, 404);
  stopMockTrip();
});

test("saving a hole on the live round shows on the next fetch (never the real server)", () => {
  const page = sampleTripPage(options);
  startMockTrip(page);
  const group = page.scoring!.scoring.groups.at(-1)!; // the group furthest behind
  const me = page.viewer.profileId, scored = group.players[0].profileId;
  const op = { opId: "00000000-0000-4000-8e00-000000000001", baseVersion: 0, supersedes: [], clientUpdatedAt: "2027-04-23T15:05:00.000Z", entry: { hole: 17, strokes: 3, putts: 1 } };
  const reply = mockReply(`${site}/scoring`, "POST", { groupId: group.id, scoredProfileId: scored, expectedProfileId: me, ops: [op] })!;
  assert.equal(reply.status, 200);
  assert.deepEqual(body(reply).results.map((r: { opId: string; status: string }) => [r.opId, r.status]), [["00000000-0000-4000-8e00-000000000001", "applied"]]);
  const after = body(mockReply(`${site}/scoring?round=3`, "GET", null)).scoring;
  assert.ok(after.entries.some((e: { scoredProfileId: string; enteredByProfileId: string; hole: number; strokes: number }) =>
    e.scoredProfileId === scored && e.enteredByProfileId === me && e.hole === 17 && e.strokes === 3));
  stopMockTrip();
});

test("saving into a finished round's group → 404", () => {
  const page = sampleTripPage(options);
  startMockTrip(page);
  const old = page.played![0].groups[0];
  const reply = mockReply(`${site}/scoring`, "POST", { groupId: old.id, scoredProfileId: old.players[0].profileId, expectedProfileId: page.viewer.profileId,
    ops: [{ opId: "00000000-0000-4000-8e00-000000000002", baseVersion: 0, supersedes: [], clientUpdatedAt: "2027-04-23T15:05:00.000Z", entry: { hole: 1, strokes: 4 } }] })!;
  assert.equal(reply.status, 404);
  stopMockTrip();
});

test("match comments: many / none yet / off, each player once", () => {
  startMockTrip(sampleTripPage(options));
  const url = `${app}/match-comments?round=3&players=p1,p2`;
  setMockMatchComments("many");
  const many = body(mockReply(url, "GET", null)).data;
  assert.deepEqual(Object.keys(many), ["p1", "p2"]);
  const match = matchCommentSummary([many.p1, many.p2]);
  assert.equal(match.on, true);
  assert.ok(match.count > 0 && match.people.length > 0);
  assert.equal(new Set(match.people.map((p) => p.id)).size, match.people.length);
  setMockMatchComments("none");
  assert.deepEqual(matchCommentSummary(Object.values(body(mockReply(url, "GET", null)).data)), { on: true, count: 0, people: [] });
  setMockMatchComments("off");
  assert.equal(matchCommentSummary(Object.values(body(mockReply(url, "GET", null)).data)).on, false);
  setMockMatchComments("many");
  stopMockTrip();
});
