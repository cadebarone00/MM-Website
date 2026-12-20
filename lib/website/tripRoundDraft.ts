import type { SetupBasis } from "../platform/savedTripSetup.ts";
import { roundSaveDefaults, type RoundCourse, type RoundSaveInput } from "../platform/tripRoundSave.ts";
import { daysWithRoom } from "../platform/tripRoundSlots.ts";
import { tripSchedule } from "../platform/tripScheduleView.ts";

/**
 * The round being edited in the website trip page's Golf Schedule panel (components/website/trip/TripRoundPanel.tsx):
 * what it opened with, whether it changed, and the input the app's own save takes (lib/platform/tripRoundSave.ts).
 * Plain TypeScript, no React; tested.
 */
export type RoundDraft = { day: number; course: RoundCourse | null; tee: string | null; teeTimes: string[]; startHole: 1 | 10 };

type Picked = { ref?: string; name?: string; place?: string; par?: number | null; settings?: { tees?: string } };
const PLACEHOLDER = "Course TBD";
const pickedOf = (values: Record<string, unknown>, key: string) => (values.pickedCourses as Record<string, Picked | undefined> | undefined)?.[key];

/** The tee a round has saved: its round tee, else the one saved with its picked course. */
export function savedTee(values: Record<string, unknown>, key: string): string | null {
  return (values.roundTees as Record<string, { tee?: string | null } | undefined> | undefined)?.[key]?.tee || pickedOf(values, key)?.settings?.tees || null;
}

/**
 * How round `key` opens (the same fields the app's round screen starts from), or a new round (`key` null) on the first day
 * with room. Null = no such round, or no day has room for a new one.
 */
export function openingDraft(values: Record<string, unknown>, basis: SetupBasis, key: string | null): RoundDraft | null {
  if (!key) {
    const day = daysWithRoom(values, basis)[0];
    return day ? { day: day.index, course: null, tee: null, teeTimes: [], startHole: 1 } : null;
  }
  const slot = tripSchedule(values, basis).slots.find((s) => s.key === key);
  if (!slot) return null;
  const picked = pickedOf(values, key);
  // The saved name, not the shown one (courseDisplayName), so a save never rewrites it.
  const course = slot.course !== PLACEHOLDER ? { ref: picked?.ref ?? null, name: slot.course, place: picked?.place ?? "", par: picked?.par ?? null } : null;
  const start = (values.roundStartHoles as Record<string, number> | undefined)?.[key] === 10 ? 10 : 1;
  return { day: slot.day, course, tee: savedTee(values, key), teeTimes: [...slot.teeTimes], startHole: start };
}

const shape = (d: RoundDraft) => JSON.stringify({ day: d.day, ref: d.course?.ref ?? null, name: d.course?.name ?? null, tee: d.tee, teeTimes: d.teeTimes, startHole: d.startHole });

/** The draft differs from how it opened. A new round (`key` null) counts once it has a course. */
export function draftDirty(opening: RoundDraft, draft: RoundDraft, key: string | null): boolean {
  return key ? shape(opening) !== shape(draft) : !!draft.course;
}

/** What the panel opened (or re-seeded) with: the draft, plus how many rounds its day had then (an existing round only). */
export type RoundOpening = RoundDraft & { dayRounds?: number };

const roundsOnDay = (values: Record<string, unknown>, basis: SetupBasis, day: number) =>
  tripSchedule(values, basis).days.find((d) => d.index === day)?.count ?? 0;

/** openingDraft plus its day's round count, so a twin round sliding into the key still reads as changed. */
export function roundOpening(values: Record<string, unknown>, basis: SetupBasis, key: string | null): RoundOpening | null {
  const draft = openingDraft(values, basis, key);
  return draft && key ? { ...draft, dayRounds: roundsOnDay(values, basis, draft.day) } : draft;
}

/**
 * The open round was changed on another device since its panel opened: round `key` as it reads in `latest` (its day,
 * course, tee, tee times and start hole) is not the `opening` the draft started from, or `key` names no round any more
 * (removed, or another round slid into its key), or its day now has a different number of rounds than `opening.dayRounds`
 * (when given; this catches an identical round sliding into the key). Changes to other rounds' values, other days or other
 * settings don't count. A new round (`key` null) has nothing to compare. Save round, Remove round and Unlock to edit /
 * Lock again all check this first.
 */
