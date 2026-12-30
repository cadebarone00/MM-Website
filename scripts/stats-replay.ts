/**
 * Stats truth, step 2 (docs/superpowers/specs/2026-12-30-stats-truth-design.md): past trips as the answer key.
 * READ-ONLY. Reads the trips imported through Balata (golf_trip_imported_results, the one truth for past years, owner
 * 2026-12-30), runs every card through the Stats truth and through today's Records reading, and prints every number
 * that differs. It never writes.
 * Run: npx tsx --env-file=.env scripts/stats-replay.ts          (add --all to list every difference)
 */
import { createClient } from "@supabase/supabase-js";
import { importedTripFromJson, ownBall, type ImportedTrip } from "../lib/platform/pastTripModel.ts";
import { statsFor } from "../lib/platform/stats/count.ts";
import { puttsFit, readHole } from "../lib/platform/stats/hole.ts";
import type { StatCard } from "../lib/platform/stats/types.ts";
import { importedRecTrip } from "../lib/platform/tripRecords/fromImported.ts";
import type { Fix } from "../lib/platform/tripRecords/types.ts";

const ALL = process.argv.includes("--all");
interface Line { check: string; where: string; detail: string }
const lines: Line[] = [];
const say = (check: string, where: string, detail: string) => lines.push({ check, where, detail });
/** Holes with both a ticked green and putts: how often "score minus putts" disagrees with the ticked box, each way. */
const greens = { holes: 0, tickedHitMathMiss: 0, tickedMissMathHit: 0 };

function replay(id: string, label: string, trip: ImportedTrip) {
  const nameOf = (spot: string) => trip.players.find((p) => p.id === spot)?.name ?? spot;
  const fixes: Fix[] = [];
  const records = importedRecTrip(id, trip, {}, fixes); // today's Records reading of the same trip
  let cards = 0, holes = 0;
  console.log(`\n${label}: ${trip.players.length} players, rounds: ${[...trip.rounds].sort((a, b) => a.number - b.number).map((r) => `R${r.number} ${r.course} (${r.format}${r.holes === 9 ? ", 9 holes" : ""}${r.stats === false ? ", stats off" : ""}${r.holePars ? "" : ", NO PARS"})`).join("; ")}`);
  for (const score of trip.scores) {
    const r = trip.rounds.find((x) => x.number === score.round);
    if (!r || !ownBall(r.format) || !score.holes) continue;
    const size = r.holes === 9 ? 9 : 18, where = `${label} R${r.number} ${nameOf(score.player)}`, on = r.stats !== false;
    const raw = Array.from({ length: size }, (_, h) => ({ n: h + 1, par: r.holePars?.[h] ?? null, strokes: score.holes?.[h] ?? null,
      putts: on ? score.putts?.[h] ?? null : null, fairway: on ? score.fairway?.[h] ?? null : null, green: on ? score.green?.[h] ?? null : null }));
    if (!raw.some((h) => h.strokes !== null)) continue;
    cards++; holes += raw.filter((h) => h.strokes !== null).length;
    const card: StatCard = { id: `${id}:${r.number}:${score.player}`, who: nameOf(score.player), source: "imported", trip: id, round: r.number, date: r.date, size, submitted: true, holes: raw.map((h) => readHole(h)) };
    const truth = statsFor([card]);

    for (const note of truth.leftOut) say("0 card left out by the truth", where, note.detail);
    for (const h of raw) {
      if (h.strokes !== null && h.putts !== null && !puttsFit(h.strokes, h.putts)) say("1 putts do not fit the score", where, `hole ${h.n} (par ${h.par}): score ${h.strokes}, putts ${h.putts}`);
      if (h.strokes !== null && h.par !== null && h.par <= 3 && h.fairway !== null) say("2 fairway mark on a par 3", where, `hole ${h.n}`);
    }
    const long = raw.filter((h) => h.strokes !== null && h.par !== null && h.par >= 4), unmarked = long.filter((h) => h.fairway === null);
    if (on && unmarked.length && unmarked.length < long.length) say("3 par 4/5 holes with no fairway mark (others on the card have one)", where, `holes ${unmarked.map((h) => h.n).join(", ")}`);

    const rec = records.cards.find((c) => c.round === r.number && c.id.endsWith(`:name:${nameOf(score.player).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}`))
      ?? records.cards.find((c) => c.round === r.number && records.names[c.who] === nameOf(score.player));
    if (!rec) { if (r.format !== "Stableford") say("0 card Records leave out", where, fixes.find((f) => f.round === r.number && f.who === nameOf(score.player) && f.rule === "left-out")?.from ?? "not found"); continue; }
    const recGreens = rec.holes.filter((h) => h.gir).length, recPutts = rec.holes.reduce((a, h) => a + (h.putts ?? 0), 0);
    rec.holes.forEach((h, i) => { const ticked = card.holes[i].gir; if (ticked === null || h.gir === null) return; greens.holes++; if (ticked && !h.gir) greens.tickedHitMathMiss++; if (!ticked && h.gir) greens.tickedMissMathHit++; });
    if (truth.greens && recGreens !== truth.greens.hit) {
      const flipped = rec.holes.filter((h, i) => card.holes[i].gir !== null && h.gir !== card.holes[i].gir).map((h) => h.n);
      say("4 greens: Records vs the ticked box", where, `Records ${recGreens}, ticked ${truth.greens.hit} (holes ${flipped.join(", ")})`);
    } else if (truth.greens && rec.holes.some((h, i) => card.holes[i].gir !== null && h.gir !== card.holes[i].gir))
      say("4 greens: Records vs the ticked box", where, `same count ${recGreens}, different holes (${rec.holes.filter((h, i) => h.gir !== card.holes[i].gir).map((h) => h.n).join(", ")})`);
    if (truth.putts && recPutts !== truth.putts.total) say("5 putts: Records vs the truth", where, `Records ${recPutts}, truth ${truth.putts.total}`);
    if (truth.mix.eagles) say("6 birdies: exact vs or better", where, `exactly birdies ${truth.mix.birdies}, birdie or better ${truth.birdiesOrBetter}`);
  }
  for (const fix of fixes.filter((f) => f.rule === "website-fills-gap").slice(0, 1)) say("7 Records fill putts from the old website", `${label} R${fix.round} ${fix.who}`, "putts for this card are hard-coded in tripRecords/fromImported.ts (WEBSITE_PUTTS)");
  console.log(`   ${cards} own-ball cards, ${holes} holes read`);
}

