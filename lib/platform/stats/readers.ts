import { readHole } from "./hole.ts";
import type { CardSource, StatCard, StatNote } from "./types.ts";

/** Readers: saved data in, StatCards out. They never count anything. */

const SOURCE: Record<string, CardSource> = { trip: "trip", personal: "play", league: "league", tourney: "tourney", tournament: "tournament", legacy: "old", history: "old" };

/** The parts of a `player_rounds` row (lib/platform/playerRounds.ts `PlayerRound`) the stats need. */
export interface SavedRound {
  id: string; source: string; tripId?: string; datePlayed: string; holesPlayed: 9 | 18; total: number;
  holes: { number: number; par: number; strokes: number; putts: number | null; fairway: string | null; green: string | null }[];
}

/**
 * A player's saved round (Play, league, tourney, old rounds; also their own copy of a trip round, stat edits included).
 * This is the PROFILE reader. Anything about a trip uses `cardsFromTripRound`, the card as submitted on the trip.
 * Old Maroon rounds ("legacy") only stored hits, so in a legacy round that recorded at least one hit for a stat, a blank
 * counts as a miss; a legacy round with no hits at all for that stat did not track it.
 */
export function cardFromSavedRound(round: SavedRound, who: string, notes: StatNote[] = []): StatCard {
  const legacy = round.source === "legacy";
  const fairwaysTracked = legacy && round.holes.some((h) => h.fairway), greensTracked = legacy && round.holes.some((h) => h.green);
  return {
    id: round.id, who, source: SOURCE[round.source] ?? "old", trip: round.tripId, date: round.datePlayed || null, size: round.holesPlayed, submitted: true,
    total: round.holes.length ? undefined : round.total,
    holes: round.holes.map((h) => readHole({ n: h.number, par: h.par, strokes: h.strokes, putts: h.putts,
      fairway: h.fairway ?? (fairwaysTracked ? "miss" : null), green: h.green ?? (greensTracked ? false : null) },
      (detail) => notes.push({ card: round.id, who, hole: h.number, rule: "putts-do-not-fit", detail }))),
  };
}

/**
 * A card from a plain list of scored holes (a leaderboard row's hole details, a team's entries). `submitted` says whether
 * it is a finished card; live screens pass false and ask the counter to include cards in progress.
 */
export function cardFromHoles(id: string, who: string, holes: SavedRound["holes"], submitted: boolean, extra: Partial<StatCard> = {}): StatCard {
  return { id, who, source: "trip", date: null, size: 18, submitted, ...extra,
    holes: holes.map((h) => readHole({ n: h.number, par: h.par, strokes: h.strokes, putts: h.putts, fairway: h.fairway, green: h.green })) };
}

/** The parts of a trip round's saved scoring (lib/platform/tripScoring.ts `TripRoundScoring`) the stats need. */
export interface TripRoundCards {
  roundNumber: number; pars?: { pars?: number[] } | null;
  groups: { startHole?: number; players: { profileId: string; submittedAt: string | null }[] }[];
  entries: { hole: number; scoredProfileId: string; enteredByProfileId: string; strokes: number | null; putts: number | null; fairway: string | null; green: string | null }[];
}

/**
 * One trip round's cards, as saved on the trip: each player's own entries (what they entered for themselves), in the
 * order their group played. `submitted` is true once the player submitted; the counter decides whether cards in progress
 * count. Pass `ownBall: false` for a shared-ball round (alt shot, scramble): it has no player cards.
 */
export function cardsFromTripRound(trip: string, round: TripRoundCards, info: { date: string | null; ownBall: boolean }, notes: StatNote[] = []): StatCard[] {
  if (!info.ownBall) return [];
  const pars = round.pars?.pars?.length === 18 ? round.pars.pars : null;
  return round.groups.flatMap((group) => {
    const start = group.startHole && group.startHole >= 1 && group.startHole <= 18 ? group.startHole : 1;
    const order = Array.from({ length: 18 }, (_, i) => (start + i - 1) % 18 + 1);
    return group.players.flatMap((player): StatCard[] => {
      const own = round.entries.filter((e) => e.scoredProfileId === player.profileId && e.enteredByProfileId === player.profileId);
      if (!own.some((e) => e.strokes != null)) return [];
      const id = `${trip}:${round.roundNumber}:${player.profileId}`;
      return [{ id, who: player.profileId, source: "trip", trip, round: round.roundNumber, date: info.date, size: 18, submitted: !!player.submittedAt,
        holes: order.map((n) => { const e = own.find((x) => x.hole === n);
          return readHole({ n, par: pars?.[n - 1], strokes: e?.strokes, putts: e?.putts, fairway: e?.fairway, green: e?.green },
            (detail) => notes.push({ card: id, who: player.profileId, hole: n, rule: "putts-do-not-fit", detail })); }) }];
    });
  });
}
