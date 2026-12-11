import type { GolfTripDraft } from "@/lib/platform/golfTripDraft";
import { MAROON_ROUND_ORDER } from "@/lib/platform/tripFormatPresets";

/**
 * The app's Trip Builder pages (owner 2026-12-08, project_specs.md "Trip builder: new page order"), in order. Everyone on a
 * trip plays (no "Are you all competing?"). The website's builder keeps its own pages (lib/platform/tripBuilderSteps.ts).
 */
export const APP_TRIP_STEPS = ["basics", "dates", "players", "compete", "won", "golf", "lodging", "features"] as const;
export type AppTripStep = (typeof APP_TRIP_STEPS)[number];

/** "How is it won?" (owner 2026-12-10) always shows: Pairs pick Match play or Score there. */
export const wonHasQuestions = (draft?: GolfTripDraft) => { void draft; return true; };
const skipped = (step: AppTripStep, draft?: GolfTripDraft) => step === "won" && !wonHasQuestions(draft);
export const appNextStep = (step: AppTripStep, draft?: GolfTripDraft): AppTripStep | "create" => {
  let i = APP_TRIP_STEPS.indexOf(step) + 1;
  while (APP_TRIP_STEPS[i] && skipped(APP_TRIP_STEPS[i], draft)) i++;
  return APP_TRIP_STEPS[i] ?? "create";
};
export const appPreviousStep = (step: AppTripStep, draft?: GolfTripDraft): AppTripStep | "start" => {
  let i = APP_TRIP_STEPS.indexOf(step) - 1;
  while (i >= 0 && skipped(APP_TRIP_STEPS[i], draft)) i--;
  return APP_TRIP_STEPS[i] ?? "start";
};

export type CompeteType = "individual" | "team" | "both";
export const competeTypeOf = (draft: GolfTripDraft): CompeteType | null =>
  draft.competeType === "individual" || draft.competeType === "team" || draft.competeType === "both" ? draft.competeType : null;
/** Team or Both: the rounds get a format each. */
export const hasTeamSide = (draft: GolfTripDraft) => { const c = competeTypeOf(draft); return c === "team" || c === "both"; };

/** Pairs rounds: the two-player formats (owner 2026-12-08). */
export const PAIR_FORMATS = ["Fourball", "Alternate Shot", "Chapman", "Scramble", "Shamble"] as const;
export const isPairsDraft = (draft: GolfTripDraft) => hasTeamSide(draft) && draft.teamStructure === "pairs";

/** A round's starting format: Team (or any Pairs trip) → Fourball; Both → the Balata Style order; Individual → none. */
export function startingRoundFormat(compete: CompeteType | null, index: number, pairs = false): string {
  if (compete === "team" || (pairs && compete === "both")) return "Fourball";
  if (compete === "both") return MAROON_ROUND_ORDER[index] ?? "Singles";
  return "";
}

/**
 * The trip features on the last page, and whether each starts on (owner 2026-12-08: all on except Handicaps). Player
 * Stats moved to the Golf step (owner 2026-12-09): a Stats switch for all rounds, top right, and one per round.
 */
export const TRIP_FEATURES = [
  { key: "featurePredict", label: "Predict", starts: true },
  { key: "featureHandicaps", label: "Handicaps", starts: false },
  { key: "featureSkins", label: "Skins", starts: true },
] as const;
/** The features as they start (Skip for now saves these). */
export const startingFeatures = (): Record<string, string> => Object.fromEntries(TRIP_FEATURES.map((f) => [f.key, f.starts ? "on" : "off"]));
export const featureOn = (draft: GolfTripDraft, key: (typeof TRIP_FEATURES)[number]["key"]) =>
  draft[key] === "on" ? true : draft[key] === "off" ? false : TRIP_FEATURES.find((f) => f.key === key)!.starts;

/** Golf step (owner 2026-12-09): a round's Stats switch (`round<n>Stats` = "off" when off; on to start). */
export const roundStatsOn = (draft: GolfTripDraft, round: number) => draft[`round${round}Stats`] !== "off";
/** The top switch: on while any round has stats. Flipping it sets every round. */
export const allRoundStatsOn = (draft: GolfTripDraft, rounds: number[]) => rounds.some((n) => roundStatsOn(draft, n));
export const setAllRoundStats = (rounds: number[], on: boolean): Record<string, string> => Object.fromEntries(rounds.map((n) => [`round${n}Stats`, on ? "" : "off"]));
