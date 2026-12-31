import { roundCountsForHandicap } from "./predictBets.ts";
import { defaultRoundComp, groupSizeOf, type RoundCompSettings } from "./roundCompetition.ts";
import type { SetupBasis } from "./savedTripSetup.ts";
import { teamWinOf } from "./teamWin.ts";
import { addRoundSlot, moveRoundSlot } from "./tripRoundSlots.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import { sideGameOnRound } from "./tripSideGames.ts";

/**
 * Golf Schedule → Save round (project_specs.md "Golf Schedule — Add Round + a round screen"). The one settings patch
 * that saves a trip round, shared by the app's round screen and the website's trip page so both save the same way.
 * Pure; tested.
 */
export type RoundCourse = { ref: string | null; name: string; place: string; par: number | null };
export type RoundSaveInput = {
  /** The round being edited; null = a new round. */
  key: string | null;
  /** Golf day index the round should be on. */
  day: number;
  course: RoundCourse;
  tee: string | null;
  /** Rating and slope looked up for `tee` this time, if any. */
  teeFacts?: { rating?: number | null; slope?: number | null; yards?: number | null };
  teeTimes: string[];
  /** Each group's size (2, 3 or 4), in the same order as `teeTimes` (owner 2026-12-31). Left out (the website's round editor) = the saved sizes are untouched. */
  groupSizes?: number[];
  /** 1 to 18 (Hole 1, Hole 10 or a Shotgun hole). */
  startHole: number;
  /** The trip has an individual or team competition. */
  competitive: boolean;
  /** Accepted players, for a new round's default format. */
  players: number;
  comp: RoundCompSettings;
  inComp: boolean;
  /** "Counts for Individual" (owner 2026-12-29). Left out (the website's round editor) = the saved switch is untouched. */
  inIndi?: boolean;
  skins: boolean;
  drive: boolean;
  pin: boolean;
};

/** The settings patch that saves this round on top of `latest`, and the key it ends up under. Null = that day is full. */
export function roundSavePatch(latest: Record<string, unknown>, basis: SetupBasis, input: RoundSaveInput): { patch: Record<string, unknown>; key: string } | null {
  const { key, day, course, tee, teeTimes, startHole, competitive, players, comp, inComp, skins, drive, pin } = input;
  // 1. Where the round goes: a new slot, the same one, or a new day (settings carried).
  let patch: Record<string, unknown> = {};
  let target = key;
  if (!key) {
    const added = addRoundSlot(latest, basis, day);
    if (!added) return null;
    target = added.key; patch = added.patch;
  } else if (day !== Number(key.split("-")[0])) {
    const moved = moveRoundSlot(latest, basis, key, day);
    if (!moved) return null;
    target = moved.key; patch = moved.patch;
  }
  const at = target!;
  const merged = { ...latest, ...patch };
  const field = (name: string) => ({ ...((merged[name] as object) ?? {}) });
  patch.pickedCourses = { ...field("pickedCourses"), [at]: course.ref ? { ref: course.ref, name: course.name.trim(), place: course.place, par: course.par, ...(tee ? { settings: { tees: tee } } : {}) } : { name: course.name.trim() } };
  // The tee's rating and slope go with it, for the round box (owner 2026-12-16); kept from before when not looked up this time.
  // Yardage too (owner 2026-12-23), for the date / course / tee line on the player's round sheet.
  const before = (latest.roundTees as Record<string, { tee?: string | null; rating?: number | null; slope?: number | null; yards?: number | null }> | undefined)?.[key ?? ""];
  const looked = tee ? input.teeFacts : undefined;
  const rating = looked?.rating ?? (before?.tee === tee ? before?.rating : null) ?? null;
  const slope = looked?.slope ?? (before?.tee === tee ? before?.slope : null) ?? null;
  const yards = looked?.yards ?? (before?.tee === tee ? before?.yards : null) ?? null;
  patch.roundTees = { ...field("roundTees"), [at]: { tee, perHole: false, holeTees: {}, ...(rating != null ? { rating } : {}), ...(slope != null ? { slope } : {}), ...(yards != null ? { yards } : {}) } };
  patch.teeTimes = { ...field("teeTimes"), [at]: teeTimes };
  if (input.groupSizes) patch.groupSizes = { ...field("groupSizes"), [at]: teeTimes.map((_, group) => groupSizeOf(input.groupSizes, group)) };
  patch.roundStartHoles = { ...field("roundStartHoles"), [at]: startHole };
  const comps = latest.localCompetitionType as { individual?: string | null; team?: string | null } | undefined;
  const teamCompEdits = competitive && !!comps?.team;
  // Team won on strokes (owner 2026-12-16): a round only needs whether it counts and Gross or Net; no match settings.
  const strokesComp = teamCompEdits && teamWinOf(latest).by !== "points";
  if (teamCompEdits) {
    // The Comp tab's settings: in the competition = its format saved; "None" = left out (same as Team Competition's round box).
    const formats = field("compFormats") as Record<string, RoundCompSettings>;
    // Won on strokes: everyone plays their own ball, so a team-ball format left from before (Scramble, Alt Shot)
    // becomes Singles stroke play (owner 2026-12-16: the format picker is hidden in this mode).
    const draft = strokesComp && !roundCountsForHandicap(comp.format) ? { ...comp, format: "Singles" as const, matchType: "Stroke Play" as const } : comp;
    if (inComp) formats[at] = draft; else delete formats[at];
    patch.compFormats = formats;
    patch.compRounds = { ...field("compRounds"), [at]: inComp };
  } else if (competitive) patch.compFormats = { ...field("compFormats"), [at]: { ...((latest.compFormats as Record<string, RoundCompSettings> | undefined)?.[key ?? ""] ?? defaultRoundComp(players)), format: comp.format } };
  if (competitive && input.inIndi !== undefined) patch.indiRounds = { ...field("indiRounds"), [at]: input.inIndi };
  // Turning Skins on for the first round (owner 2026-12-17): only this round, so every other round is set off
  // (a round with no setting counts as on once Skins is on).
  const firstSkins = skins && latest.skinsOn !== true;
  const others = firstSkins ? Object.fromEntries(tripSchedule(latest, basis).slots.filter((s) => s.key !== at).map((s) => [s.key, false])) : {};
  patch.skinsRounds = { ...(firstSkins ? others : field("skinsRounds")), [at]: skins };
  if (firstSkins) patch.skinsOn = true;
  patch.driveRounds = { ...field("driveRounds"), [at]: drive };
  patch.pinRounds = { ...field("pinRounds"), [at]: pin };
  return { patch, key: at };
}

/** What a round shows when its panel opens: the saved settings for `key`, or the app's starting settings for a new round. */
export function roundSaveDefaults(values: Record<string, unknown>, key: string | null, players: number): Pick<RoundSaveInput, "comp" | "inComp" | "skins" | "drive" | "pin"> & { inIndi: boolean } {
  return {
    inIndi: !key || (values.indiRounds as Record<string, boolean> | undefined)?.[key] !== false,
    comp: (key ? (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[key] : undefined) ?? defaultRoundComp(players),
    inComp: !key || (values.compRounds as Record<string, boolean> | undefined)?.[key] !== false,
    // Same rule as the Games tab (lib/platform/tripSkins.ts): with Skins on, a round is in unless switched off.
    skins: !!key && values.skinsOn === true && (values.skinsRounds as Record<string, boolean> | undefined)?.[key] !== false,
    drive: sideGameOnRound(values, "drive", key),
    pin: sideGameOnRound(values, "pin", key),
  };
}
