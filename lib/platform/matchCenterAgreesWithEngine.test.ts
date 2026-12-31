import { test } from "node:test";
import assert from "node:assert/strict";
import { matchCard, withHoleStandings } from "./matchCenter.ts";
import type { GolfMatchPairing, GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { matchResult } from "./tripResults/matches.ts";
import { card, rules } from "./tripResults/fixtures.test-helpers.ts";
import type { RoundFormat } from "./tripResults/types.ts";

/**
 * PROOF (review 2026-12-31): the Golf tab's hole-by-hole card (`matchCard`) and the trip results engine (`matchResult`)
 * give the same answer for the Maroon Masters' matches: Singles, Fourball and Alternate Shot, gross match play, hole 1,
 * no Nassau. Thousands of random matches at every stage, including ragged ones (one partner a hole ahead, a hole
 * skipped, nobody started). The owner's rule: scores produce ONE truth and a screen only shows it.
 */
const PAR = [4, 4, 5, 3, 4, 5, 3, 4, 4, 4, 3, 4, 4, 4, 5, 4, 3, 5];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

type Format = "Singles" | "Fourball" | "Alternate Shot";
function randomMatch(seed: number, format: Format) {
  const r = rng(seed);
  const a = format === "Singles" ? ["a1"] : ["a1", "a2"], b = format === "Singles" ? ["b1"] : ["b1", "b2"];
  const score = (h: number) => Math.max(1, PAR[h] + Math.floor(r() * 5) - 1);
  // How far the match has got: anywhere from not started to all 18.
  const reached = r() < 0.3 ? 19 : Math.floor(r() * 19); // 19 = everyone is in, whatever the hole-behind wobble below
  const holes: Record<string, (number | null)[]> = {};
  const fill = (id: string, through: number) => { holes[id] = PAR.map((_, h) => (h < through ? score(h) : null)); };
  for (const side of [a, b]) {
    if (format === "Alternate Shot") {
      // One ball a side: the server saves the same number for both partners (supabase/golf_trip_shared_ball.sql).
      const through = Math.max(0, reached - (r() < 0.3 ? 1 : 0));
      fill(side[0], through);
      holes[side[1]] = [...holes[side[0]]];
    } else for (const id of side) {
      // Each player on their own phone: often a hole behind or ahead of the others.
      fill(id, Math.min(18, Math.max(0, reached + Math.floor(r() * 3) - 1)));
      // Now and then a hole skipped in the middle of what they have entered.
      if (r() < 0.08) { const gap = Math.floor(r() * 18); holes[id][gap] = null; }
    }
  }
  return { a, b, holes };
}

/** The Golf tab's data for this match, the way a real trip's is built (names are the ids; `engine` marks a real trip). */
function previewOf(a: string[], b: string[], holes: Record<string, (number | null)[]>): { match: GolfMatchPreview; pairing: GolfMatchPairing } {
  const golfer = (name: string) => ({ name, hcp: 0, thru: "", score: "", teeTime: "", course: "" });
  const side = (ids: string[]) => ({ golfers: ids.map(golfer) });
  const pairing = { round: 1, left: side(a), right: side(b), gross: null, net: null } as unknown as GolfMatchPairing;
  const leaderboard = [...a, ...b].map((id, i) => ({ position: `${i + 1}`, golfer: golfer(id), thru: "", total: "", holes: holes[id] }));
  const match = { round: 1, par: PAR, engine: true, scoring: "Gross", handicap: false, matches: [pairing], leaderboard } as unknown as GolfMatchPreview;
  return { match, pairing };
}

for (const format of ["Singles", "Fourball", "Alternate Shot"] as const) {
  test(`${format}: the Golf tab's card and the results engine agree on 4,000 random matches at every stage`, () => {
    let live = 0, final = 0, notStarted = 0;
    for (let seed = 1; seed <= 4000; seed++) {
      const { a, b, holes } = randomMatch(seed * 31 + format.length, format);
      const engine = matchResult({ rules: rules({ format: format as RoundFormat, par: PAR }), index: 0, a, b, scoring: card(1, holes), mode: "gross", strokes: null });
      const { match, pairing } = previewOf(a, b, holes);
      const shown = matchCard(match, pairing, false);
      const where = `${format} seed ${seed}: ${JSON.stringify(holes)}`;

      assert.equal(shown.played, engine.thru, `holes counted. ${where}`);
      const lead = shown.standing === null ? 0 : shown.standing.leader === "left" ? shown.standing.up : shown.standing.leader === "right" ? -shown.standing.up : 0;
      assert.equal(lead, engine.lead, `who is up, and by how many. ${where}`);
      assert.equal(shown.finished, engine.finished, `is it over. ${where}`);
      if (engine.finished) assert.equal(shown.result, engine.text, `the result's words. ${where}`);
      // Hole by hole: the same holes counted, won by the same side, with the same running lead.
      shown.holes.forEach((hole, h) => {
        const e = engine.holes[h];
        const won = hole.winner === null ? null : hole.winner === "left" ? 1 : hole.winner === "right" ? -1 : 0;
        assert.equal(won, e.won, `hole ${h + 1} winner. ${where}`);
        assert.equal(hole.lead, e.lead, `hole ${h + 1} running lead. ${where}`);
      });
      if (engine.thru === 0) notStarted++; else if (engine.finished) final++; else live++;
    }
    // The run really covered every stage.
    assert.ok(live > 500 && final > 500 && notStarted > 50, `${format}: live ${live}, final ${final}, not started ${notStarted}`);
  });
}

test("on a real trip the match list shows the engine's answer untouched, never one worked out again", () => {
  // Fourball, hole 1: A1 has a 3, A2 hasn't entered; both B players have a 4. The engine waits for A2.
  const holes = { a1: [3, ...Array(17).fill(null)], a2: Array(18).fill(null), b1: [4, ...Array(17).fill(null)], b2: [4, ...Array(17).fill(null)] };
  const { match, pairing } = previewOf(["a1", "a2"], ["b1", "b2"], holes);
  // What the engine handed the screen: not started yet.
  const fromEngine = { ...match, matches: [{ ...pairing, gross: null, net: null }] };
  assert.deepEqual(withHoleStandings(fromEngine), fromEngine, "an engine preview comes back exactly as it went in");
  assert.equal(matchCard(fromEngine, fromEngine.matches[0], false).played, 0, "and the card waits for the partner too");
  // Ended early by the organizer: the engine's result stays, even though the holes alone say the match is still live.
  const ended = { ...match, matches: [{ ...pairing, gross: { leader: "left" as const, up: 1 }, result: "1 UP" }] };
  assert.equal(withHoleStandings(ended).matches[0].result, "1 UP");
  // Anything that is NOT an engine preview (a simulator, an imported trip's own data) is worked out as before.
  const { engine: _engine, ...plain } = match;
  assert.equal(matchCard(plain as GolfMatchPreview, pairing, false).played, 1, "one partner's score is enough there, as before");
});
