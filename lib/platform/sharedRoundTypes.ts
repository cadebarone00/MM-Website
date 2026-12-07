import type { PersonalRoundSetup } from "./personalRound.ts";
import type { HoleInput } from "./roundGames.ts";
import type { ShotResult } from "./playerRounds.ts";

/**
 * A round with friends as the server sends it (supabase/shared_rounds.sql + shared_round_scorekeeper.sql). Types only,
 * so screens on the website and in the Expo app can use them without the server code (sharedRoundsServer.ts re-exports them).
 */
export type SharedPlayerStatus = "invited" | "joined" | "declined" | "removed";
export interface SharedRound {
  id: string; host: string; status: "live" | "ended"; setup: PersonalRoundSetup; startedAt: string;
  /** submittedAt: an Everyone round player submitted their own card (shared_round_own_scores.sql; missing before it). */
  players: { profileId: string; name: string; position: number; status: SharedPlayerStatus; submittedAt?: string | null }[];
  holes: { profileId: string; hole: number; strokes: number | null; putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null }[];
  /** Missing until shared_round_scorekeeper.sql is run. */
  guestHoles?: { guestId: string; hole: number; strokes: number | null }[];
  picks: { hole: number; pick: HoleInput }[];
  /** Each attest partner's copy of the other's score (supabase/shared_round_attest.sql; missing before it). */
  attestHoles?: { attesterId: string; playerId: string; hole: number; strokes: number | null }[];
}
export interface RoundInvite { roundId: string; hostName: string; setup: PersonalRoundSetup; startedAt: string }
