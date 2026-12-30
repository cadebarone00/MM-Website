/**
 * Stats truth, step 2 (docs/superpowers/specs/2026-12-30-stats-truth-design.md): past Maroon Masters cards as the answer
 * key. READ-ONLY: reads lib/data/scorecards-2024.ts and -2026.ts (the old website's copy of the trip spreadsheets), runs
 * every card through the Stats truth and through today's calculators, and prints every number that differs.
 * Run: npx tsx scripts/stats-replay.ts            (add --all to list every difference, not the first 12 per check)
 */
import { scorecards2024 } from "../lib/data/scorecards-2024.ts";
import { scorecards2026 } from "../lib/data/scorecards-2026.ts";
import type { PlayerScorecard, RoundScorecard } from "../lib/data/types.ts";
import { roundStats } from "../lib/profile/roundStats.ts";
import { buildPlayerRound, type PlayerRound } from "../lib/platform/playerRounds.ts";
import { oneDecimal, statsFor, wholePercent } from "../lib/platform/stats/count.ts";
import { puttsFit, readHole } from "../lib/platform/stats/hole.ts";
import type { StatCard } from "../lib/platform/stats/types.ts";
import { fixHole } from "../lib/platform/tripRecords/fixCard.ts";
import { tripStats } from "../lib/platform/tripStats.ts";

const ALL = process.argv.includes("--all");
const played = (round: RoundScorecard) => round.holes.filter((h) => Number.isInteger(h.score) && h.score >= 1);
const fairwayOf = (fir: number | "X") => fir === "X" ? null : fir === 1 ? "center" : "right";
const greenOf = (gir: number) => gir === 1 ? "center" : "right";

interface Line { check: string; where: string; detail: string }
const lines: Line[] = [];
const say = (check: string, where: string, detail: string) => lines.push({ check, where, detail });

