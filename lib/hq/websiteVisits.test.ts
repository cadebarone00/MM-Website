import { test } from "node:test";
import assert from "node:assert/strict";
import { dailySeries, failureReason, periodStart, readRows, sourceLabel, topPages, topSources, totals } from "./websiteVisits.ts";

// Website visits in Balata HQ: reading Vercel Web Analytics answers.

const now = new Date("2026-12-17T15:30:00Z");

test("readRows accepts Vercel's { data: [...] } and rejects anything else", () => {
  assert.deepEqual(readRows({ data: [{ count: 3 }, null, "x"] }), [{ count: 3 }]);
  assert.throws(() => readRows({ error: "nope" }));
  assert.throws(() => readRows(null));
});

test("totals adds visitors and page views; bad numbers count as 0", () => {
  assert.deepEqual(totals([{ environment: "production", count: 120, visitors: 45 }]), { visitors: 45, pageViews: 120 });
  assert.deepEqual(totals([{ count: "7", visitors: -2 }, { count: null }]), { visitors: 0, pageViews: 7 });
  assert.deepEqual(totals([]), { visitors: 0, pageViews: 0 });
});

test("periodStart: 7 days ending today starts 6 days back (UTC)", () => {
  assert.equal(periodStart(now, 7), "2026-12-11");
  assert.equal(periodStart(now, 28), "2026-11-20");
  assert.equal(periodStart(new Date("2026-03-02T01:00:00Z"), 7), "2026-02-24");
});

test("dailySeries fills every day of the period, missing days = 0", () => {
  const series = dailySeries([{ timestamp: "2026-12-12T00:00:00.000Z", count: 5 }, { timestamp: "2026-12-17T00:00:00Z", count: 2 }, { count: 9 }], now, 7);
  assert.equal(series.length, 7);
  assert.equal(series[0].date, "2026-12-11");
  assert.equal(series[6].date, "2026-12-17");
  assert.deepEqual(series.map(day => day.pageViews), [0, 5, 0, 0, 0, 0, 2]);
});

test("topPages hides HQ/dev pages and Vercel's Others bucket, most viewed first, max 5", () => {
  const rows = [
    { requestPath: "/about", count: 4 }, { requestPath: "/", count: 30 }, { requestPath: "/admin/hq", count: 99 },
    { requestPath: "/dev", count: 50 }, { requestPath: "Others", count: 80 }, { requestPath: "/a", count: 1 },
    { requestPath: "/b", count: 2 }, { requestPath: "/c", count: 3 }, { requestPath: "/administrator-guide", count: 5 },
  ];
  assert.deepEqual(topPages(rows).map(row => row.label), ["/", "/administrator-guide", "/about", "/c", "/b"]);
});

test("topSources: no referrer = Direct, www. merged, our own site left out", () => {
  const rows = [
    { referrerHostname: "", count: 10 }, { referrerHostname: "www.google.com", count: 4 }, { referrerHostname: "google.com", count: 3 },
    { referrerHostname: "www.balatagolfapp.com", count: 50 }, { referrerHostname: "Others", count: 9 }, { referrerHostname: null, count: 1 },
  ];
  assert.deepEqual(topSources(rows), [{ label: "Direct (typed in or app link)", pageViews: 11 }, { label: "google.com", pageViews: 7 }]);
  assert.equal(sourceLabel("WWW.Instagram.com "), "instagram.com");
});

test("failureReason explains each Vercel refusal in plain words", () => {
  assert.match(failureReason(403), /refused the key/);
  assert.match(failureReason(402), /plan/);
  assert.match(failureReason(404), /enabled/);
  assert.match(failureReason(500), /error 500/);
});
