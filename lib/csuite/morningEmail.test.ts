import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMorningEmail } from "./morningEmail.ts";
import type { AgentReport } from "./factSheet.ts";
import type { Writeup } from "./writeup.ts";

// The 7:00 morning email (design section 5): top 5 first, waiting count + queue link, one section per agent,
// plain fallback when Claude's write-up didn't come in.

const qc: AgentReport = {
  agent: "qc", label: "Launch check", score: 94, max: 100, ran: true,
  facts: { groups: [{ lost: ["Sign-up is switched to open isn't done yet."] }] },
};
const writeup: Writeup = {
  date: "2026-12-22",
  opening: "Morning read: launch is close.",
  topFive: Array.from({ length: 5 }, (_, i) => ({ text: `Priority number ${i + 1} explained in a full sentence.`, why: "launch" as const, minutes: 10, owner: null })),
  sections: [{ agent: "qc", bullets: ["Sign-up still needs to be opened before Apple looks."] }],
  drafts: [],
  writerMinutes: 4,
};
const base = { date: "2026-12-22", reports: [qc], waitingCount: 3, queueUrl: "https://www.balatagolfapp.com/admin/hq/queue" };

test("without a write-up: the plain version, says so, and still shows the score", () => {
  const email = buildMorningEmail({ ...base, writeup: null });
  assert.match(email.text, /Claude's write-up didn't run today/);
  assert.match(email.text, /Launch check: 94 out of 100/);
  assert.match(email.text, /Sign-up is switched to open isn't done yet\./);
});

test("with a write-up: the top 5 numbered 1 to 5, and no fallback line", () => {
  const email = buildMorningEmail({ ...base, writeup });
  for (let i = 1; i <= 5; i++) assert.match(email.text, new RegExp(`${i}\\. Priority number ${i}`));
  assert.doesNotMatch(email.text, /didn't run today/);
  assert.match(email.text, /about 4 minutes/);
});

test("subject: waiting count, or all quiet", () => {
  assert.equal(buildMorningEmail({ ...base, writeup: null }).subject, "Balata morning report, Tuesday Dec 22 (3 things waiting on you)");
  assert.equal(buildMorningEmail({ ...base, writeup: null, waitingCount: 1 }).subject, "Balata morning report, Tuesday Dec 22 (1 thing waiting on you)");
  assert.equal(buildMorningEmail({ ...base, writeup: null, waitingCount: 0 }).subject, "Balata morning report, Tuesday Dec 22 (all quiet)");
});

test("an agent that didn't run says so", () => {
  const email = buildMorningEmail({ ...base, writeup: null, reports: [{ ...qc, ran: false, score: null }] });
  assert.match(email.text, /The launch check didn't run this morning\./);
});

test("everything is escaped in the HTML", () => {
  const email = buildMorningEmail({ ...base, writeup: { ...writeup, opening: "Tom & Jerry <x>" } });
  assert.match(email.html, /Tom &amp; Jerry &lt;x&gt;/);
  assert.doesNotMatch(email.html, /<x>/);
});

test("the plain text has no long dashes or dot separators", () => {
  for (const w of [null, writeup]) assert.doesNotMatch(buildMorningEmail({ ...base, writeup: w }).text, /[—·]/);
});
