import { readFileSync } from "node:fs";
import { pinehurst2024 } from "../../lib/data/2024-pinehurst.ts";
import { danzante2025 } from "../../lib/data/2025-danzante.ts";
import * as palm from "../../lib/data/2026-palm-springs.ts";
import type { Tournament } from "../../lib/data/types.ts";
import { matchPoints } from "../../lib/platform/pastMatchPlay.ts";
import { pastTripResults, type ImportedTrip } from "../../lib/platform/pastTripModel.ts";

/** The app's trips against the website's official results: team score, champion, to-par totals and every match. */
const raw = JSON.parse(readFileSync("out/records/all.json", "utf8")) as { results: ImportedTrip }[];
const sites: Tournament[] = [pinehurst2024, danzante2025, Object.values(palm).find((v): v is Tournament => !!v && typeof v === "object" && "matches" in v)!];
const slugOf: Record<string, string> = { "nate-wojo": "nate-wojciechowski", "jacques-currier": "quez-currier" };
const slug = (name: string) => { const s = name.toLowerCase().replace(/[^a-z]+/g, "-"); return slugOf[s] ?? s; };
for (const site of sites) {
  const trip = raw.find((t) => t.results.startDate.startsWith(String(site.year)))?.results;
  if (!trip) { console.log(`\n${site.year}: not in the app`); continue; }
  const r = pastTripResults(trip);
  const name = (id: string) => slug(trip.players.find((p) => p.id === id)!.name);
  console.log(`\n${site.year}: team app ${r.teamTotals} site ${site.maroonPts},${site.whitePts}; champion app ${r.champion && name(r.champion)} site ${site.individualChampion}`);
  for (const row of site.individualLeaderboard ?? []) {
    const p = r.players.find((x) => name(x.player) === row.player); if (!p) { console.log("  no player", row.player); continue; }
    const toPar = trip.scores.filter((s) => s.player === p.player).reduce((a, s) => a + s.total - trip.rounds.find((x) => x.number === s.round)!.par!, 0);
    if (toPar !== row.toPar) console.log(`  ${row.player}: app ${toPar}, site ${row.toPar}`);
  }
  const used = new Set<object>(); let same = 0;
  for (const m of trip.matches) {
    const sides = m.sides.map((s) => s.map(name).sort().join("+"));
    const official = site.matches.find((x) => !used.has(x) && x.maroonPlayers.slice().sort().join("+") === sides[0] && x.whitePlayers.slice().sort().join("+") === sides[1]);
    const mine = matchPoints(m, trip.rounds.find((x) => x.number === m.round)!.points === "nassau");
    if (!official) { console.log(`  R${m.round} ${sides.join(" v ")} app ${mine} ${m.result}: not on the website`); continue; }
    used.add(official);
    const text = !official.margin ? "Halved" : official.holesRemaining ? `${official.margin} & ${official.holesRemaining}` : `${official.margin} up`;
    if (mine[0] !== official.maroonPts || mine[1] !== official.whitePts) console.log(`  R${m.round} ${sides.join(" v ")}: app ${mine} (${m.result}, parts ${m.nassau}), site ${official.maroonPts},${official.whitePts} (${text})`); else same++;
  }
  console.log(`  ${same} of ${trip.matches.length} matches agree`);
}