function replay(year: number, cards: PlayerScorecard[]) {
  const trip = `mm-${year}`;
  let rounds = 0, holes = 0;
  const byPlayer = new Map<string, { truth: StatCard[]; saved: PlayerRound[] }>();
  for (const player of cards) for (const round of player.rounds) {
    const own = played(round);
    if (!own.length) continue;
    rounds++; holes += own.length;
    const where = `${year} R${round.round} ${player.player}`;
    const size = own.length <= 9 ? 9 : 18;

    // The Stats truth.
    const truthCard: StatCard = { id: `${trip}:${round.round}:${player.player}`, who: player.player, source: "imported", trip, round: round.round, date: null, size, submitted: true,
      holes: own.map((h) => readHole({ n: h.hole, par: h.par, strokes: h.score, putts: h.putts, fairway: fairwayOf(h.fir), green: h.gir === 1 })) };
    const truth = statsFor([truthCard]);

    // 1. The spreadsheet's own round totals against its own holes.
    const sumScore = own.reduce((a, h) => a + h.score, 0), sumPutts = own.reduce((a, h) => a + (h.putts ?? 0), 0);
    const girHit = own.filter((h) => h.gir === 1).length, firHit = own.filter((h) => h.fir === 1).length, firOf = own.filter((h) => h.fir !== "X").length;
    if (sumScore !== round.total) say("1 sheet total vs its holes", where, `holes add to ${sumScore}, sheet says ${round.total}`);
    if (sumPutts !== round.putts) say("1 sheet total vs its holes", where, `putts add to ${sumPutts}, sheet says ${round.putts}`);
    if (girHit !== round.girHit) say("1 sheet total vs its holes", where, `greens hit add to ${girHit}, sheet says ${round.girHit}`);
    if (firHit !== round.firHit || firOf !== round.firTotal) say("1 sheet total vs its holes", where, `fairways ${firHit} of ${firOf}, sheet says ${round.firHit} of ${round.firTotal}`);
    const par3Fairway = own.filter((h) => h.par <= 3 && h.fir !== "X").length, longNoFairway = own.filter((h) => h.par >= 4 && h.fir === "X").length;
    if (par3Fairway) say("1 sheet total vs its holes", where, `${par3Fairway} par 3(s) carry a fairway mark`);
    if (longNoFairway) say("1 sheet total vs its holes", where, `${longNoFairway} par 4/5 hole(s) have no fairway mark`);

    // 2. Putts that do not fit the score (S2): Records change them today; the truth leaves them out.
    for (const h of own) if (h.putts != null && !puttsFit(h.score, h.putts)) say("2 putts do not fit the score", where, `hole ${h.hole}: score ${h.score}, putts ${h.putts}`);

    // 3. Greens (S1): Records work the green out from score and putts; the truth is the ticked box.
    let recordsGreens = 0; const flipped: string[] = [];
    for (const h of own) {
      const rec = fixHole({ n: h.hole, par: h.par, strokes: h.score, putts: h.putts, fairway: null, green: h.gir === 1 }, () => {});
      if (rec.gir) recordsGreens++;
      if (rec.gir !== (h.gir === 1)) flipped.push(`${h.hole} (${h.gir === 1 ? "ticked hit" : "ticked miss"}, score ${h.score} par ${h.par} putts ${h.putts})`);
    }
    if (flipped.length) say("3 greens: Records vs the ticked box", where, `Records ${recordsGreens}, ticked ${truth.greens?.hit ?? 0}; holes ${flipped.join("; ")}`);

    // 4. Birdies (S3): exactly birdies (Profile, Recap) vs birdie or better (truth, Records, Predict).
    if (truth.mix.eagles) say("4 birdies: exact vs or better", where, `Profile / Recap ${truth.mix.birdies}, truth ${truth.birdiesOrBetter} (${truth.mix.eagles} eagle or better)`);

    const bucket = byPlayer.get(player.player) ?? { truth: [], saved: [] };
    bucket.truth.push(truthCard);
    try {
      bucket.saved.push(buildPlayerRound({ id: truthCard.id, profileId: player.player, source: "trip", tripId: trip, tripRoundId: `r${round.round}`, datePlayed: `${year}-01-0${Math.min(round.round, 9)}`,
        course: { ref: null, name: round.course, place: "" }, tee: null, holesPlayed: size, format: round.format ?? "Stroke play", enteredBy: "player",
        holes: own.map((h) => ({ number: h.hole, par: h.par, strokes: h.score, putts: h.putts ?? null, fairway: fairwayOf(h.fir), green: greenOf(h.gir) })) }));
    } catch (error) { say("0 could not build the round for the old calculators", where, (error as Error).message); }
    byPlayer.set(player.player, bucket);
  }

  // 5. Whole-trip numbers per player: Trip Stats tab, Profile and the truth, shown the way each screen rounds them.
  for (const [player, { truth: cardsOf, saved }] of byPlayer) {
    const where = `${year} trip ${player}`;
    const truth = statsFor(cardsOf), tab = tripStats(saved, trip).players[0], profile = roundStats(saved);
    const t = { avg: oneDecimal(truth.scoringAvg), putts: oneDecimal(truth.putts?.perRound ?? null), fwy: truth.fairways ? wholePercent(truth.fairways.hit, truth.fairways.holes) : null, gir: truth.greens ? wholePercent(truth.greens.hit, truth.greens.holes) : null };
    if (tab && (tab.scoringAvg !== t.avg || tab.puttsAvg !== t.putts || tab.fairwayPct !== t.fwy || tab.greenPct !== t.gir))
      say("5 trip totals: Trip Stats tab vs truth", where, `tab avg ${tab.scoringAvg} putts ${tab.puttsAvg} fwy ${tab.fairwayPct}% gir ${tab.greenPct}%; truth avg ${t.avg} putts ${t.putts} fwy ${t.fwy}% gir ${t.gir}%`);
    if (profile?.putting && profile.putting.perRound !== t.putts) say("6 putts per round: Profile vs truth", where, `Profile ${profile.putting.perRound}, truth ${t.putts}`);
    if (profile?.average18 != null && profile.average18 !== t.avg) say("7 scoring average: Profile vs truth", where, `Profile ${profile.average18}, truth ${t.avg}`);
    if (profile?.approach && profile.approach.girPct !== t.gir) say("8 greens %: Profile vs truth", where, `Profile ${profile.approach.girPct}%, truth ${t.gir}%`);
    if (profile?.driving && profile.driving.fairwayPct !== t.fwy) say("9 fairways %: Profile vs truth", where, `Profile ${profile.driving.fairwayPct}%, truth ${t.fwy}%`);
    for (const note of truth.leftOut) say("0 card left out by the truth", where, `${note.card}: ${note.detail}`);
  }
  console.log(`${year}: ${cards.length} players, ${rounds} cards, ${holes} holes read`);
}

replay(2024, scorecards2024);
replay(2026, scorecards2026);

const checks = [...new Set(lines.map((l) => l.check))].sort();
console.log(`\n${lines.length} differences in ${checks.length} checks\n`);
for (const check of checks) {
  const these = lines.filter((l) => l.check === check);
  console.log(`== ${check}: ${these.length}`);
  for (const line of ALL ? these : these.slice(0, 12)) console.log(`   ${line.where}: ${line.detail}`);
  if (!ALL && these.length > 12) console.log(`   ... and ${these.length - 12} more (run with --all)`);
}
