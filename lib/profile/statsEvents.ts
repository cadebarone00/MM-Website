import type { ProfileHistoryRound } from "../platform/playerRoundsRows";

export type StatsEventKind = "Trips" | "Tourneys" | "Leagues";
export type StatsEvent = { key: string; name: string; latest: string; rounds: ProfileHistoryRound[]; endDate?: string | null; year?: number };
export type StatsCatalogItem = { key: string; name: string; date: string | null; endDate?: string | null; year?: number };

/** The current event catalog controls which cards exist; saved rounds are matched only by stable event key. */
export function catalogStatsEvents(catalog: StatsCatalogItem[], rounds: ProfileHistoryRound[], kind: StatsEventKind): StatsEvent[] {
  const recorded = new Map(statsEvents(rounds, kind).map(event => [event.key, event]));
  return catalog.map(item => ({ key: item.key, name: item.name, latest: item.date ?? "", endDate: item.endDate, year: item.year, rounds: recorded.get(item.key)?.rounds ?? [] }))
    .sort((a, b) => (b.year ?? (Number(b.latest.slice(0, 4)) || 0)) - (a.year ?? (Number(a.latest.slice(0, 4)) || 0)) || b.latest.localeCompare(a.latest) || a.name.localeCompare(b.name));
}

/** Group only rounds with an identifiable shared event; never merge unrelated events by name. */
export function statsEvents(rounds: ProfileHistoryRound[], kind: StatsEventKind): StatsEvent[] {
  const events = new Map<string, StatsEvent>();
  for (const round of rounds) {
    const parts = round.id.split(":");
    let key: string | null = null;
    if (kind === "Trips" && round.source === "trip") key = round.tripId ? `trip:${round.tripId}` : parts[0] === "trip" && parts[1] ? `trip:${parts[1]}` : null;
    if (kind === "Trips" && round.source === "history" && parts[0] === "history" && parts[1]) key = `history:${parts[1]}`;
    if (kind === "Tourneys" && (round.source === "tourney" || round.source === "tournament")) key = round.editionId ? `tournament:${round.editionId}` : parts[0] === round.source && parts[1] ? `${round.source}:${parts[1]}` : null;
    if (kind === "Tourneys" && round.source === "legacy" && parts[0] === "legacy" && parts[1] === "maroon" && parts[2]) key = `legacy:maroon:${parts[2]}`;
    if (kind === "Leagues" && round.source === "league" && parts[0] === "league" && parts[1]) key = `league:${parts[1]}`;
    if (!key) continue;
    const existing = events.get(key);
    if (existing) { existing.rounds.push(round); if (round.datePlayed > existing.latest) existing.latest = round.datePlayed; }
    else events.set(key, { key, name: round.sourceLabel?.trim() || (kind === "Trips" ? "Golf Trip" : kind === "Tourneys" ? "Tournament" : "League"), latest: round.datePlayed, rounds: [round] });
  }
  return [...events.values()].sort((a, b) => b.latest.localeCompare(a.latest) || a.name.localeCompare(b.name));
}
