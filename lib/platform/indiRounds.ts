import { defaultRoundComp, type RoundCompSettings } from "./roundCompetition.ts";
import { OWN_BALL_FORMATS } from "./tripResults/types.ts";

/**
 * Individual comp per round (project_specs.md "Individual comp per round (on/off)", owner 2026-12-29). The ONE rule for
 * whether a round counts for the Individual competition: the trip has an Individual comp, the round is in the competition,
 * its "Counts for Individual" switch is on (`indiRounds`, missing = on), and its team format has everyone playing their
 * own ball the whole way (no Scramble, Alternate Shot, Chapman or Shamble). With no Team comp there is no team format, so
 * the format can't block it. Pure; settings, results and the golf box all read this.
 */
export type IndiRoundState =
  /** Counts. */ | "on"
  /** The organizer switched it off for this round. */ | "off"
  /** The round's team format isn't an own-ball one: can't be on. */ | "format"
  /** The round isn't in the competition at all. */ | "out"
  /** The trip has no Individual comp. */ | "none";

export const INDI_FORMAT_NOTE = "Individual needs everyone playing their own ball. This format doesn't.";
export const INDI_OUT_NOTE = "This round isn't in the competition.";

/** The rule from its pieces (the round screen uses this with its unsaved picks). */
export function indiRoundStateOf(input: { hasIndi: boolean; hasTeam: boolean; inComp: boolean; format: string; switchOn: boolean }): IndiRoundState {
  if (!input.hasIndi) return "none";
  if (!input.inComp) return "out";
  if (input.hasTeam && !OWN_BALL_FORMATS.has(input.format)) return "format";
  return input.switchOn ? "on" : "off";
}

export function indiRoundState(values: Record<string, unknown>, key: string): IndiRoundState {
  const types = (values.localCompetitionType ?? {}) as { individual?: string | null; team?: string | null };
  return indiRoundStateOf({
    hasIndi: !!types.individual, hasTeam: !!types.team,
    inComp: ((values.compRounds ?? {}) as Record<string, boolean>)[key] !== false,
    format: ((values.compFormats ?? {}) as Record<string, RoundCompSettings>)[key]?.format ?? defaultRoundComp(0).format,
    switchOn: ((values.indiRounds ?? {}) as Record<string, boolean>)[key] !== false,
  });
}

/** This round counts for the Individual competition. */
export const indiRoundCounts = (values: Record<string, unknown>, key: string): boolean => indiRoundState(values, key) === "on";
