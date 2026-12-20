import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWaitlistThanks, THANKS } from "./waitlistThanks";

test("the thank-you email goes to the person, replies come to the Balata inbox, and it can be unsubscribed from", () => {
  const m = buildWaitlistThanks({ to: "golfer@example.com" });
  assert.equal(m.to, "golfer@example.com");
  assert.equal(m.subject, "Thank you for joining the Balata waitlist");
  assert.equal(m.replyTo, "balatagolfapp@gmail.com");
  assert.match(m.html, /mailto:balatagolfapp@gmail\.com\?subject=Unsubscribe/);
  assert.match(m.text, /Unsubscribe: email balatagolfapp@gmail\.com/);
});

test("the thank-you email says the same thing with or without pictures, and links to the Balata Press rules", () => {
  const m = buildWaitlistThanks({ to: "golfer@example.com" });
  for (const p of [THANKS.heading, ...THANKS.paragraphs, THANKS.reply]) {
    assert.ok(m.text.includes(p), p);
    assert.ok(m.html.includes(p), p);
  }
  assert.match(m.html, /href="https:\/\/www\.balatagolfapp\.com\/balata-press"/);
  assert.match(m.text, /https:\/\/www\.balatagolfapp\.com\/balata-press/);
  // every picture is one of the welcome email's hosted pictures
  for (const src of m.html.match(/src="[^"]+"/g) ?? []) assert.match(src, /^src="https:\/\/www\.balatagolfapp\.com\/email\/hd-[^"]+"$/);
});

test("no money or betting words in the email (same rule as the public page)", () => {
  const all = JSON.stringify(THANKS).toLowerCase();
  for (const word of ["bet", "wager", "stakes", "prize", "money", "cash"]) assert.ok(!new RegExp(`\b${word}\b`).test(all), word);
});

test("the email list line shows only for people who ticked the box, and only once its words are approved", async () => {
  const { SERIES_WORDING_APPROVED, THANKS_LIST_LINE } = await import("./welcomeSeries.ts");
  assert.ok(!buildWaitlistThanks({ to: "golfer@example.com" }).text.includes(THANKS_LIST_LINE));
  assert.ok(!buildWaitlistThanks({ to: "golfer@example.com", onList: false }).html.includes(THANKS_LIST_LINE));
  const listed = buildWaitlistThanks({ to: "golfer@example.com", onList: true });
  assert.equal(listed.text.includes(THANKS_LIST_LINE), SERIES_WORDING_APPROVED);
  assert.equal(listed.html.includes(THANKS_LIST_LINE), SERIES_WORDING_APPROVED);
});
