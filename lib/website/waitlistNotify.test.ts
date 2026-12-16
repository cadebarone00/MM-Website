import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWaitlistNotice, waitlistNotifyTo } from "./waitlistNotify";

test("signup alerts go to the Balata inbox unless WAITLIST_NOTIFY_TO says otherwise", () => {
  assert.equal(waitlistNotifyTo({}), "balatagolfapp@gmail.com");
  assert.equal(waitlistNotifyTo({ WAITLIST_NOTIFY_TO: " cade@example.com " }), "cade@example.com");
});

test("the signup alert names the email, the time and the page, and replying goes to the person", () => {
  const n = buildWaitlistNotice({ email: "golfer@example.com", at: new Date("2026-12-16T20:00:00Z"), page: "/balata-press" });
  assert.equal(n.subject, "New waitlist signup: golfer@example.com");
  assert.match(n.text, /golfer@example\.com joined the Balata waitlist\./);
  assert.match(n.text, /Dec 16, 2026, 2:00\s?PM \(Central\)/);
  assert.match(n.text, /Page: \/balata-press/);
  assert.equal(n.replyTo, "golfer@example.com");
});

test("the alert's HTML can't be broken by odd input, and a strange page value is left out", () => {
  const n = buildWaitlistNotice({ email: "a<b>@example.com", at: new Date(), page: "/x?<script>" });
  assert.ok(!n.html.includes("<b>"));
  assert.ok(n.html.includes("a&lt;b&gt;@example.com"));
  assert.ok(!n.text.includes("Page:"));
});

test("the alert says whether the person's thank-you email went out", () => {
  const at = new Date("2026-12-16T20:00:00Z");
  assert.match(buildWaitlistNotice({ email: "a@example.com", at, thanksSent: true }).text, /Thank-you email: sent$/m);
  assert.match(buildWaitlistNotice({ email: "a@example.com", at, thanksSent: false }).text, /Thank-you email: NOT sent/);
  assert.doesNotMatch(buildWaitlistNotice({ email: "a@example.com", at }).text, /Thank-you email/);
});
