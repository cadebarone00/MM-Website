import { roundCoursePick, roundSlotKeys } from "./tripRoundPars.ts";
import type { SetupBasis, SetupValues } from "./savedTripSetup.ts";
import { SHARED_BALL_FORMATS } from "./tripResults/types.ts";
import { officialModel } from "../courseKit/officialModel.ts";
import { tripSchedule } from "./tripScheduleView.ts";

/**
 * GPS Scoring on a trip (project_specs.md "GPS scoring on trips + 3D shots on Balata Live"). One switch for the trip
 * (`gpsScoring`); it covers the rounds on a course with a finished 3D model where everyone plays their own ball. Pure:
 * `list` is the website's 3D course list (/course-3d/courses.json).
 */
export type GpsRound = { key: string; number: number; course: string; /** The course's search ref. */ ref: string; /** Its 3D folder ("pete-dye"). */ folder: string; /** Require GPS is on for this round. */ required: boolean };

/** The course's 3D folder, or null when it has no finished 3D model. */
export function course3dFolderOf(list: unknown, ref: string | null | undefined): string | null {
  const model = ref ? officialModel(list, ref) : null;
  return model?.kind === "scenery" ? model.folder : null;
}

/** The rounds GPS Scoring covers, whether or not the trip has it switched on. Empty = the button is not shown. */
export function gpsRounds(values: SetupValues, basis: SetupBasis, list: unknown): GpsRound[] {
  const formats = (values.compFormats ?? {}) as Record<string, { format?: string } | undefined>;
  const required = (values.gpsRequiredRounds ?? {}) as Record<string, boolean>;
  return roundSlotKeys(basis, values).flatMap((key, index) => {
    const pick = roundCoursePick(basis, values, index + 1);
    const folder = course3dFolderOf(list, pick?.ref);
    if (!pick || !folder || SHARED_BALL_FORMATS.has(formats[key]?.format ?? "")) return [];
    return [{ key, number: index + 1, course: pick.name, ref: pick.ref, folder, required: required[key] === true }];
  });
}

/** GPS Scoring for one round: null when the trip has it off or the round is not covered. */
export function gpsRound(values: SetupValues | null | undefined, basis: SetupBasis, list: unknown, roundNumber: number): GpsRound | null {
  if (values?.gpsScoring !== true) return null;
  return gpsRounds(values, basis, list).find((r) => r.number === roundNumber) ?? null;
}

/** What turning the switch writes: shared tees and pins come with it, so the pin setters' spots are everyone's. */
export const gpsSwitchValues = (on: boolean): SetupValues => (on ? { gpsScoring: true, teesAndPins: "setters" } : { gpsScoring: false });

export type PinSetterWarning = { key: string; round: number; time: string };
const minutes = (from: string, to: string) => (Date.parse(`${to}:00Z`) - Date.parse(`${from}:00Z`)) / 60_000;

/**
 * The GPS round that tees off within the hour while nobody is a pin setter (owner 2026-12-30: an hour before, not when
 * the trip is opened). `nowLocal` = the trip's own clock, "YYYY-MM-DDTHH:mm". No tee time on the round = no warning.
 */
export function pinSetterWarning(tripId: string, values: SetupValues, basis: SetupBasis, list: unknown, nowLocal: string): PinSetterWarning | null {
  if (values.gpsScoring !== true || (Array.isArray(values.pinSetters) && values.pinSetters.length)) return null;
  const covered = new Set(gpsRounds(values, basis, list).map((r) => r.number));
  for (const slot of tripSchedule(values, basis).slots) {
    const first = covered.has(slot.number) && slot.date ? slot.teeTimes.filter((t): t is string => !!t).sort()[0] : undefined;
    if (!first) continue;
    const left = minutes(nowLocal, `${slot.date}T${first}`);
    if (left <= 0 || left > 60) continue;
    const [h, m] = first.split(":").map(Number);
    return { key: `pinsetters:${tripId}:${slot.key}`, round: slot.number, time: `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}` };
  }
  return null;
}
