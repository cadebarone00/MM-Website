import type { SetupBasis } from "./savedTripSetup.ts";
import { tripSchedule } from "./tripScheduleView.ts";

/**
 * Golf Schedule → Add Round / Delete round / a round's date (project_specs.md "Golf Schedule — Add Round", 2026-11-29).
 * A trip's rounds are its golf days × `roundsPerDay` (0–2), each keyed "<golf day>-<slot>" in every per-round setting
 * (pickedCourses, teeTimes, compFormats, skinsRounds, roundStartHoles…). These return the settings to save (a patch):
 * when a day's first round goes, its second round becomes "<day>-0", and every per-round setting moves with it.
 * Pure; tested.
 */
export const MAX_ROUNDS_PER_DAY = 2;
type Values = Record<string, unknown>;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v) && !("$set" in (v as object));
const SLOT_KEY = /^\d+-\d+$/;

/** Each golf day's round count as saved, filling in the days the trip's dates decide. */
function counts(values: Values, basis: SetupBasis): Record<string, number> {
  return Object.fromEntries(tripSchedule(values, basis).days.map((d) => [String(d.index), d.count]));
}

/** Days that can take another round: index, date. */
export function daysWithRoom(values: Values, basis: SetupBasis): { index: number; date: string }[] {
  return tripSchedule(values, basis).days.filter((d) => d.count < MAX_ROUNDS_PER_DAY).map((d) => ({ index: d.index, date: d.date }));
}

/** One round's own settings: every per-round setting's value for `key` (to carry it to a new date). */
export function roundSettings(values: Values, key: string): Values {
  const out: Values = {};
  for (const [field, value] of Object.entries(values)) if (object(value) && key in value) out[field] = value[key];
  return out;
}

/** Puts a round's settings under `key` (patch on top of `values`). */
export function withRoundSettings(values: Values, key: string, settings: Values): Values {
  const patch: Values = {};
  for (const [field, value] of Object.entries(settings)) patch[field] = { ...(object(values[field]) ? values[field] as object : {}), [key]: value };
  return patch;
}

/** Adds a round to golf day `day`: the patch and the new round's key. Null when that day already has 2. */
export function addRoundSlot(values: Values, basis: SetupBasis, day: number): { patch: Values; key: string } | null {
  const all = counts(values, basis);
  const now = all[String(day)];
  if (now === undefined || now >= MAX_ROUNDS_PER_DAY) return null;
  return { patch: { roundsPerDay: { ...all, [day]: now + 1 } }, key: `${day}-${now}` };
}

/** Removes round `key`: the patch. Its settings go; a later round that day moves down a slot, settings and all. */
export function removeRoundSlot(values: Values, basis: SetupBasis, key: string): Values {
  const [day, slot] = key.split("-").map(Number);
  const all = counts(values, basis);
  const now = all[String(day)] ?? 0;
  if (!SLOT_KEY.test(key) || slot >= now) return {};
  const schedule = tripSchedule(values, basis);
  const moves = new Map<string, string>(); // old key → new key, for the rounds after it that day
  for (let s = slot + 1; s < now; s++) moves.set(`${day}-${s}`, `${day}-${s - 1}`);
  const patch: Values = { roundsPerDay: { ...all, [day]: now - 1 } };
  for (const [field, value] of Object.entries(values)) {
    if (object(value) && Object.keys(value).some((k) => k === key || moves.has(k))) {
      const next: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) if (k !== key && !moves.has(k)) next[k] = v;
      for (const [from, to] of moves) if (from in value) next[to] = value[from];
      patch[field] = next;
    } else if (Array.isArray(value) && value.some((k) => k === key || moves.has(k as string))) {
      patch[field] = value.filter((k) => k !== key).map((k) => moves.get(k as string) ?? k);
    }
  }
  // A moved round whose name came from the trip's dates (not a saved pick or name) keeps the name it showed.
  for (const [from, to] of moves) {
    const shown = schedule.slots.find((s) => s.key === from);
    const names = (patch.slotCourseNames ?? values.slotCourseNames ?? {}) as Record<string, string>;
    const picked = ((patch.pickedCourses ?? values.pickedCourses ?? {}) as Record<string, unknown>)[to];
    if (shown && !picked && !names[to] && shown.course !== "Course TBD") patch.slotCourseNames = { ...names, [to]: shown.course };
  }
  return patch;
}

/** Moves round `key` to golf day `day` (its date changes): remove + add, carrying its settings. Null = no room that day. */
export function moveRoundSlot(values: Values, basis: SetupBasis, key: string, day: number): { patch: Values; key: string } | null {
  if (Number(key.split("-")[0]) === day) return { patch: {}, key };
  const settings = roundSettings(values, key);
  const removed = removeRoundSlot(values, basis, key);
  const after = { ...values, ...removed };
  const added = addRoundSlot(after, basis, day);
  if (!added) return null;
  const merged = { ...after, ...added.patch };
  return { patch: { ...removed, ...added.patch, ...withRoundSettings(merged, added.key, settings) }, key: added.key };
}
