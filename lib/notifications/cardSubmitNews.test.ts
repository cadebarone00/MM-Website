import { test } from "node:test";
import assert from "node:assert/strict";
import { cardSubmitNews, groupPlayers, type SeatRow } from "./cardSubmitNews.ts";

const S = "2027-01-06T20:00:00Z";
const row = (group: string, id: string, submitted: boolean): SeatRow => ({ group_id: group, profile_id: id, submitted_at: submitted ? S : null });
/** The rule the push used before (every seat row submitted), to show where the two differ. */
const oldRoundDone = (rows: SeatRow[]) => rows.length > 0 && rows.every((r) => r.submitted_at);

test("everyone in: group and round done, nobody waiting", () => {
  const rows = [row("g1", "a", true), row("g1", "b", true), row("g2", "c", true)];
  assert.deepEqual(cardSubmitNews(rows, {}, 1, "g1", "a"), { waiting: [], groupDone: true, roundDone: true });
});

test("one card out in my group: they are waited on", () => {
  const rows = [row("g1", "a", true), row("g1", "b", false), row("g2", "c", true)];
  assert.deepEqual(cardSubmitNews(rows, {}, 1, "g1", "a"), { waiting: ["b"], groupDone: false, roundDone: false });
});

test("one card out in another group: my group is done, the round is not", () => {
  const rows = [row("g1", "a", true), row("g1", "b", true), row("g2", "c", false)];
  assert.deepEqual(cardSubmitNews(rows, {}, 1, "g1", "a"), { waiting: [], groupDone: true, roundDone: false });
});

test("a player who withdrew in this round with their card out is not waited on (the old rule waited forever)", () => {
  const rows = [row("g1", "a", true), row("g1", "b", false), row("g2", "c", true)];
  assert.equal(oldRoundDone(rows), false);
  assert.deepEqual(cardSubmitNews(rows, { b: 1 }, 1, "g1", "a"), { waiting: [], groupDone: true, roundDone: true });
});

test("a player who withdrew in an earlier round, still seated with a card out, is not waited on", () => {
  const rows = [row("g1", "a", true), row("g1", "b", false)];
  assert.deepEqual(cardSubmitNews(rows, { b: 1 }, 2, "g1", "a"), { waiting: [], groupDone: true, roundDone: true });
});

test("a withdrawal in a later round: still waited on in this one", () => {
  const rows = [row("g1", "a", true), row("g1", "b", false)];
  assert.deepEqual(cardSubmitNews(rows, { b: 3 }, 2, "g1", "a"), { waiting: ["b"], groupDone: false, roundDone: false });
});

test("the submitting golfer is withdrawn and still playing: nobody is told to wait for them", () => {
  const rows = [row("g1", "a", true), row("g1", "b", true)];
  assert.deepEqual(cardSubmitNews(rows, { a: 1 }, 1, "g1", "a"), { waiting: [], groupDone: true, roundDone: true });
  const stillOut = [row("g1", "a", true), row("g1", "b", false)];
  assert.deepEqual(cardSubmitNews(stillOut, { a: 1 }, 1, "g1", "a"), { waiting: ["b"], groupDone: false, roundDone: false });
});

test("a group whose every player is withdrawn is not 'done'", () => {
  const rows = [row("g1", "a", false), row("g2", "c", true)];
  const news = cardSubmitNews(rows, { a: 1 }, 1, "g1", "a");
  assert.equal(news.groupDone, false);
  assert.equal(news.roundDone, true);
});

test("no rows: nothing is done", () => {
  assert.deepEqual(cardSubmitNews([], {}, 1, "g1", "a"), { waiting: [], groupDone: false, roundDone: false });
});

test("the golfer who just submitted is never in their own waiting list, even before their row shows it", () => {
  const rows = [row("g1", "a", false), row("g1", "b", false)];
  assert.deepEqual(cardSubmitNews(rows, {}, 1, "g1", "a").waiting, ["b"]);
});

test("groupPlayers: who hears 'Your group is done' is the group minus anyone out of the competition", () => {
  const rows = [row("g1", "a", true), row("g1", "b", false), row("g2", "c", true)];
  assert.deepEqual(groupPlayers(rows, {}, 1, "g1"), ["a", "b"]);
  assert.deepEqual(groupPlayers(rows, { b: 1 }, 1, "g1"), ["a"]);
  assert.deepEqual(groupPlayers(rows, { b: 2 }, 1, "g1"), ["a", "b"]);
});
