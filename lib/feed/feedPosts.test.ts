import { test } from "node:test";
import assert from "node:assert/strict";
import { appFeedPost, feedPostFromBody, feedPostFromRow, postedAgo } from "./feedPosts.ts";

const base = { title: "Golf Trips are here", body: "Plan your next trip with the group." };

test("a good post saves; an empty button is no button", () => {
  const r = feedPostFromBody({ ...base, imageUrl: " https://example.com/a.png ", button: { label: "", action: "screen", target: "" } });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.value, { title: base.title, body: base.body, imageUrl: "https://example.com/a.png", button: null, sponsored: false });
  const withButton = feedPostFromBody({ ...base, button: { label: "Start a trip", action: "screen", target: "/golf-trips" } });
  assert.ok(withButton.ok && withButton.value.button?.target === "/golf-trips");
});

test("what an admin typed is checked", () => {
  const bad = (extra: Record<string, unknown>) => { const r = feedPostFromBody({ ...base, ...extra }); return r.ok ? null : r.error; };
  assert.match(bad({ title: "  " })!, /title/);
  assert.match(bad({ title: "x".repeat(81) })!, /80/);
  assert.match(bad({ body: "x".repeat(501) })!, /500/);
  assert.match(bad({ imageUrl: "http://example.com/a.png" })!, /https/);
  assert.match(bad({ button: { label: "", action: "screen", target: "/golf-trips" } })!, /needs words/);
  assert.match(bad({ button: { label: "Shop", action: "link", target: "javascript:alert(1)" } })!, /https/);
  assert.match(bad({ button: { label: "Trips", action: "screen", target: "https://evil.example" } })!, /app page/);
  assert.match(bad({ button: { label: "Trips", action: "screen", target: "//evil.example" } })!, /app page/);
  assert.equal(bad({ button: { label: "Read more", action: "link", target: "https://balata.golf/news" } }), null);
});

test("posted time reads like a person would say it", () => {
  const now = Date.parse("2026-11-30T18:00:00Z");
  assert.equal(postedAgo("2026-11-30T17:59:40Z", now), "Just now");
  assert.equal(postedAgo("2026-11-30T17:15:00Z", now), "45 min ago");
  assert.equal(postedAgo("2026-11-30T17:00:00Z", now), "1 hour ago");
  assert.equal(postedAgo("2026-11-30T08:00:00Z", now), "10 hours ago");
  assert.equal(postedAgo("2026-11-29T12:00:00Z", now), "Yesterday");
  assert.equal(postedAgo("2026-11-26T18:00:00Z", now), "4 days ago");
  assert.equal(postedAgo("2026-11-02T18:00:00Z", now), "Nov 2");
  assert.equal(postedAgo("2025-11-02T18:00:00Z", now), "Nov 2, 2025");
  assert.equal(postedAgo("2026-12-01T18:00:00Z", now), "Just now", "a clock a little ahead never says 'in the future'");
  assert.equal(postedAgo("not a date", now), "");
});

test("sponsored is on only when the admin ticks it", () => {
  const on = feedPostFromBody({ ...base, sponsored: true });
  assert.ok(on.ok && on.value.sponsored === true);
  const off = feedPostFromBody({ ...base, sponsored: "yes" });
  assert.ok(off.ok && off.value.sponsored === false);
  assert.equal(feedPostFromRow({ id: "p", title: "T", published_at: "2026-12-14T00:00:00Z", sponsored: true }).sponsored, true);
});

test("rows → posts: a broken button is dropped, the app only gets what it shows", () => {
  const post = feedPostFromRow({ id: "p1", title: "T", body: "B", image_url: null, button: { label: "Go", action: "launch", target: "/" }, published_at: "2026-11-30T00:00:00Z", removed_at: null });
  assert.equal(post.button, null);
  assert.deepEqual(Object.keys(appFeedPost(post)).sort(), ["body", "button", "id", "imageUrl", "publishedAt", "sponsored", "title"]);
});
