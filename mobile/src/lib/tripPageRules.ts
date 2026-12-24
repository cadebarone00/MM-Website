import type { JoinLink } from "@/lib/platform/golfTripJoinLinks";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import type { TripStatsView } from "~/components/trips/TripStats.tsx";
import type { CountingRoundView } from "~/components/trips/CountingScoresCard.tsx";
import type { TripHomeData } from "@/lib/platform/tripHome";
import { tripModForCode, type TripMod } from "@/lib/platform/tripMods";

// The trip page's rules (project_specs.md Golf Trips part 2c), with no phone code so they can be tested.

/** The server's trip page data (lib/platform/tripPageData.ts, which is server-only, so the shape is restated here). */
/** The imported trip's results (lib/platform/importedTripPresentation.ts ImportedTripView, restated: the parts the app shows). */
export type ImportedTripView = {
  /** The teams' colors picked when importing (owner 2026-12-14). */
  teamColors?: [string | null, string | null];
  previewMatch: GolfMatchPreview; roundFormats: Record<string, string>; competitionType: { individual: string | null; team: string | null };
  teamNames: [string, string] | null; tripStats: TripStatsView | null; headline: { team: string | null; champion: string | null };
  /** Counting Scores rounds (owner 2026-12-08); absent from servers before that. */
  countingRounds?: CountingRoundView[];
  /** Per round: kept stats (owner 2026-12-17); absent from servers before that. */
  roundStats?: Record<string, boolean>;
};
/** imported: a past trip brought in with Import past trip — its results (worked out on the server), read only. */
/** `mod`: the trip's Mod, its own or its trip folder's (owner 2026-12-24); absent from older servers. */
export type ImportedTripData = { status: "imported"; savedTrip: SavedGolfTrip; view?: ImportedTripView; mod?: TripMod | null };
export type TripPageData = { status: "signed-out" } | { status: "not-found" } | ImportedTripData | ({ status: "live"; mod?: TripMod | null } & TripHomeData);

/** What the trip page shows (project_specs.md Golf Trips part 2c): loading, the trip, an imported trip, or a problem. */
export type TripPageState =
  | { kind: "loading" }
  | { kind: "live"; data: Extract<TripPageData, { status: "live" }> }
  | { kind: "imported"; name: string; data: ImportedTripData }
  | { kind: "not-found" }
  | { kind: "signed-out" }
  | { kind: "error"; message: string };

const NOT_FOUND = "Trip not found.";
const SIGNED_OUT = /sign in/i;

/** The server's answer for /api/app/golf-trips/<id> as a page state. */
export function tripPageState(result: { ok: true; data: TripPageData } | { ok: false; error: string }): TripPageState {
  if (!result.ok) {
    if (result.error === NOT_FOUND) return { kind: "not-found" };
    if (SIGNED_OUT.test(result.error)) return { kind: "signed-out" };
    return { kind: "error", message: result.error };
  }
  const data = result.data;
  if (data.status === "live") return { kind: "live", data };
  if (data.status === "imported") return { kind: "imported", name: data.savedTrip.trip.name, data };
  if (data.status === "signed-out") return { kind: "signed-out" };
  return { kind: "not-found" };
}

/**
 * Home's invite box: the organizer's Trip link (spec "Invites cleanup" 2026-12-06). "hidden" = not the organizer (the
 * server says 403), so Home shows Invite friends instead (only when players may invite).
 */
export type InviteLinkState = { status: "loading" } | { status: "ok"; link: JoinLink } | { status: "off" } | { status: "hidden" } | { status: "error"; message: string };

export function inviteLinkState(status: number, body: (Partial<JoinLink> & { error?: string }) | null): InviteLinkState {
  if (status >= 200 && status < 300 && body?.url && body.code) return { status: "ok", link: body as JoinLink };
  if (status === 503) return { status: "off" };
  if (status === 403) return { status: "hidden" };
  if (status === 0) return { status: "error", message: "Couldn't reach Balata. Check your connection." };
  return { status: "error", message: body?.error || "Couldn't get the invite link. Try again." };
}


/** The page wears the Maroon Masters look (owner 2026-12-24): the server's Mod (the trip's own or its folder's, so every
 *  Maroon Masters year), or, from an older server, the trip's own code. */
export function pageMaroonMod(state: TripPageState): boolean {
  if (state.kind !== "live" && state.kind !== "imported") return false;
  const data = state.data;
  return data.mod === "maroon-masters" || tripModForCode(data.savedTrip.trip.trip_code) === "maroon-masters";
}
