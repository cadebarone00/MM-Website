import type { SetupBasis } from "../platform/savedTripSetup.ts";
import { tripSchedule } from "../platform/tripScheduleView.ts";

/**
 * `?sample=1` opens the dev sample trip (edits kept in memory) on the local dev server only. Anywhere else the page loads
 * the real trip and saves for real, whatever the query says.
 */
export function isSampleTrip(sampleAsked: boolean, nodeEnv: string | undefined): boolean {
  return sampleAsked && nodeEnv === "development";
}

/** The round numbers dated `today` (at most two a day). Pure, so it can be tested; tripDashboard.ts re-exports it. */
export function todaysRounds(values: Record<string, unknown>, basis: SetupBasis, today: string): number[] {
  return tripSchedule(values, basis).slots.filter((slot) => slot.date === today).map((slot) => slot.number);
}

type Picked = { ref?: string; settings?: { tees?: string } };
type Tee = { tee?: string | null };

/**
 * Every round slot that has a real course ref and a tee, as { key, ref, tee }. Rounds with no ref or a `custom:` ref have
 * nothing to look up, so they are left out (their yards stay null). The tee is roundTees[key].tee, else the pick's settings.tees.
 */
export function teeLookups(values: Record<string, unknown>, basis: SetupBasis): { key: string; ref: string; tee: string }[] {
  const picked = (values.pickedCourses ?? {}) as Record<string, Picked | undefined>;
  const tees = (values.roundTees ?? {}) as Record<string, Tee | undefined>;
  return tripSchedule(values, basis).slots.flatMap((slot) => {
    const ref = picked[slot.key]?.ref, tee = tees[slot.key]?.tee || picked[slot.key]?.settings?.tees;
    return ref && !ref.startsWith("custom:") && tee ? [{ key: slot.key, ref, tee }] : [];
  });
}

/** Total yards of the tee named `tee` (exact name first, then ignoring case); null when absent or has no yards. */
export function totalYardsOf(teeSets: { name: string; totalYards?: number }[], tee: string): number | null {
  const set = teeSets.find((t) => t.name === tee) ?? teeSets.find((t) => t.name.toLowerCase() === tee.toLowerCase());
  return set?.totalYards ?? null;
}