async function main() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Run with --env-file=.env (needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).");
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const saved = await db.from("golf_trip_imported_results").select("golf_trip_id, results");
  if (saved.error) throw new Error(saved.error.message);
  const rows = saved.data as { golf_trip_id: string; results: unknown }[];
  const named = await db.from("golf_trips").select("id, name, start_date").in("id", rows.map((r) => r.golf_trip_id));
  if (named.error) throw new Error(named.error.message);
  const info = new Map((named.data as { id: string; name: string; start_date: string }[]).map((t) => [t.id, t]));
  console.log(`${rows.length} imported trips found`);
  for (const row of rows.sort((a, b) => (info.get(a.golf_trip_id)?.start_date ?? "").localeCompare(info.get(b.golf_trip_id)?.start_date ?? ""))) {
    const trip = importedTripFromJson(row.results), t = info.get(row.golf_trip_id);
    const label = `${t?.start_date.slice(0, 4) ?? "?"} "${t?.name ?? row.golf_trip_id}"`;
    if (!trip) { console.log(`\n${label}: could not be read`); continue; }
    replay(row.golf_trip_id, label, trip);
  }
  const checks = [...new Set(lines.map((l) => l.check))].sort();
  console.log(`\nGreens: ${greens.holes} holes have a ticked green and putts. Ticked HIT but score minus putts says miss: ${greens.tickedHitMathMiss}. Ticked MISS but score minus putts says hit: ${greens.tickedMissMathHit}.`);
  console.log(`\n${lines.length} differences in ${checks.length} checks\n`);
  for (const check of checks) {
    const these = lines.filter((l) => l.check === check);
    console.log(`== ${check}: ${these.length}`);
    for (const line of ALL ? these : these.slice(0, 12)) console.log(`   ${line.where}: ${line.detail}`);
    if (!ALL && these.length > 12) console.log(`   ... and ${these.length - 12} more (run with --all)`);
  }
}
main().catch((error) => { console.error(error.message); process.exit(1); });
