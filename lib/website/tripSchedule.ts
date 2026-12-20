import { courseDisplayName } from "../platform/courseDisplayName.ts";
import type { SetupBasis } from "../platform/savedTripSetup.ts";
import { roundLocks, type RoundLocks } from "../platform/roundLocks.ts";
import { daysWithRoom } from "../platform/tripRoundSlots.ts";
import { tripSchedule } from "../platform/tripScheduleView.ts";
import { roundFormatLine } from "../platform/tripTeeSheet.ts";
import { groupStarted, type TripRoundScoring } from "../platform/tripScoring.ts";

/**
 * The Golf Schedule table on the website trip page, as plain rows (no React, no CSS). Reads the same saved settings the app
 * writes (lib/platform/tripRoundSave.ts), keyed by slot "<day>-<slot>", and the same round order and locks (tripScheduleView,
 * roundLocks), so the page shows what the app shows.
 */
export type RoundTag = "Needs a course" | "Needs a tee box" | "Ready" | "Live" | "Played";
export type ScheduleRow = {
  key: string; number: number; day: number; date: string;
  /** Shown name; null when no course is picked ("Course not picked yet"). */
  course: string | null; courseRef: string | null; place: string | null; par: number | null;
  tee: string | null; yards: number | null; rating: number | null; slope: number | null;
  teeTimes: string[]; startHole: 1 | 10; format: string | null;
  tag: RoundTag; locks: RoundLocks;
};
export type ScheduleDayRows = { index: number; date: string; rows: ScheduleRow[] };

type Picked = { ref?: string; name?: string; place?: string; par?: number; settings?: { tees?: string } };
type Tee = { tee?: string | null; rating?: number | null; slope?: number | null };
const PLACEHOLDER = "Course TBD";

/** A saved settings map by slot key, or an empty one. */
const map = <T,>(values: Record<string, unknown>, field: string) => (values[field] ?? {}) as Record<string, T | undefined>;

/** `scoring`: rounds' scoring by round number (only a round dated `today` uses it). `yards`: total yards of each round's picked tee, by slot key. */
export function scheduleRows(values: Record<string, unknown>, basis: SetupBasis, today: string, scoring: Record<number, TripRoundScoring | null>,
  yards: Record<string, number | null>): { days: ScheduleDayRows[]; canAdd: boolean; count: number } {
  const schedule = tripSchedule(values, basis);
  const picked = map<Picked>(values, "pickedCourses"), tees = map<Tee>(values, "roundTees"), starts = map<number>(values, "roundStartHoles");
  const unlocked = values.unlockedRounds as Record<string, boolean> | undefined;
  const days = schedule.days.map((day): ScheduleDayRows => ({
    index: day.index, date: day.date,
    rows: day.slots.map((slot): ScheduleRow => {
      const pick = picked[slot.key], saved = tees[slot.key];
      // The placeholder test only (as openingDraft): a pick with an empty or missing name is not a course yet.
      const hasCourse = slot.course !== PLACEHOLDER;
      const tee = saved?.tee || pick?.settings?.tees || null;
      const round = scoring[slot.number] ?? null;
      const live = slot.date === today && !!round && round.groups.some(groupStarted);
      const tag: RoundTag = !hasCourse ? "Needs a course" : !tee ? "Needs a tee box" : slot.date < today ? "Played" : live ? "Live" : "Ready";
      return {
        key: slot.key, number: slot.number, day: slot.day, date: slot.date,
        course: hasCourse ? courseDisplayName(slot.course) : null, courseRef: pick?.ref ?? null, place: pick?.place ?? null, par: pick?.par ?? null,
        tee, yards: yards[slot.key] ?? null, rating: saved?.rating ?? null, slope: saved?.slope ?? null,
        teeTimes: slot.teeTimes, startHole: starts[slot.key] === 10 ? 10 : 1, format: roundFormatLine(values, slot.key),
        tag, locks: roundLocks(slot, today, round, unlocked),
      };
    }),
  }));
  return { days, canAdd: daysWithRoom(values, basis).length > 0, count: schedule.slots.length };
}

/** Where round `open` is after `removed` was deleted: its new key, or null if it was the one removed. */
export function followRound(open: string | null, removed: string): string | null {
  if (!open || open === removed) return null;
  const [day, slot] = open.split("-").map(Number), [removedDay, removedSlot] = removed.split("-").map(Number);
  // Deleting a day's first round moves its second round to "<day>-0" (tripRoundSlots.ts); nothing else moves.
  return day === removedDay && slot > removedSlot ? `${day}-${slot - 1}` : open;
}

/** Picking a course in the panel: keeps the tee if the new course has one with the same name, else the first tee, else null. */
export function teeAfterCourseChange(tee: string | null, teeNames: string[]): string | null {
  return tee && teeNames.includes(tee) ? tee : teeNames[0] ?? null;
}

/**
 * A tee time as the panel shows it, from the stored "HH:MM" (24h): "1:00 PM". Checked 2026-12-19: tee times are stored as
 * 24-hour "HH:MM" (the app's TripRoundScreen writes `${pad(h)}:${pad(m)}` and defaults to "08:00"; tests store "08:10"),
 * and the app turns them into "8:10 AM" only when it draws them (its timeLabel), so this does the same. Unparseable text
 * is returned as is.
 */
export function showTeeTime(stored: string): string {
  const [h, m] = stored.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}` : stored;
}
