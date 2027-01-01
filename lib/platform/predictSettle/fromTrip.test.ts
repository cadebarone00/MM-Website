import { test } from "node:test";
import assert from "node:assert/strict";
import type { TripRoundScoring } from "../tripScoring.ts";
import { settleFacts } from "./fromTrip.ts";

const S = "2027-01-06T20:00:00Z";
const PAR = Array(18).fill(4);
/** One round's scoring: each player's own entries; `submitted` = their card is in. */
function scoring(round: number, cards: Record<string, { holes: (number | null)[]; submitted?: boolean }>): TripRoundScoring {
  return { roundId: `r${round}`, roundNumber: round,
    groups: [{ id: "g1", groupNumber: 1, lockedAt: null, players: Object.entries(cards).map(([profileId, c]) => ({ profileId, submittedAt: c.submitted === false ? null : S })) }],
    entries: Object.entries(cards).flatMap(([id, c]) => c.holes.flatMap((strokes, i) => strokes === null ? [] : [{ scoredProfileId: id, enteredByProfileId: id, hole: i + 1, strokes }])),
  } as unknown as TripRoundScoring;
}
const names = { p1: "Cam", p2: "Will", p3: "Nick" };
const base = { rounds: 2, finished: [true, false], names, withdrawn: {}, par: [PAR, PAR] };

test("each round's cards by Predict's player id (the display name), in card order", () => {
  const facts = settleFacts({ ...base, scoring: [scoring(1, { p1: { holes: Array(18).fill(4) }, p2: { holes: Array(18).fill(5) } })] });
  assert.equal(facts.rounds.length, 2);
  assert.deepEqual(Object.keys(facts.rounds[0].cards).sort(), ["Cam", "Will"]); // Nick sat out: no card
  assert.deepEqual(facts.rounds[0].cards.Will, Array(18).fill(5));
  assert.deepEqual([facts.rounds[0].finished, facts.rounds[0].par.length], [true, 18]);
  assert.deepEqual([facts.rounds[1].finished, facts.rounds[1].cards], [false, {}]);
});

test("a card with holes missing (ended early) keeps its gaps", () => {
  const nine = [...Array(9).fill(4), ...Array(9).fill(null)];
  const facts = settleFacts({ ...base, scoring: [scoring(1, { p1: { holes: nine }, p2: { holes: Array(18).fill(5) } })] });
  assert.deepEqual(Object.keys(facts.rounds[0].cards).sort(), ["Cam", "Will"]);
  assert.deepEqual(facts.rounds[0].cards.Cam.slice(8, 10), [4, null]);
});

test("a player who withdrew in this round or an earlier one has no card here, even if they kept playing", () => {
  const full = { holes: Array(18).fill(4) };
  const facts = settleFacts({ ...base, finished: [true, true], withdrawn: { p2: 2 }, scoring: [scoring(1, { p1: full, p2: full }), scoring(2, { p1: full, p2: full })] });
  assert.deepEqual(Object.keys(facts.rounds[0].cards).sort(), ["Cam", "Will"]);
  assert.deepEqual(Object.keys(facts.rounds[1].cards), ["Cam"]);
});

test("two players with the same display name: neither gets a card (a bet could not tell them apart)", () => {
  const full = { holes: Array(18).fill(4) };
  const facts = settleFacts({ ...base, names: { p1: "Cam", p2: "Cam", p3: "Nick" }, scoring: [scoring(1, { p1: full, p2: full, p3: full })] });
  assert.deepEqual(Object.keys(facts.rounds[0].cards), ["Nick"]);
});

test("a round whose scores weren't loaded is never 'finished' for the settler; someone with no name is skipped", () => {
  const facts = settleFacts({ ...base, finished: [true, true], scoring: [scoring(1, { p1: { holes: Array(18).fill(4) }, stranger: { holes: Array(18).fill(4) } })] });
  assert.deepEqual(Object.keys(facts.rounds[0].cards), ["Cam"]);
  assert.equal(facts.rounds[1].finished, false); // "finished" was passed, but there is nothing to decide from
});

// Final review (2026-12-30).
test("a round marked finished whose scores still show a seated player's card out (a stale read) is not finished here", () => {
  const facts = settleFacts({ ...base, scoring: [scoring(1, { p1: { holes: Array(18).fill(4) }, p2: { holes: Array(18).fill(5), submitted: false } })] });
  assert.equal(facts.rounds[0].finished, false);
  // A withdrawn player's open card doesn't hold it.
  const wd = settleFacts({ ...base, withdrawn: { p2: 1 }, scoring: [scoring(1, { p1: { holes: Array(18).fill(4) }, p2: { holes: Array(18).fill(5), submitted: false } })] });
  assert.equal(wd.rounds[0].finished, true);
});

test("names two players share are reported, and whether the trip is net", () => {
  const full = { holes: Array(18).fill(4) };
  const facts = settleFacts({ ...base, net: true, names: { p1: "Cam", p2: "Cam", p3: "Nick" }, scoring: [scoring(1, { p1: full, p2: full, p3: full })] });
  assert.deepEqual(facts.ambiguous, ["Cam"]);
  assert.equal(facts.net, true);
  assert.deepEqual(settleFacts({ ...base, scoring: [] }).ambiguous, []);
});
