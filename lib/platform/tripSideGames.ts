/**
 * Golf trip → Longest Drive / Closest to the Pin (owner 2026-12-16, project_specs.md "Trip Games tab"). Each player
 * types their own distance on a chosen hole (supabase/golf_trip_side_distances.sql): drive in yards, the longest wins;
 * pin in feet, the shortest wins. Equal best = they share the hole. Side tally only: no money, not the competition.
 * Holes: every par 5 (drive) and every par 3 (pin) of the round.
 */

export type SideKind = "drive" | "pin";
export type SideDistance = { round: number; hole: number; kind: SideKind; profileId: string; name: string; distance: number };

export const SIDE_GAMES: Record<SideKind, { title: string; prompt: string; unit: string; setting: "longestDriveOn" | "closestPinOn"; rounds: "driveRounds" | "pinRounds" }> = {
  drive: { title: "Longest Drive", prompt: "How long was your drive?", unit: "yards", setting: "longestDriveOn", rounds: "driveRounds" },
  pin: { title: "Closest to the Pin", prompt: "How far from the pin?", unit: "feet", setting: "closestPinOn", rounds: "pinRounds" },
};

/** On for one round (owner 2026-12-16: a switch per round on the round's Comp tab). A round not saved since then
 *  follows the old trip-wide setting. */
export function sideGameOnRound(values: Record<string, unknown> | null | undefined, kind: SideKind, roundKey: string | null | undefined): boolean {
  const map = values?.[SIDE_GAMES[kind].rounds] as Record<string, boolean> | undefined;
  if (roundKey && map && roundKey in map) return map[roundKey] === true;
  return values?.[SIDE_GAMES[kind].setting] === true;
}

/** Which side games are on: for one round when `roundKey` is given, else on for any round of the trip. */
export function sideGamesOn(values: Record<string, unknown> | null | undefined, roundKey?: string | null): SideKind[] {
  return (["drive", "pin"] as const).filter((kind) => roundKey !== undefined ? sideGameOnRound(values, kind, roundKey)
    : values?.[SIDE_GAMES[kind].setting] === true || Object.values((values?.[SIDE_GAMES[kind].rounds] as Record<string, boolean> | undefined) ?? {}).some(Boolean));
}

/** The holes (1-based) a side game is played on this round: par 5s for the drive, par 3s for the pin. */
export function sideHoles(kind: SideKind, par: (number | null)[]): number[] {
  const want = kind === "drive" ? 5 : 3;
  return par.flatMap((p, i) => (p === want ? [i + 1] : []));
}

/** Everyone's distance on one hole, best first (longest drive / shortest pin). */
export function sideStandings(all: SideDistance[], round: number, hole: number, kind: SideKind): SideDistance[] {
  return all.filter((d) => d.round === round && d.hole === hole && d.kind === kind)
    .sort((a, b) => (kind === "drive" ? b.distance - a.distance : a.distance - b.distance) || a.name.localeCompare(b.name));
}

/** The hole's winner(s): everyone level with the best distance. Empty = nobody entered one. */
export function sideWinners(all: SideDistance[], round: number, hole: number, kind: SideKind): SideDistance[] {
  const list = sideStandings(all, round, hole, kind);
  return list.filter((d) => d.distance === list[0]?.distance);
}

/** Holes won per player across the trip for one side game, most first. A shared hole counts for each. */
export function sideTally(all: SideDistance[], kind: SideKind): { name: string; profileId: string; wins: number }[] {
  const holes = new Set(all.filter((d) => d.kind === kind).map((d) => `${d.round}-${d.hole}`));
  const wins = new Map<string, { name: string; profileId: string; wins: number }>();
  for (const key of holes) {
    const [round, hole] = key.split("-").map(Number);
    for (const w of sideWinners(all, round, hole, kind)) {
      const row = wins.get(w.profileId) ?? { name: w.name, profileId: w.profileId, wins: 0 };
      row.wins += 1; wins.set(w.profileId, row);
    }
  }
  return [...wins.values()].sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));
}

/** The server's list, checked; null when it isn't one. */
export function sideDistancesFromJson(value: unknown): SideDistance[] | null {
  if (!Array.isArray(value)) return null;
  const out: SideDistance[] = [];
  for (const item of value) {
    const d = item as Record<string, unknown>;
    const distance = Number(d?.distance);
    if (!d || typeof d.profileId !== "string" || (d.kind !== "drive" && d.kind !== "pin") || !Number.isInteger(d.round) || !Number.isInteger(d.hole) || !Number.isFinite(distance)) return null;
    out.push({ round: d.round as number, hole: d.hole as number, kind: d.kind, profileId: d.profileId, name: typeof d.name === "string" ? d.name : "Player", distance });
  }
  return out;
}

/** A save request from the app: one player's distance on one hole (null distance = clear it). */
export type SideSave = { round: number; hole: number; kind: SideKind; playerId: string; distance: number | null };
export function sideSaveFromBody(body: unknown): { ok: true; value: SideSave } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const round = b.round, hole = b.hole, kind = b.kind, playerId = b.playerId, distance = b.distance;
  if (!Number.isInteger(round) || (round as number) < 1 || (round as number) > 50 || !Number.isInteger(hole) || (hole as number) < 1 || (hole as number) > 18) return { ok: false, error: "Check the hole." };
  if (kind !== "drive" && kind !== "pin") return { ok: false, error: "Check the game." };
  if (typeof playerId !== "string" || !/^[0-9a-f-]{36}$/i.test(playerId)) return { ok: false, error: "Check the player." };
  if (distance !== null && (typeof distance !== "number" || !Number.isFinite(distance) || distance <= 0 || distance >= 1000)) return { ok: false, error: "Enter a distance between 1 and 999." };
  return { ok: true, value: { round: round as number, hole: hole as number, kind, playerId, distance: distance === null ? null : Math.round(distance * 10) / 10 } };
}
