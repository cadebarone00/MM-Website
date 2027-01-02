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

/**
 * GPS per round (owner 2027-01-02): each round's Scoring Type picks GPS or not. `gpsOnRounds` lists the rounds that have
 * it; empty or never saved = every covered round (trips from before keep working). `gpsScoring` stays the trip's
 * "some round has GPS" switch, which pin setters and Balata Live read.
 */
const onList = (values: SetupValues): Record<string, boolean> | null => {
  const saved = values.gpsOnRounds as Record<string, boolean> | undefined;
  return saved && typeof saved === "object" && Object.values(saved).some((v) => v === true) ? saved : null;
};

/** Does this covered round have GPS Scoring? */
export function gpsRoundOn(values: SetupValues | null | undefined, key: string): boolean {
  if (values?.gpsScoring !== true) return false;
  const list = onList(values);
  return !list || list[key] === true;
}

/** GPS Scoring for one round: null when the trip has it off, the round doesn't have it, or it is not covered. */
export function gpsRound(values: SetupValues | null | undefined, basis: SetupBasis, list: unknown, roundNumber: number): GpsRound | null {
  if (values?.gpsScoring !== true) return null;
  const found = gpsRounds(values, basis, list).find((r) => r.number === roundNumber) ?? null;
  return found && gpsRoundOn(values, found.key) ? found : null;
}

/** What turning the trip's switch writes: shared tees and pins come with it, so the pin setters' spots are everyone's.
 *  Turning it on covers every round (the rounds' own Scoring Type can then take it off one by one). */
export const gpsSwitchValues = (on: boolean): SetupValues => (on ? { gpsScoring: true, teesAndPins: "setters", gpsOnRounds: {} } : { gpsScoring: false });

/** What one round's Scoring Type writes when it turns GPS on or off for that round only. `covered` = the keys of the
 *  rounds GPS can cover (gpsRounds). The last round turned off turns the trip's switch off too. */
export function gpsRoundValues(values: SetupValues, covered: string[], key: string, on: boolean): SetupValues {
  const now = Object.fromEntries(covered.map((k) => [k, gpsRoundOn(values, k)]));
  now[key] = on;
  const picked = Object.fromEntries(Object.entries(now).filter(([, v]) => v));
  if (!Object.keys(picked).length) return { gpsScoring: false, gpsOnRounds: {} };
  return { gpsScoring: true, gpsOnRounds: picked, ...(values.gpsScoring === true ? {} : { teesAndPins: "setters" }) };
}

export type PinSetterWarning = { key: string; round: number; time: string };
const minutes = (from: string, to: string) => (Date.parse(`${to}:00Z`) - Date.parse(`${from}:00Z`)) / 60_000;

/**
 * The GPS round that tees off within the hour while nobody is a pin setter (owner 2026-12-30: an hour before, not when
 * the trip is opened). `nowLocal` = the trip's own clock, "YYYY-MM-DDTHH:mm". No tee time on the round = no warning.
 */
export function pinSetterWarning(tripId: string, values: SetupValues, basis: SetupBasis, list: unknown, nowLocal: string): PinSetterWarning | null {
  if (values.gpsScoring !== true || (Array.isArray(values.pinSetters) && values.pinSetters.length)) return null;
  const covered = new Set(gpsRounds(values, basis, list).filter((r) => gpsRoundOn(values, r.key)).map((r) => r.number));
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