export function roundChangedElsewhere(latest: Record<string, unknown>, basis: SetupBasis, key: string | null, opening: RoundOpening): boolean {
  if (!key) return false;
  const now = openingDraft(latest, basis, key);
  if (!now || shape(now) !== shape(opening)) return true;
  return opening.dayRounds !== undefined && roundsOnDay(latest, basis, opening.day) !== opening.dayRounds;
}

/**
 * After a save made from this page: the same opening with its day's round count as it is now, when round `key` itself
 * still reads as it opened (a new round added to its day changes the count and nothing else). Null when the round itself
 * changed or is gone, so the "changed on another device" guard still trips.
 */
export function rebaseOpening(latest: Record<string, unknown>, basis: SetupBasis, key: string, opening: RoundOpening): RoundOpening | null {
  const now = openingDraft(latest, basis, key);
  return now && shape(now) === shape(opening) ? { ...opening, dayRounds: roundsOnDay(latest, basis, opening.day) } : null;
}

/** The tee box lookup the panel holds: for which course, and how far it got. */
export type TeeLookup = { ref: string; status: "loading" | "ready" | "failed" } | null;

/**
 * Save round is allowed: the draft changed, has a course, the round isn't locked or busy, and a picked course's tee
 * boxes have loaded or failed (a failed lookup saves with a notice). A hand-typed course (no ref) has nothing to look up.
 */
export function canSaveDraft(draft: RoundDraft, lookup: TeeLookup, state: { dirty: boolean; locked: boolean; frozen: boolean }): boolean {
  if (!state.dirty || state.locked || state.frozen || !draft.course) return false;
  const ref = draft.course.ref;
  return !ref || (lookup?.ref === ref && lookup.status !== "loading");
}

/** The save changes the round's course or tee (so its pars are confirmed again). Always true for a new round. */
export function courseOrTeeChanged(opening: RoundDraft, draft: RoundDraft, key: string | null): boolean {
  return !key || (opening.course?.ref ?? null) !== (draft.course?.ref ?? null) || opening.tee !== draft.tee;
}

/**
 * The app's save input for this draft, on top of `latest` (read inside the save, so an existing round's game settings are
 * written back unchanged and a new round gets the app's starting settings). Null = no course picked yet. `players` =
 * accepted members; the trip's player amount (`playerTotal`) wins when set, as in the app's Golf Schedule → Add round.
 */
export function roundSaveInput(latest: Record<string, unknown>, draft: RoundDraft, key: string | null, players: number,
  teeFacts: RoundSaveInput["teeFacts"]): RoundSaveInput | null {
  if (!draft.course) return null;
  const comps = latest.localCompetitionType as { individual?: string | null; team?: string | null } | undefined;
  const count = Number(latest.playerTotal) || players;
  return {
    key, day: draft.day, course: draft.course, tee: draft.tee, teeFacts: draft.tee ? teeFacts : undefined,
    teeTimes: draft.teeTimes, startHole: draft.startHole,
    competitive: !!(comps?.individual || comps?.team), players: count,
    ...roundSaveDefaults(latest, key, count),
  };
}

/** The days a round can be on: its own day (`ownDay`; null for a new round) plus every day with room. */
export function dayChoices(values: Record<string, unknown>, basis: SetupBasis, ownDay: number | null): { index: number; date: string }[] {
  const room = new Set(daysWithRoom(values, basis).map((d) => d.index));
  return tripSchedule(values, basis).days.filter((d) => d.index === ownDay || room.has(d.index)).map((d) => ({ index: d.index, date: d.date }));
}

const pad = (n: number) => String(n).padStart(2, "0");
/** The next tee time to add, as the app does: 10 minutes after the last one, else 8:00 ("HH:MM", 24-hour). */
export function nextTeeTime(teeTimes: string[]): string {
  const last = teeTimes.at(-1);
  if (!last) return "08:00";
  const [h, m] = last.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "08:00";
  const total = (h * 60 + m + 10) % (24 * 60);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}
