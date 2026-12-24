import { test } from "node:test";
import assert from "node:assert/strict";
import { activityLine, activityLineAll, canEngage, effectiveSetting, isMissingColumn, isReactionTarget, latestReactions, REACTIONS, settingChoices, summarize, summaryDue, topReactions, withRoundSwitch, type SummaryFacts } from "./liveRoundEngagement.ts";

const facts = (over: Partial<{ viewerId: string; visibility: "public" | "private"; friends: boolean; blocked: boolean }> = {}) =>
  ({ viewerId: "v", playerId: "p", visibility: "public" as const, friends: false, blocked: false, ...over });

test("a database without the comment-moment columns is told apart from a real failure", () => {
  assert.equal(isMissingColumn({ code: "42703" }), true);
  assert.equal(isMissingColumn({ code: "PGRST204" }), true);
  assert.equal(isMissingColumn({ code: "23505" }), false);
  assert.equal(isMissingColumn(null), false);
});

test("setting: Public starts Everyone, Private starts Friends only and never Everyone", () => {
  assert.equal(effectiveSetting(null, "public"), "everyone");
  assert.equal(effectiveSetting(null, "private"), "friends");
  assert.equal(effectiveSetting("everyone", "private"), "friends");
  assert.equal(effectiveSetting("friends", "public"), "friends");
  assert.equal(effectiveSetting("off", "public"), "everyone"); // on / off moved to the round (owner 2026-12-07)
  assert.equal(effectiveSetting("junk", "public"), "everyone");
  assert.deepEqual(settingChoices("public"), ["everyone", "friends"]);
  assert.deepEqual(settingChoices("private"), ["friends"]);
  assert.equal(withRoundSwitch("everyone", false), "off");
  assert.equal(withRoundSwitch("friends", true), "friends");
});

test("who may react / comment (each row of the spec)", () => {
  assert.equal(canEngage(facts(), "everyone"), true);                                  // Public, stranger, Everyone
  assert.equal(canEngage(facts(), "friends"), false);                                  // Public, stranger, Friends only
  assert.equal(canEngage(facts({ friends: true }), "friends"), true);                  // friend
  assert.equal(canEngage(facts({ friends: true }), "off"), false);                     // Off
  assert.equal(canEngage(facts({ visibility: "private" }), "everyone"), false);        // can't even watch
  assert.equal(canEngage(facts({ visibility: "private", friends: true }), "friends"), true);
  assert.equal(canEngage(facts({ friends: true, blocked: true }), "everyone"), false); // blocked
  assert.equal(canEngage(facts({ viewerId: "p" }), "off"), true);                      // the golfer sees their own
});

test("targets: the scorecard or a stat row only", () => {
  assert.equal(isReactionTarget("card"), true);
  assert.equal(isReactionTarget("stat:par4"), true);
  assert.equal(isReactionTarget("stat:"), false);
  assert.equal(isReactionTarget("stat:a b"), false);
  assert.equal(isReactionTarget("hole:7"), false);
});

test("summarize + topReactions: counts, my pick, most used first", () => {
  const out = summarize([{ target: "card", reactor: "a", emoji: "🔥" }, { target: "card", reactor: "b", emoji: "🔥" }, { target: "card", reactor: "v", emoji: "😬" },
    { target: "stat:par4", reactor: "a", emoji: "👏" }, { target: "card", reactor: "c", emoji: "💩" }], "v");
  assert.deepEqual(out.card, { counts: { "🔥": 2, "😬": 1 }, total: 3, mine: "😬" });
  assert.deepEqual(topReactions(out.card), ["🔥", "😬"]);
  assert.equal(out["stat:par4"].total, 1);
  assert.deepEqual(topReactions(undefined), []);
});

