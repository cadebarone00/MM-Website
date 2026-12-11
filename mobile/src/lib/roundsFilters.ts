import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";

export type RoundCategory = "overall" | "play" | "trips" | "tourneys" | "leagues";
export type RoundFilters = { period: string; course: string; category: RoundCategory };

/** Choices come from the viewed profile's visible rounds, independent of the active filters. */
export function roundFilterOptions(rounds: ProfileHistoryRound[]) {
  return {
    years: [...new Set(rounds.map(r => r.datePlayed.slice(0, 4)).filter(year => /^\d{4}$/.test(year)))].sort().reverse(),
    courses: [...new Set(rounds.map(r => r.course.name.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
  };
}

export function filteredProfileRounds(rounds: ProfileHistoryRound[], filters: RoundFilters) {
  const categories: Record<Exclude<RoundCategory, "overall">, ProfileHistoryRound["source"][]> = { play: ["personal"], trips: ["trip", "history"], tourneys: ["tournament", "tourney", "legacy"], leagues: ["league"] };
  const filtered = rounds.filter(r => (filters.period === "last20" || filters.period === "all" || r.datePlayed.startsWith(filters.period + "-"))
    && (filters.course === "all" || r.course.name.trim() === filters.course)
    && (filters.category === "overall" || categories[filters.category].includes(r.source)));
  const newest = [...filtered].sort((a, b) => b.datePlayed.localeCompare(a.datePlayed));
  return filters.period === "last20" ? newest.slice(0, 20) : newest;
}
