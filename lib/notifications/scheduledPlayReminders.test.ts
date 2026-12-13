import { test } from "node:test";
import assert from "node:assert/strict";
import { scheduledPlayReminders } from "./scheduledPlayReminders.ts";
const tee = "2027-04-13T15:00:00.000Z";
const members = [{ profileId: "joined", status: "joined" as const }, { profileId: "waiting", status: "invited" as const }, { profileId: "declined", status: "declined" as const }, { profileId: "left", status: "removed" as const }];
test("host and joined players receive tee reminders; unanswered invitees receive invite reminders", () => {
  const reminders = scheduledPlayReminders("lobby", "host", tee, members, new Date("2027-04-13T14:30:00Z"));
  assert.deepEqual(reminders.map(({ profileId, kind, minutes }) => ({ profileId, kind, minutes })), [{ profileId: "host", kind: "player", minutes: 30 }, { profileId: "joined", kind: "player", minutes: 30 }, { profileId: "waiting", kind: "invite", minutes: 30 }]);
});
test("five minute reminders have separate claims, and rescheduling changes keys", () => {
  const thirty = scheduledPlayReminders("lobby", "host", tee, members, new Date("2027-04-13T14:30:00Z"));
  const five = scheduledPlayReminders("lobby", "host", tee, members, new Date("2027-04-13T14:55:00Z"));
  const moved = scheduledPlayReminders("lobby", "host", "2027-04-13T16:00:00Z", members, new Date("2027-04-13T15:30:00Z"));
  assert.equal(five[0].minutes, 5); assert.notEqual(thirty[0].key, five[0].key); assert.notEqual(thirty[0].key, moved[0].key);
});
test("no reminders outside the window or after tee time", () => {
  for (const now of ["2027-04-13T14:00:00Z", "2027-04-13T14:29:59Z", "2027-04-13T14:40:00Z", "2027-04-13T15:00:00Z"]) assert.deepEqual(scheduledPlayReminders("lobby", "host", tee, members, new Date(now)), []);
});
