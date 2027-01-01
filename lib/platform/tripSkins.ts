import type { GolfMatchPreview, RoundSkins } from "./golfTripPreviewFixture";

/**
 * Trip skins (owner rule 2026-10-21): everyone in the round's skins game plays one skins game. A hole's skin goes to
 * the one player with the lowest score; if two or more tie for low, nobody gets it (no carryover). A hole only counts
 * once everyone in skins has a score on it. Gross or net (the organizer's choice): net takes off the strokes each player
 * gets on each hole that round, the same strokes the trip's net matches use (unknown handicap = no strokes).
 *
 * Settings come from the organizer's Competition → Skins (any trip): on / off, each round on unless switched off, and
 * each round's players (positions on the trip roster; everyone unless changed).
 */

/** Player positions saved as a Set, a {$set: [...]} (saved trips), or a list. */
const positions = (value: unknown): number[] | null =>
  value instanceof Set ? [...value] : Array.isArray(value) ? value : value && typeof value === "object" && Array.isArray((value as { $set?: unknown }).$set) ? (value as { $set: number[] }).$set : null;

/** Each skins round and who's in it (names; null = everyone on the leaderboard). `key` = "<day index>-<slot>". */
export function skinsRoundsFrom(rounds: { number: number; dayNumber: number }[], settings: { skinsOn?: unknown; skinsRounds?: unknown; skinsPlayers?: unknown; skinsScoring?: unknown }, roster: string[]): RoundSkins[] {
  if (settings.skinsOn !== true) return [];
  const onRounds = (settings.skinsRounds ?? {}) as Record<string, boolean>, players = (settings.skinsPlayers ?? {}) as Record<string, unknown>;
  return rounds.flatMap((round): RoundSkins[] => {
    const slot = rounds.filter((r) => r.dayNumber === round.dayNumber).findIndex((r) => r.number === round.number);
    const key = `${round.dayNumber - 1}-${slot}`;
    if (onRounds[key] === false) return [];
    const picked = positions(players[key]);
    return [{ round: round.number, players: picked ? picked.map((i) => roster[i]).filter((name): name is string => !!name) : null, net: settings.skinsScoring === "Net" }];
  });
}

/**
 * Withdrawn players and skins (owner 2026-12-31; found by the full-trip rehearsal: after one withdrawal nobody could win
 * a skin for the rest of the trip, because a hole only counts once everyone in the game has a score and the withdrawn
 * player never would). A player who withdrew is out of the skins game in every round AFTER the one they withdrew in.
 * In that round they count on the holes they played and not on the ones they did not (`left`).
 * `everyone` = the names the game has when nobody is picked (the whole roster).
 */
export function skinsWithoutWithdrawn(skins: RoundSkins[], withdrawals: { name: string; round: number }[] | undefined, everyone: string[]): RoundSkins[] {
  if (!withdrawals?.length) return skins;
  return skins.map((s) => {
    const gone = withdrawals.filter((w) => w.round < s.round).map((w) => w.name), left = withdrawals.filter((w) => w.round === s.round).map((w) => w.name);
    if (!gone.length && !left.length) return s;
    return { ...s, ...(gone.length ? { players: (s.players ?? everyone).filter((name) => !gone.includes(name)) } : {}), ...(left.length ? { left } : {}) };
  });
}

/** Each hole's skin winner (name) for one round's rows, null = no skin yet / tied. `players`: who's in it (null = all). */
function holeWinners(rows: GolfMatchPreview["leaderboard"], skins: RoundSkins): { names: string[]; winners: (string | null)[] } {
  const inIt = rows.filter((row) => !skins.players || skins.players.includes(row.golfer.name));
  const winners: (string | null)[] = Array(18).fill(null);
  if (inIt.length < 2) return { names: inIt.map((row) => row.golfer.name), winners };
  // Net: the strokes come with the round (THE strokes answer). Skins never works a handicap out itself, and a round whose
  // course has no hole handicaps has none to give, so it plays gross (owner 2026-12-30).
  const strokes = inIt.map((row): number[] => (skins.net ? skins.strokes?.[row.golfer.name] : undefined) ?? Array(18).fill(0));
  for (let h = 0; h < 18; h++) {
    const all = inIt.map((row, i) => row.holes[h] == null ? null : (row.holes[h] as number) - strokes[i][h]);
    // Someone who withdrew during this round is not waited for on a hole they never played.
    const playing = inIt.filter((row, i) => !(all[i] == null && skins.left?.includes(row.golfer.name)));
    const scores = all.filter((x, i) => !(x == null && skins.left?.includes(inIt[i].golfer.name)));
    if (playing.length < 2 || scores.some((x) => x == null)) continue;
    const low = Math.min(...(scores as number[]));
    const best = playing.filter((_, i) => scores[i] === low);
    if (best.length === 1) winners[h] = best[0].golfer.name;
  }
  return { names: inIt.map((row) => row.golfer.name), winners };
}

/** Skins won this round by each player in it, or null when this round has no skins. */
export function skinsCount(match: GolfMatchPreview): Map<string, number> | null {
  const round = match.skins?.find((s) => s.round === match.round);
  if (!round) return null;
  const { names, winners } = holeWinners(match.leaderboard, round);
  const counts = new Map(names.map((name) => [name, 0]));
  for (const w of winners) if (w) counts.set(w, (counts.get(w) ?? 0) + 1);
  return counts;
}

/** "Jamie Smith" / "J. Smith" → "JS". */
export function initialsOf(name: string): string {
  const parts = name.replace(/\./g, " ").split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
}

/** One round's skins card (Golf → Games, owner 2026-12-16): par and each hole's winner, null = no skin. */
export type SkinsCard = { round: number; par: number[]; winners: (string | null)[]; scored: boolean };

/**
 * Every skins round's card. A round's scores: the shown round's leaderboard, else its saved standings, else (a real
 * trip) that round's own saved cards.
 * `scored` = someone has a score in it (rounds not started yet are left out of Settled).
 */
export function skinsCards(match: GolfMatchPreview): SkinsCard[] {
  return (match.skins ?? []).map((skins): SkinsCard => {
    const snapshot = match.roundStandings?.find((r) => r.round === skins.round && (r.standingsRound === undefined || r.standingsRound === skins.round));
    // A real trip keeps each earlier skins round's own cards (owner 2026-12-31): its skins never disappear when the page moves on.
    const kept = match.skinsBoards?.find((b) => b.round === skins.round);
    const rows = skins.round === match.round ? match.leaderboard : snapshot?.leaderboard ?? kept?.leaderboard ?? [];
    const par = skins.round === match.round ? match.par : snapshot?.par ?? kept?.par ?? [];
    const { winners } = holeWinners(rows, skins);
    return { round: skins.round, par: par.length === 18 ? par : Array(18).fill(null), winners, scored: rows.some((row) => row.holes.some((h) => h != null)) };
  });
}

/** Skins per player across these cards, most first. */
export function skinsTotals(cards: SkinsCard[]): { name: string; skins: number }[] {
  const totals = new Map<string, number>();
  for (const card of cards) for (const w of card.winners) if (w) totals.set(w, (totals.get(w) ?? 0) + 1);
  return [...totals].map(([name, skins]) => ({ name, skins })).sort((a, b) => b.skins - a.skins || a.name.localeCompare(b.name));
}
