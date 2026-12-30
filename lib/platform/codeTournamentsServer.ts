import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { LiveVisibility } from "./liveVisibility.ts";
import type { CodeRoundSetup, CodeTournament, CodeTournamentLookup, MyCodeTournament, PublicCodeTournament, TeeSheet, TournamentCut } from "./codeTournaments.ts";

/**
 * Tournaments by code (supabase/tournament_codes.sql). Profile ids always come from the signed-in session — callers pass
 * `user.id`, never a value from the request body. Never import this from a client component.
 * "not_installed" = tournament_codes.sql hasn't been run in this database yet.
 */

export type Result<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "failed"; message?: string };
export type NewRound = { setup: CodeRoundSetup; date: string };

const db = () => createSupabaseServiceRoleClient();
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<Result<T>> {
  const { data, error } = await db().rpc(name, args);
  if (!error) return { ok: true, value: data as T };
  if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01") return { ok: false, code: "not_installed" };
  // 42501 = not allowed, 22023 = bad request: the message is written for players.
  if (error.code === "42501" || error.code === "22023") return { ok: false, code: "refused", message: error.message };
  console.error(`${name} failed:`, error.message);
  return { ok: false, code: "failed" };
}

export const createCodeTournament = (organizer: string, name: string, scoring: "Gross" | "Net", plays: boolean, handicap: number | null, rounds: NewRound[]) =>
  rpc<{ id: string; code: string }>("create_code_tournament", { p_organizer: organizer, p_name: name, p_scoring: scoring, p_plays: plays, p_handicap: handicap, p_rounds: rounds });
export const addCodeTournamentRound = (organizer: string, id: string, round: NewRound) =>
  rpc<number>("add_code_tournament_round", { p_organizer: organizer, p_tournament: id, p_setup: round.setup, p_date: round.date });
export const findCodeTournament = (me: string, code: string) => rpc<CodeTournamentLookup | null>("find_code_tournament", { p_profile: me, p_code: code });
export const joinCodeTournament = (me: string, code: string, handicap: number | null) => rpc<string>("join_code_tournament", { p_profile: me, p_code: code, p_handicap: handicap });
export const getCodeTournament = (me: string, id: string) => rpc<CodeTournament | null>("get_code_tournament", { p_profile: me, p_tournament: id });
/**
 * Scorekeeper in Tourneys (owner 2026-12-30, supabase/tournament_scorekeeper.sql). The tournament with each round's
 * `scoringMode` on it. Before that file is run (or if the read fails) the tournament comes back as it always did, and
 * every round reads Individual or Attesting from the old switch.
 */
export async function getCodeTournamentWithModes(me: string, id: string): Promise<Result<CodeTournament | null>> {
  const found = await getCodeTournament(me, id);
  if (!found.ok || !found.value) return found;
  const modes = await rpc<Record<string, { mode?: unknown; scorekeepers?: unknown } | string> | null>("get_code_tournament_scoring_modes", { p_profile: me, p_tournament: id });
  if (!modes.ok || !modes.value) return found;
  const saved = modes.value;
  return { ok: true, value: { ...found.value, scorekeeperAvailable: true, rounds: found.value.rounds.map((r) => {
    const row = saved[String(r.number)];
    // { mode, scorekeepers }; the first version of the SQL answered with the mode alone.
    const mode = typeof row === "string" ? row : row?.mode;
    const keepers = typeof row === "object" && row && Array.isArray(row.scorekeepers) ? row.scorekeepers.filter((id): id is string => typeof id === "string") : [];
    return mode === "scorekeeper" ? { ...r, scoringMode: "scorekeeper" as const, scorekeepers: keepers } : r;
  }) } };
}
/** The organizer picks how a round is scored: Scorekeeper, Individual or Attesting (until scoring starts in it). */
export const setCodeTournamentScoringMode = (organizer: string, id: string, round: number, mode: string) =>
  rpc<string>("set_code_tournament_scoring_mode", { p_organizer: organizer, p_tournament: id, p_round: round, p_mode: mode });
/** The organizer hands groups' cards to other players: the round's whole list of picked scorekeepers. */
export const setCodeTournamentScorekeepers = (organizer: string, id: string, round: number, keepers: string[]) =>
  rpc<string[]>("set_code_tournament_scorekeepers", { p_organizer: organizer, p_tournament: id, p_round: round, p_keepers: keepers });
/** The scorekeeper writes one hole for a player of their group (their own card too; null clears it). */
export const setCodeTournamentStrokesFor = (keeper: string, id: string, round: number, player: string, hole: number, strokes: number | null) =>
  rpc<null>("set_code_tournament_strokes_for", { p_keeper: keeper, p_tournament: id, p_round: round, p_player: player, p_hole: hole, p_strokes: strokes });
