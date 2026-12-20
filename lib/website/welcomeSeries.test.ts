import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSeriesEmail, isUnsubscribeToken, listUnsubscribeHeaders, nextStep, SERIES, THANKS_LIST_LINE, unsubscribeOneClickUrl, unsubscribePageUrl } from "./welcomeSeries.ts";

// Welcome series (owner 2026-12-19): list people only, each email once, Day 7 never right after Day 3, unsubscribe always works.

const DAY = 24 * 60 * 60 * 1000;
const joined = new Date("2026-12-01T12:00:00Z");
const at = (days: number) => new Date(joined.getTime() + days * DAY);
const TOKEN = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";

test("Day 3 is due 3 days after joining the list, not before", () => {
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: {} }, at(2.9)), null);
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: {} }, at(3)), "day3");
});

test("Day 7 needs Day 3 first, 7 days after joining, and at least 4 days after Day 3", () => {
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: { day3: at(3) } }, at(6.9)), null);
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: { day3: at(3) } }, at(7)), "day7");
  // joined weeks ago (the first waitlist people): Day 3 today, Day 7 four days later, never back to back
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: {} }, at(30)), "day3");
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: { day3: at(30) } }, at(30.01)), null);
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: { day3: at(30) } }, at(34)), "day7");
});

test("each email once, nothing after the series, nothing when unsubscribed or never on the list", () => {
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: null, sent: { day3: at(3), day7: at(7) } }, at(60)), null);
  assert.equal(nextStep({ optInAt: joined, unsubscribedAt: at(1), sent: {} }, at(10)), null);
  assert.equal(nextStep({ optInAt: null, unsubscribedAt: null, sent: {} }, at(10)), null);
});

test("unsubscribe codes: only real uuids; links point at our page and one-click address", () => {
  assert.equal(isUnsubscribeToken(TOKEN), true);
  for (const bad of ["", "abc", "golfer@example.com", `${TOKEN}x`, null, 5]) assert.equal(isUnsubscribeToken(bad), false);
  assert.equal(unsubscribePageUrl(TOKEN), `https://www.balatagolfapp.com/email/unsubscribe?t=${TOKEN}`);
  assert.equal(unsubscribeOneClickUrl(TOKEN), `https://www.balatagolfapp.com/api/email/unsubscribe?t=${TOKEN}`);
  assert.deepEqual(listUnsubscribeHeaders(TOKEN), {
    "List-Unsubscribe": `<https://www.balatagolfapp.com/api/email/unsubscribe?t=${TOKEN}>, <mailto:balatagolfapp@gmail.com?subject=Unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  });
});

test("each series email: same words with or without pictures, unsubscribe link + address + one-click headers, no email address in links", () => {
  for (const step of ["day3", "day7"] as const) {
    const m = buildSeriesEmail(step, { to: "golfer@example.com", token: TOKEN, address: "PO Box 1, Dallas, TX 75201" });
    assert.equal(m.subject, SERIES[step].subject);
    assert.equal(m.replyTo, "balatagolfapp@gmail.com");
    for (const p of [SERIES[step].heading, ...SERIES[step].paragraphs]) assert.ok(m.text.includes(p), p);
    assert.ok(m.html.includes(`href="${unsubscribePageUrl(TOKEN)}"`));
    assert.ok(m.text.includes(unsubscribePageUrl(TOKEN)));
    assert.ok(m.html.includes("PO Box 1, Dallas, TX 75201") && m.text.includes("PO Box 1, Dallas, TX 75201"));
    assert.equal(m.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
    for (const href of m.html.match(/href="[^"]+"/g) ?? []) assert.ok(!href.includes("golfer@example.com"), href);
  }
});

test("no money or betting words in the series", () => {
  const all = JSON.stringify({ SERIES, THANKS_LIST_LINE }).toLowerCase();
  for (const word of ["bet", "bets", "wager", "stakes", "prize", "money", "cash"]) assert.ok(!new RegExp(`\\b${word}\\b`).test(all), word);
});

test("the SQL records each email once per person and gives every row an unsubscribe code", () => {
  const sql = readFileSync(new URL("../../supabase/email_welcome_series.sql", import.meta.url), "utf8");
  assert.match(sql, /primary key \(email, step\)/);
  assert.match(sql, /unsubscribe_token uuid not null default gen_random_uuid\(\)/);
  assert.match(sql, /revoke all on public\.email_series_sends from anon, authenticated/);
});
