import { matchesPerTeeTime, ROUND_FORMATS } from "./roundCompetition.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import type { SetupBasis } from "./savedTripSetup.ts";

/** Build the member-visible tee sheet from saved schedule and confirmed assignments. */
export function tripTeeSheet(values: Record<string, unknown>, basis: SetupBasis, names: string[], competitive: boolean) {
  const schedules = tripSchedule(values, basis).slots;
  const teePlayers = (values.teePlayers ?? {}) as Record<string, Record<string, number[]>>;
  const formats = (values.compFormats ?? {}) as Record<string, { format?: string }>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const results = (values.matchSelectionResults ?? {}) as Record<string, { a: number[]; b: number[] }[]>;
  const completed = Array.isArray(values.completedMatchDrafts) ? values.completedMatchDrafts : [];
  return schedules.map((slot) => {
    const format = competitive && included[slot.key] !== false ? formats[slot.key]?.format : undefined;
    const knownFormat = ROUND_FORMATS.find((item) => item.name === format);
    const published = completed.includes(slot.key) && knownFormat ? results[slot.key] : undefined;
    const matchGroups = published ? published.reduce<number[][]>((groups, match, index) => {
      const group = Math.floor(index / matchesPerTeeTime(knownFormat!.name));
      (groups[group] ??= []).push(...match.a, ...match.b);
      return groups;
    }, []) : [];
    const assigned = teePlayers[slot.key] ?? {};
    const count = Math.max(slot.teeTimes.length, matchGroups.length, ...Object.keys(assigned).map((key) => Number(key) + 1).filter((index) => Number.isInteger(index) && index > 0 && index <= 64), 0);
    const groups = Array.from({ length: count }, (_, index) => {
      const positions = matchGroups[index] ?? assigned[index] ?? [];
      return { time: slot.teeTimes[index] || null, players: positions.map((position) => names[position]).filter((name): name is string => !!name) };
    });
    return { ...slot, format, groups };
  });
}
