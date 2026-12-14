import { test } from "node:test";
import { strict as assert } from "node:assert";
import { captainPatch, tripRoleOptions, type RoleInputs } from "./tripRoleOptions.ts";

// Teams: A = org + amy + bob, B = cap + cal + dan. org is the organizer and Team A's captain; cap is Team B's captain.
const teams: Record<string, number> = { org: 0, amy: 0, bob: 0, cap: 1, cal: 1, dan: 1 };
const base = (over: Partial<RoleInputs> & { viewerId: string; who: string }): RoleInputs => ({
  viewer: { profileId: over.viewerId, isOrganizer: over.viewerId === "org" },
  member: { id: `m-${over.who}`, profileId: over.who, isOrganizer: over.who === "org", unaccepted: false },
  captains: { "0": "org", "1": "cap" }, coCaptains: [], coOrganizers: [],
  teamCount: 2, teamName: (t) => (t === 0 ? "Team A" : "Team B"), teamsSaved: true,
  onTeam: (p, t) => teams[p] === t, players: Object.keys(teams), draft: { locked: false, before: false },
  ...over,
});
const labels = (input: RoleInputs) => tripRoleOptions(input).map((o) => o.label);

test("a captain holding a teammate can assign, then remove, their co-captain", () => {
  assert.deepEqual(labels(base({ viewerId: "cap", who: "cal" })), ["Assign Team B Co-captain"]);
  assert.deepEqual(labels(base({ viewerId: "cap", who: "cal", coCaptains: [{ team: 1, profileId: "cal" }] })), ["Remove Team B Co-captain"]);
  // One co-captain per team: nobody else gets Assign while cal has it.
  assert.deepEqual(labels(base({ viewerId: "cap", who: "dan", coCaptains: [{ team: 1, profileId: "cal" }] })), []);
});

test("a captain gets nothing for the other team, and a plain player gets nothing", () => {
  assert.deepEqual(labels(base({ viewerId: "cap", who: "amy" })), []);
  assert.deepEqual(labels(base({ viewerId: "dan", who: "cal" })), []);
});

test("the organizer assigns captains and co-organizer, and co-captains only on their own team", () => {
  // amy is on Team A (org's team): co-captain + co-organizer; Team A already has a captain so no captain option.
  assert.deepEqual(labels(base({ viewerId: "org", who: "amy" })), ["Assign Team A Co-captain", "Assign Co-Organizer"]);
  // cal is on Team B: organizer can't pick B's co-captain.
  assert.deepEqual(labels(base({ viewerId: "org", who: "cal" })), ["Assign Co-Organizer"]);
  // Remove Team B's captain; with no captain, the organizer can assign one from that team.
  assert.deepEqual(labels(base({ viewerId: "org", who: "cap" })), ["Remove Team B Captain", "Assign Co-Organizer"]);
  assert.deepEqual(labels(base({ viewerId: "org", who: "cal", captains: { "0": "org" } })), ["Assign Team B Captain", "Assign Co-Organizer"]);
});

test("one co-organizer per trip: the co-organizer gets Remove, others nothing", () => {
  assert.deepEqual(labels(base({ viewerId: "org", who: "cal", coOrganizers: ["m-cal"] })), ["Remove Co-Organizer"]);
  assert.deepEqual(labels(base({ viewerId: "org", who: "dan", coOrganizers: ["m-cal"] })), []);
  assert.deepEqual(labels(base({ viewerId: "org", who: "dan", coOrganizers: null })), []); // still loading
});

test("unlocked teams: no captain / co-captain assigning, only a note on your own row", () => {
  assert.deepEqual(labels(base({ viewerId: "org", who: "cal", captains: { "0": "org" }, teamsSaved: false })), ["Assign Co-Organizer"]);
  assert.deepEqual(labels(base({ viewerId: "cap", who: "cal", teamsSaved: false })), []);
  const own = tripRoleOptions(base({ viewerId: "cap", who: "cap", teamsSaved: false }));
  assert.deepEqual(own.map((o) => [o.label, o.action]), [["Pick your Team B co-captain once the teams are locked.", undefined]]);
});

test("before a draft starts captains can be picked; while it runs they can't", () => {
  assert.deepEqual(labels(base({ viewerId: "org", who: "cal", captains: {}, teamsSaved: false, draft: { locked: false, before: true } })),
    ["Assign Team A Captain", "Assign Team B Captain", "Assign Co-Organizer"]);
  assert.deepEqual(labels(base({ viewerId: "org", who: "cal", captains: {}, draft: { locked: true, before: false } })), ["Assign Co-Organizer"]);
});

test("invited (not joined) people get nothing", () => {
  const input = base({ viewerId: "org", who: "cal" });
  assert.deepEqual(tripRoleOptions({ ...input, member: { ...input.member, unaccepted: true } }), []);
});

test("captainPatch sets, moves and clears a captain", () => {
  assert.deepEqual(captainPatch({ draftCaptains: { "0": "org" } }, 1, "cal"), { draftCaptains: { "0": "org", "1": "cal" } });
  assert.deepEqual(captainPatch({ draftCaptains: { "0": "cal" } }, 1, "cal"), { draftCaptains: { "1": "cal" } });
  assert.deepEqual(captainPatch({ draftCaptains: { "1": "cal" } }, 1, "cal"), { draftCaptains: {} });
  assert.deepEqual(captainPatch({}, 0, "amy"), { draftCaptains: { "0": "amy" } });
});