test("summary timing: quiet 10 min, 45 min apart, max 3, final wrap-up", () => {
  const m = 60_000;
  const base: SummaryFacts = { finished: false, now: 100 * m, newComments: 1, newReactions: 0, lastActivityAt: 85 * m, sentDuring: 0, lastSentAt: null, finalSent: false };
  assert.equal(summaryDue(base), "during");
  assert.equal(summaryDue({ ...base, lastActivityAt: 95 * m }), null);                    // still busy (5 min ago)
  assert.equal(summaryDue({ ...base, newComments: 0, newReactions: 2 }), null);           // not enough yet
  assert.equal(summaryDue({ ...base, newComments: 0, newReactions: 3 }), "during");
  assert.equal(summaryDue({ ...base, lastSentAt: 70 * m }), null);                        // 30 min since the last
  assert.equal(summaryDue({ ...base, lastSentAt: 50 * m }), "during");                    // 50 min
  assert.equal(summaryDue({ ...base, sentDuring: 3 }), null);                             // max 3
  assert.equal(summaryDue({ ...base, finished: true, lastActivityAt: 99 * m }), "final"); // after the round, no quiet wait
  assert.equal(summaryDue({ ...base, finished: true, finalSent: true }), null);
  assert.equal(summaryDue({ ...base, finished: true, newComments: 0 }), null);
});

test("summary with follows, likes and sends (Part 3, 2026-12-24)", () => {
  const m = 60_000, h = 60 * m;
  const base: SummaryFacts = { finished: false, now: 100 * m, newComments: 0, newReactions: 0, lastActivityAt: 85 * m, sentDuring: 0, lastSentAt: null, finalSent: false };
  assert.equal(summaryDue({ ...base, newFollows: 1 }), "during");
  assert.equal(summaryDue({ ...base, newLikes: 2 }), null);
  assert.equal(summaryDue({ ...base, newLikes: 3 }), "during");
  assert.equal(summaryDue({ ...base, newSends: 1 }), "during");
  // Followed before a trip round starts: nothing until it's live.
  assert.equal(summaryDue({ ...base, newFollows: 4, upcoming: true }), null);
  assert.equal(summaryDue({ ...base, finished: true, newFollows: 4, upcoming: true }), null);
  // After the wrap-up: at most once a day, after it's gone quiet, for new likes / sends / comments.
  const after: SummaryFacts = { ...base, finished: true, finalSent: true, now: 50 * h, lastSentAt: 20 * h, lastActivityAt: 49 * h, newLikes: 2 };
  assert.equal(summaryDue(after), "later");
  assert.equal(summaryDue({ ...after, lastSentAt: 30 * h }), null);           // 20 h since the last update
  assert.equal(summaryDue({ ...after, lastActivityAt: 50 * h - 5 * m }), null); // still busy
  assert.equal(summaryDue({ ...after, newLikes: 0, newFollows: 3 }), null);   // follows end with the round
  assert.equal(summaryDue({ ...after, newLikes: 0 }), null);
});

test("activityLine with everything", () => {
  assert.equal(activityLineAll({ follows: 8, likes: 12, comments: 4, reactions: 0, sends: 3 }), "8 new followers, 12 likes, 4 comments and sent to 3 people");
  assert.equal(activityLineAll({ follows: 1, likes: 1, comments: 0, reactions: 0, sends: 1 }), "1 new follower, 1 like and sent to 1 person");
  assert.equal(activityLineAll({ follows: 0, likes: 0, comments: 2, reactions: 5, sends: 0 }), "5 reactions and 2 comments");
});

test("activityLine", () => {
  assert.equal(activityLine(12, 4), "12 reactions and 4 comments");
  assert.equal(activityLine(1, 0), "1 reaction");
  assert.equal(activityLine(0, 1), "1 comment");
});


test("live and saved reaction history keeps the newest choice per person and target", () => {
  const rows = [
    { target: "card", reactor: "a", emoji: REACTIONS[0], created_at: "2026-12-10T10:00:00Z" },
    { target: "card", reactor: "a", emoji: REACTIONS[1], created_at: "2026-12-10T11:00:00Z" },
    { target: "stat:par4", reactor: "a", emoji: REACTIONS[0], created_at: "2026-12-10T09:00:00Z" },
    { target: "card", reactor: "b", emoji: REACTIONS[0], created_at: "2026-12-10T09:00:00Z" },
  ];
  const merged = latestReactions(rows);
  assert.equal(merged.length, 3);
  assert.equal(merged.find(r => r.target === "card" && r.reactor === "a")?.emoji, REACTIONS[1]);
  assert.equal(summarize(merged, "a").card.total, 2);
});
