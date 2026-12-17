import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allTopicsOn, BACKFILL_SOURCE, contactBody, EMAIL_TOPICS, matchTopics, OPT_IN_WORDING, optInSource, readOptIn, topicBody } from "./emailList.ts";

// Email list with topics (owner 2026-12-17): only a clear yes joins the list, and Resend gets the right shapes.

test("only a real true is a yes", () => {
  assert.equal(readOptIn(true), true);
  for (const value of [false, "true", 1, "on", null, undefined, {}]) assert.equal(readOptIn(value), false);
});

test("optInSource keeps the page path only (no query string), 'website' when unknown", () => {
  assert.equal(optInSource("https://www.balatagolfapp.com/about?utm_source=ig&email=x@y.com"), "website:/about");
  assert.equal(optInSource("https://www.balatagolfapp.com/"), "website:/");
  assert.equal(optInSource(null), "website");
  assert.equal(optInSource("not a url"), "website");
});

test("4 topics, names and descriptions within Resend's limits", () => {
  assert.equal(EMAIL_TOPICS.length, 4);
  for (const topic of EMAIL_TOPICS) { assert.ok(topic.name.length <= 50); assert.ok(topic.description.length <= 200); }
  assert.deepEqual(topicBody(EMAIL_TOPICS[0]), { name: "Launch & big news", description: "The Balata app launch and major announcements.", default_subscription: "opt_out", visibility: "public" });
});

test("matchTopics finds our topic IDs by name and lists missing ones", () => {
  const { ids, missing } = matchTopics({ object: "list", data: [{ id: "t1", name: "New features" }, { id: "t2", name: "Something else" }, { name: "no id" }] });
  assert.equal(ids["New features"], "t1");
  assert.deepEqual(missing, ["Launch & big news", "Golf games & tips", "Events"]);
  assert.throws(() => matchTopics({ error: "unauthorized" }));
});

test("contact body: subscribed, every topic opted in", () => {
  assert.deepEqual(contactBody("a@b.com", ["t1", "t2"]), { email: "a@b.com", unsubscribed: false, topics: [{ id: "t1", subscription: "opt_in" }, { id: "t2", subscription: "opt_in" }] });
  assert.deepEqual(allTopicsOn([]), []);
});

test("the SQL backfill uses the same source words as the code, and the checkbox wording mentions unsubscribing", () => {
  const sql = readFileSync(new URL("../../supabase/launch_interest_marketing.sql", import.meta.url), "utf8");
  assert.ok(sql.includes(`'${BACKFILL_SOURCE}'`));
  assert.ok(sql.includes("where opt_in_source is null"));
  assert.match(OPT_IN_WORDING, /Unsubscribe anytime/);
});