/** The scorekeeper submits every card in their group. */
export const submitCodeTournamentGroup = (keeper: string, id: string, round: number, players: string[]) =>
  rpc<{ status: "submitted"; players: number } | { status: "rejected"; reason: "incomplete"; missing: { profileId: string; holes: number[] }[] }>(
    "submit_code_tournament_group", { p_keeper: keeper, p_tournament: id, p_round: round, p_players: players });
export const listMyCodeTournaments = (me: string) => rpc<MyCodeTournament[]>("list_my_code_tournaments", { p_profile: me });
/** supabase/leave_tourney_league.sql: a player leaves (off their list; everyone else sees no change). Not the organizer. */
export const leaveCodeTournament = (me: string, id: string) => rpc<null>("leave_code_tournament", { p_profile: me, p_tournament: id });
export const setCodeTournamentStrokes = (me: string, id: string, round: number, hole: number, strokes: number | null) =>
  rpc<null>("set_code_tournament_strokes", { p_profile: me, p_tournament: id, p_round: round, p_hole: hole, p_strokes: strokes });
export const submitCodeTournamentCard = (me: string, id: string, round: number, attester: string | null, snapshot: CodeTournament) =>
  rpc<null>("submit_code_tournament_card_checked", { p_profile: me, p_tournament: id, p_round: round, p_attester: attester, p_snapshot: snapshot });
/** supabase/tournament_delete.sql: the organizer deletes the tournament for everyone; its PDF files are removed too. */
export async function deleteCodeTournament(organizer: string, id: string): Promise<Result<null>> {
  const result = await rpc<string[]>("delete_code_tournament", { p_organizer: organizer, p_tournament: id });
  if (!result.ok) return result;
  if (result.value?.length) await db().storage.from("tournament-docs").remove(result.value);
  return { ok: true, value: null };
}
/** supabase/tournament_attests.sql: what I (the attester) entered for the player I keep score for; null strokes clears it. */
export const setCodeTournamentAttest = (attester: string, id: string, round: number, player: string, hole: number, strokes: number | null, snapshot: CodeTournament) =>
  rpc<null>("set_code_tournament_attest_checked", { p_attester: attester, p_tournament: id, p_round: round, p_player: player, p_hole: hole, p_strokes: strokes, p_snapshot: snapshot });
/** supabase/tournament_public.sql: public or private; the public ones (words in the name, course or place; a round's date). */
/** supabase/balata_live_visibility.sql: The Maroon Live, who can watch (organizer only; keeps is_public in step). */
export const setCodeTournamentLive = (organizer: string, id: string, visibility: LiveVisibility, playersCanShare: boolean) =>
  rpc<boolean>("set_live_visibility", { p_profile: organizer, p_kind: "tournament", p_id: id, p_visibility: visibility, p_players_can_share: playersCanShare });
export const setCodeTournamentPublic = (organizer: string, id: string, isPublic: boolean) =>
  rpc<null>("set_code_tournament_public", { p_organizer: organizer, p_tournament: id, p_public: isPublic });
export const searchPublicCodeTournaments = (query: string, date: string | null) => rpc<PublicCodeTournament[]>("search_public_code_tournaments", { p_query: query.slice(0, 60), p_date: date });
/** A public tournament as its organizer reads it (callers strip it for spectators); null if it isn't public. */
export async function getPublicCodeTournament(id: string): Promise<Result<CodeTournament | null>> {
  const organizer = await rpc<string | null>("public_code_tournament_organizer", { p_tournament: id });
  if (!organizer.ok || !organizer.value) return organizer.ok ? { ok: true, value: null } : organizer;
  return getCodeTournament(organizer.value, id);
}
/** supabase/tournament_cuts.sql. Null = no cut. */
export const setCodeTournamentCut = (organizer: string, id: string, cut: TournamentCut | null) =>
  rpc<null>("set_code_tournament_cut", { p_organizer: organizer, p_tournament: id, p_cut: cut });
/** supabase/tournament_tee_sheets.sql. */
export const setCodeTournamentTeeSheet = (organizer: string, id: string, round: number, sheet: TeeSheet) =>
  rpc<null>("set_code_tournament_tee_sheet", { p_organizer: organizer, p_tournament: id, p_round: round, p_sheet: sheet });
export const setCodeTournamentAttestationSetting = (organizer: string, id: string, round: number, required: boolean) =>
  rpc<null>("set_code_tournament_attestation_setting", { p_organizer: organizer, p_tournament: id, p_round: round, p_required: required });
export const endCodeTournament = (organizer: string, id: string) => rpc<null>("end_code_tournament", { p_organizer: organizer, p_tournament: id });
