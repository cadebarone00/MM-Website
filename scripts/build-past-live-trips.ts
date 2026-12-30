/**
 * Builds lib/dev/pastLiveTrips.generated.ts: the past Maroon Masters trips, small enough for the app's Balata Live
 * simulator (project_specs.md "Balata Live simulator with real past trips"). Read only. Run again after adding a trip:
 *   node_modules/.bin/tsx scripts/build-past-live-trips.ts
 */
import { writeFileSync } from "node:fs";
import { careerArchiveRecords } from "../lib/data/careerArchive";
import { pastTournaments } from "../lib/data/index";
import { getPlayerDisplayName } from "../lib/data/players";
import { tournamentRoundSequence } from "../lib/data/tournamentRoundSequence";

const trips = pastTournaments.map((t) => {
  const players = [...t.roster.maroon, ...t.roster.white];
  const place = (id: string) => players.indexOf(id);
  return {
    year: t.year, name: t.editionLabel, venue: t.location, points: [t.maroonPts, t.whitePts], maroonCount: t.roster.maroon.length, players: players.map((id) => getPlayerDisplayName(id)),
    rounds: tournamentRoundSequence(t).map((first, i) => {
      const own = careerArchiveRecords.filter((r) => r.year === t.year && r.round === i + 1);
      const holes = (id: string) => own.filter((r) => r.player === id).sort((a, b) => a.hole - b.hole);
      const cards = players.flatMap((id, p) => {
        const card = holes(id);
        if (card.length !== 18 || card.some((h) => h.score == null)) return [];
        // Per hole: strokes, putts, then the fairway and the green (1 hit, 0 missed, - not recorded).
        const mark = (hit: boolean | null | undefined) => hit == null ? "-" : hit ? "1" : "0";
        return [{ p, s: card.map((h) => h.score!), t: card.map((h) => h.putts ?? null), f: card.map((h) => mark(h.fairwayInRegulation)).join(""), g: card.map((h) => mark(h.greenInRegulation)).join("") }];
      });
      const any = players.map(holes).find((card) => card.length === 18);
      return { day: first.day, afternoon: first.session === "Afternoon", format: first.format, course: own[0]?.course ?? null, par: cards.length ? any!.map((h) => h.par) : null, cards,
        matches: t.matches.filter((m) => m.day === first.day && m.session === first.session).map((m) => ({ a: m.maroonPlayers.map(place), b: m.whitePlayers.map(place), points: [m.maroonPts, m.whitePts],
          margin: m.margin ?? 0, left: m.holesRemaining ?? 0, tee: m.teeTimeCst ?? null })) };
    }),
  };
}).sort((a, b) => b.year - a.year);

writeFileSync("lib/dev/pastLiveTrips.generated.ts", `// Made by scripts/build-past-live-trips.ts from the saved scorecards. Don't edit by hand.
export type PastRound = { day: number; afternoon: boolean; format: string; course: string | null; par: number[] | null;
  cards: { p: number; s: number[]; t: (number | null)[]; f: string; g: string }[];
  matches: { a: number[]; b: number[]; points: number[]; margin: number; left: number; tee: string | null }[] };
export type PastTrip = { year: number; name: string; venue: string; points: number[]; maroonCount: number; players: string[]; rounds: PastRound[] };
export const PAST_LIVE_TRIPS = JSON.parse(${JSON.stringify(JSON.stringify(trips))}) as PastTrip[];
`);
console.log(trips.map((t) => `${t.year}: ${t.players.length} players, ${t.rounds.length} rounds, ${t.rounds.filter((r) => r.par).length} with hole scores`).join("\n"));
