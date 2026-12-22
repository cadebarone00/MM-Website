import { test } from "node:test";
import assert from "node:assert/strict";
import { announcementFromBody, announcementsFor, announcementStatus, dueForViewer, pushDue, type Announcement } from "./announcements.ts";

const base = { title: "Merry Christmas! 🎄", body: "From all of us at Balata.", startsAt: "2026-12-25T08:00:00.000Z", endsAt: "2026-12-26T08:00:00.000Z" };

test("a good announcement saves, with sensible defaults", () => {
  const r = announcementFromBody({ ...base, eyebrow: "HAPPY HOLIDAYS", icon: "gift.fill", push: true });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.value.buttons, [{ label: "Got it", action: "close", target: null }], "a close button when none given");
  assert.equal(r.value.pushTitle, "Merry Christmas! 🎄", "push words default to the title / message");
  assert.equal(r.value.repeatDays, null);
});

test("what an admin typed is checked", () => {
  const bad = (extra: Record<string, unknown>) => { const r = announcementFromBody({ ...base, ...extra }); return r.ok ? null : r.error; };
  assert.match(bad({ title: "" })!, /title/);
  assert.match(bad({ endsAt: base.startsAt })!, /end after/);
  assert.match(bad({ startsAt: "soon" })!, /starts and ends/);
  assert.match(bad({ icon: "Gift Fill!" })!, /SF Symbol/);
  assert.match(bad({ imageUrl: "http://x.com/a.png" })!, /https/);
  assert.match(bad({ buttons: [{ label: "Shop", action: "link", target: "javascript:alert(1)" }] })!, /https/);
  assert.match(bad({ buttons: [{ label: "Trips", action: "screen", target: "https://evil.example" }] })!, /app page/);
  assert.match(bad({ buttons: [1, 2, 3, 4].map(() => ({ label: "x" })) })!, /Up to 3/);
  assert.match(bad({ repeatDays: 0 })!, /1–365/);
  assert.equal(bad({ buttons: [{ label: "Turn on", action: "notifications", target: "ignored" }] }), null);
  assert.equal(bad({ buttons: [{ label: "Start a trip", action: "screen", target: "/golf-trips" }, { label: "Shop", action: "link", target: "https://shop.example.com" }] }), null);
});

const a = (over: Partial<Announcement> = {}): Announcement => ({ id: "a1", eyebrow: "", title: "T", body: "", icon: null, imageUrl: null, buttons: [], startsAt: base.startsAt, endsAt: base.endsAt,
  repeatDays: null, push: false, pushTitle: null, pushBody: null, pushedAt: null, archivedAt: null, ...over });
const xmas = Date.parse("2026-12-25T12:00:00.000Z");

test("who sees what, when", () => {
  assert.deepEqual(announcementsFor([a()], new Map(), xmas).map((x) => x.id), ["a1"]);
  assert.deepEqual(announcementsFor([a()], new Map([["a1", base.startsAt]]), xmas), [], "seen once = done");
  assert.deepEqual(announcementsFor([a()], new Map(), Date.parse("2026-12-24T12:00:00Z")), [], "not started");
  assert.deepEqual(announcementsFor([a({ archivedAt: base.startsAt })], new Map(), xmas), [], "archived");
  assert.equal(dueForViewer({ repeatDays: 3 }, "2026-12-20T12:00:00Z", xmas), true, "repeats after 3 days");
  assert.equal(dueForViewer({ repeatDays: 7 }, "2026-12-20T12:00:00Z", xmas), false);
  const two = announcementsFor([a(), a({ id: "a2", startsAt: "2026-12-25T10:00:00.000Z" })], new Map(), xmas);
  assert.deepEqual(two.map((x) => x.id), ["a2", "a1"], "newest start first");
  assert.equal("push" in two[0], false, "the app only gets what it shows");
});

test("status and push timing", () => {
  assert.equal(announcementStatus(a(), Date.parse("2026-12-01Z")), "Scheduled");
  assert.equal(announcementStatus(a(), xmas), "Showing");
  assert.equal(announcementStatus(a(), Date.parse("2027-01-01Z")), "Ended");
  assert.equal(pushDue(a({ push: true }), xmas), true);
  assert.equal(pushDue(a({ push: true, pushedAt: base.startsAt }), xmas), false, "once");
  assert.equal(pushDue(a({ push: true }), Date.parse("2026-12-01Z")), false, "not before it starts");
});
