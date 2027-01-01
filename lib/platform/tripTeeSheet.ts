import { countOf, defaultRoundComp, fillOpenPlaces, groupOfMatch, ROUND_FORMATS } from "./roundCompetition.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import { indiRoundCounts } from "./indiRounds.ts";
import type { SetupBasis } from "./savedTripSetup.ts";

/**
 * One round's format line, straight from Trip Settings → Competition (the source of truth, owner 2026-12-01):
 * team format (or the same default Trip Settings shows), individual type, both ("Fourball · Stroke Play"),
 * "Not in the competition" for a round taken out, or null when the trip has no competition.
 */
export function roundFormatLine(values: Record<string, unknown>, key: string): string | null {
  const parts = roundCompParts(values, key);
  if (!parts) return null;
  // Individual-only trip with this round switched off for the Individual: nothing counts here.
  return parts.out || (!parts.team && !parts.indi) ? "Not in the competition" : [parts.team, parts.indi].filter(Boolean).join(" · ");
}

/** The same thing in parts (Trip Settings' compact round boxes: "Team · Fourball" / "Indi · Stroke Play" lines). */
export type RoundCompParts = { team: string | null; indi: string | null; out: boolean };
export function roundCompParts(values: Record<string, unknown>, key: string): RoundCompParts | null {
  const types = (values.localCompetitionType ?? {}) as { individual?: string | null; team?: string | null };
  if (!types.team && !types.individual) return null;
  const out = ((values.compRounds ?? {}) as Record<string, boolean>)[key] === false;
  const comp = ((values.compFormats ?? {}) as Record<string, { format?: string; count?: number }>)[key];
  const saved = comp?.format;
  // Counting Scores says how many count (owner 2026-12-08): "Counting Scores (best 4)".
  const team = saved === "Counting Scores" ? `Counting Scores (best ${countOf(comp ?? {})})` : saved || defaultRoundComp(0).format;
  // The Individual only shows on rounds that count for it (owner 2026-12-29: its own switch, and never on a shared-ball
  // format). A round out of the competition keeps its name here; `out` says it doesn't count.
  const indi = out || indiRoundCounts(values, key) ? types.individual || null : null;
  return { team: types.team ? team : null, indi, out };
}

/** Build the member-visible tee sheet from saved schedule and confirmed assignments. */
export function tripTeeSheet(values: Record<string, unknown>, basis: SetupBasis, names: string[], competitive: boolean) {
  const schedules = tripSchedule(values, basis).slots;
  const teePlayers = (values.teePlayers ?? {}) as Record<string, Record<string, number[]>>;
  const formats = (values.compFormats ?? {}) as Record<string, { format?: string }>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const results = (values.matchSelectionResults ?? {}) as Record<string, { a: number[]; b: number[] }[]>;
  const completed = Array.isArray(values.completedMatchDrafts) ? values.completedMatchDrafts : [];
  const sizes = (values.groupSizes ?? {}) as Record<string, number[]>;
  return schedules.map((slot) => {
    const format = competitive && included[slot.key] !== false ? formats[slot.key]?.format : undefined;
    const knownFormat = ROUND_FORMATS.find((item) => item.name === format);
    const published = completed.includes(slot.key) && knownFormat ? results[slot.key] : undefined;
    const matchGroups = published ? published.reduce<number[][]>((groups, match, index) => {
      const group = groupOfMatch(knownFormat!.name, index, sizes[slot.key]);
      (groups[group] ??= []).push(...match.a, ...match.b);
      return groups;
    }, []) : [];
    const assigned = teePlayers[slot.key] ?? {};
    const count = Math.max(slot.teeTimes.length, matchGroups.length, ...Object.keys(assigned).map((key) => Number(key) + 1).filter((index) => Number.isInteger(index) && index > 0 && index <= 64), 0);
    // A 3-some's extra player (no match) shows in the group they play with (owner 2026-12-31): fillOpenPlaces.
    const placed = fillOpenPlaces(Array.from({ length: count }, (_, index) => matchGroups[index] ?? assigned[index] ?? []), sizes[slot.key], names.map((_, place) => place));
    const groups = placed.map((positions, index) => ({ time: slot.teeTimes[index] || null, players: positions.map((position) => names[position]).filter((name): name is string => !!name) }));
    const formatLine = competitive ? roundFormatLine(values, slot.key) : null;
    return { ...slot, format, formatLine, groups };
  });
}
