import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import type { SavedGolfTrip } from "./golfTripCreate";
import type { RoundShots, ShotMap } from "./golfGps/shots/share";
import { canWatch } from "./liveRoundWatch";
import { canWatchFacts } from "./liveRoundsServer";
import { liveSettingsRow } from "./liveRoundSettingsServer";
import { savedRoundForKey } from "./roundPostsServer";
import { roundShots, shotMap, WATCH_WAIT_MS, type RoundKey, type RoundPlayer, type ShotMapDeps, type ShotRound, type ShotRow } from "./shotMapApi";
import { course3dFolderOf } from "./tripGpsRounds";
import { COURSES_3D } from "./tripGpsServer";

const db = () => createSupabaseServiceRoleClient();
/** supabase/round_hole_shots.sql isn't run yet: no shots, not an error. */
const MISSING = new Set(["42P01", "PGRST205"]);

async function shotRound(key: RoundKey): Promise<ShotRound | null> {
  if (key.kind === "trip") {
    const { data, error } = await db().from("golf_trip_rounds").select("id, par_course_ref").eq("golf_trip_id", key.id).eq("round_number", key.round).maybeSingle();
    if (error) throw new Error(error.message);
    const row = data as { id: string; par_course_ref: string | null } | null;
    return row && { scope: "trip", roundId: row.id, folder: course3dFolderOf(COURSES_3D, row.par_course_ref) };
  }
  const { data, error } = await db().from("shared_rounds").select("setup").eq("id", key.id).maybeSingle();
  if (error) throw new Error(error.message);
  const row = data as { setup: { course?: { ref?: string } } | null } | null;
  return row && { scope: "play", roundId: key.id, folder: course3dFolderOf(COURSES_3D, row.setup?.course?.ref) };
}

async function shotRows(round: ShotRound, player: string): Promise<ShotRow[]> {
  const { data, error } = await db().from("round_hole_shots").select("hole, shots, updated_at").eq("scope", round.scope).eq("round_id", round.roundId).eq("profile_id", player);
  if (error) { if (MISSING.has(error.code ?? "")) return []; throw new Error(error.message); }
  return (data as { hole: number; shots: unknown; updated_at: string }[]).map((r) => ({ hole: r.hole, shots: r.shots, updatedAt: r.updated_at }));
}

/** Everyone on the round, by the name its scorecards use. A trip's groups are that round's playing groups. */
async function roundPlayers(key: RoundKey, round: ShotRound, player: string): Promise<RoundPlayer[]> {
  if (key.kind === "play") {
    const { data, error } = await db().from("shared_round_players").select("profile_id, position").eq("round_id", key.id).eq("status", "joined").order("position");
    if (error) throw new Error(error.message);
    const ids = (data as { profile_id: string }[]).map((r) => r.profile_id);
    const names = ids.length ? await db().from("profiles").select("id, display_name").in("id", ids) : { data: [], error: null };
    if (names.error) throw new Error(names.error.message);
    const byId = new Map((names.data as { id: string; display_name: string }[]).map((r) => [r.id, r.display_name]));
    return ids.map((id) => ({ id, name: byId.get(id) ?? "Player", group: true }));
  }
  const [members, groups] = await Promise.all([
    db().from("golf_trip_members").select("profile_id, display_name").eq("golf_trip_id", key.id).eq("invitation_status", "accepted").not("profile_id", "is", null).order("created_at"),
    db().from("scoring_groups").select("id").eq("golf_trip_round_id", round.roundId),
  ]);
  if (members.error || groups.error) throw new Error((members.error ?? groups.error)!.message);
  const groupIds = (groups.data as { id: string }[]).map((g) => g.id);
  const seats = groupIds.length ? await db().from("scoring_group_players").select("group_id, profile_id").in("group_id", groupIds) : { data: [], error: null };
  if (seats.error) throw new Error(seats.error.message);
  const groupOf = new Map((seats.data as { group_id: string; profile_id: string }[]).map((s) => [s.profile_id, s.group_id])), mine = groupOf.get(player);
  return (members.data as { profile_id: string; display_name: string }[]).map((m) => ({ id: m.profile_id, name: m.display_name,
    group: m.profile_id === player || (!!mine && groupOf.get(m.profile_id) === mine) }));
}

export function shotMapDeps(request: Request): ShotMapDeps {
  return {
    viewerId: () => getCurrentProfileForRequest(request).then(tripProfileId),
    async onTrip(viewer, tripId) {
      const { data, error } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", tripId).eq("profile_id", viewer).eq("invitation_status", "accepted").limit(1);
      return !error && !!data?.length;
    },
    // The same rule as opening the round (roundPostsServer.ts loadRoundPost): may watch them, and it isn't a Private round.
    async mayWatch(viewer, player, key) {
      const facts = await canWatchFacts(viewer, player);
      if (!facts || !canWatch(facts)) return false;
      const [saved, live] = await Promise.all([savedRoundForKey(player, key), liveSettingsRow(player, key)]);
      return !saved?.round_private && !live?.round_private;
    },
    round: shotRound,
    rows: shotRows,
    players: roundPlayers,
  };
}

/** Balata Live: a stand-in player's ("p3") shots on one round (`everyone` = with the others on it), once the TV is done keeping them back. */
export async function loadWatchShotMap(code: string, player: string, round: number, everyone: true): Promise<RoundShots | null>;
export async function loadWatchShotMap(code: string, player: string, round: number, everyone?: false): Promise<ShotMap | null>;
export async function loadWatchShotMap(code: string, player: string, round: number, everyone = false): Promise<ShotMap | RoundShots | null> {
  const { data, error } = await db().rpc("find_watch_code", { p_code: code });
  const found = data as { kind: string; id: string; organizer: string | null } | null;
  if (error || found?.kind !== "trip" || !found.organizer) return null;
  const { data: trip } = await db().rpc("get_golf_trip", { p_profile: found.organizer, p_trip: found.id });
  if (!trip) return null;
  // The same stand-ins as the watch page (spectatorTrip): accepted players in join order.
  const accepted = (trip as SavedGolfTrip).members.filter((m) => m.invitationStatus === "accepted" && m.profileId);
  const profileId = accepted[Number(player.slice(1)) - 1]?.profileId;
  const key = { kind: "trip" as const, id: found.id, round };
  const at = profileId ? await shotRound(key) : null;
  if (!profileId || !at?.folder) return null;
  const before = Date.now() - WATCH_WAIT_MS;
  if (everyone) {
    const people = await Promise.all((await roundPlayers(key, at, profileId)).map(async (p) => ({ ...p, rows: await shotRows(at, p.id) })));
    const all = roundShots(at.folder, true, profileId, people, before);
    return all.players.length ? all : null;
  }
  const map = shotMap(at.folder, await shotRows(at, profileId), before);
  return map.holes.length ? map : null;
}
