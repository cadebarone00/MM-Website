import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { dayMarks } from "@/lib/platform/tripFlow";

/**
 * Reminders for the organizer's Start Day and End Day (owner 2027-01-01, lib/platform/tripFlow.ts). The trip is run by
 * hand and nothing switches by the clock, so these only nudge the organizer and co-organizers; they change nothing.
 * - Start Day: on a golf day that has not been started, from an hour before its first tee time (7:00 AM when no tee
 *   time is set). Not once the trip comp has ended.
 * - End Day: a started day whose rounds are all ended and that is still open at 8:00 PM, or the next morning.
 * Each goes out once per day (`key`). Pure: `nowLocal` is the trip's own clock, "YYYY-MM-DDTHH:MM".
 */
export type DayReminder = { kind: "startDayReminder" | "endDayReminder"; key: string; /** Day 1, Day 2… among the days that have a round. */ day: number };

const START_FROM_NO_TEE_TIME = "07:00";
const END_FROM = "20:00";
const HOUR_BEFORE = (time: string) => {
  const minutes = Math.max(0, Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) - 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

export function dueDayReminders(tripId: string, values: Record<string, unknown>, basis: SetupBasis, nowLocal: string): DayReminder[] {
  const slots = tripSchedule(values, basis).slots;
  const today = nowLocal.slice(0, 10), clock = nowLocal.slice(11, 16);
  const marks = dayMarks(values);
  const ended = (values.roundsFinal ?? {}) as Record<string, boolean>;
  const dayIndexes = [...new Set(slots.map((slot) => slot.day))].sort((a, b) => a - b);
  const due: DayReminder[] = [];
  dayIndexes.forEach((index, position) => {
    const key = String(index), rounds = slots.filter((slot) => slot.day === index), date = rounds[0]?.date ?? "";
    if (!date) return;
    if (!marks.started[key]) {
      const tees = rounds.flatMap((slot) => slot.teeTimes).filter(Boolean).sort();
      const from = tees.length ? HOUR_BEFORE(tees[0]) : START_FROM_NO_TEE_TIME;
      if (date === today && clock >= from && values.compEnded !== true) due.push({ kind: "startDayReminder", key: `start-day-remind:${tripId}:${key}`, day: position + 1 });
      return;
    }
    if (marks.ended[key] || !rounds.every((slot) => ended[slot.key] === true)) return;
    if (date < today || (date === today && clock >= END_FROM)) due.push({ kind: "endDayReminder", key: `end-day-remind:${tripId}:${key}`, day: position + 1 });
  });
  return due;
}
