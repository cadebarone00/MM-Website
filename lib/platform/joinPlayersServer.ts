import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { sortJoinPlayers, type JoinPlayer } from "./joinPlayers.ts";
import type { EventKind } from "./eventInvites.ts";

/** Most faces anyone needs on a Join page's list (a trip is at most 100 players). */
const MAX = 200;

/**
 * Who's in a Trip / Tourney / League (the Join page; spec "Join pages", owner 2026-12-16). Only call this for someone
 * holding a working invite (a valid link / code, or their own friend invite). Trip = accepted members; Tourney / League =
 * players who haven't left, plus the organizer. Photos follow the profile rule: yours always, others only if Public.
 * Any read error = [] (the page just shows no Who's in row).
 */
export async function eventPlayers(kind: EventKind, eventId: string, viewerId: string | null): Promise<JoinPlayer[]> {
  try {
    const db = createSupabaseServiceRoleClient();
    // [person id for the photo, the shown name or null = use the profile's name, organizer]
    let rows: { id: string; profileId: string | null; name: string | null; organizer: boolean }[] = [];
    if (kind === "trip") {
      const { data, error } = await db.from("golf_trip_members").select("id, profile_id, display_name, role")
        .eq("golf_trip_id", eventId).eq("invitation_status", "accepted").limit(MAX);
      if (error || !data) return [];
      rows = (data as { id: string; profile_id: string | null; display_name: string; role: string }[])
        .map((m) => ({ id: m.profile_id ?? m.id, profileId: m.profile_id, name: m.display_name, organizer: m.role === "organizer" }));
    } else {
      const event = kind === "tourney" ? { table: "code_tournaments", players: "code_tournament_players", key: "tournament_id" } : { table: "leagues", players: "league_players", key: "league_id" };
      const [head, players] = await Promise.all([
        db.from(event.table).select("organizer").eq("id", eventId).maybeSingle(),
        db.from(event.players).select("profile_id").eq(event.key, eventId).is("left_at", null).limit(MAX),
      ]);
      if (head.error || !head.data || players.error || !players.data) return [];
      const organizer = (head.data as { organizer: string }).organizer;
      const ids = new Set([organizer, ...(players.data as { profile_id: string }[]).map((p) => p.profile_id)]);
      rows = [...ids].map((id) => ({ id, profileId: id, name: null, organizer: id === organizer }));
    }
    const ids = rows.map((r) => r.profileId).filter((id): id is string => !!id);
    const people = new Map<string, { name: string; photo: string | null; gone: boolean; username: string | null }>();
    if (ids.length) {
      const { data } = await db.from("profiles").select("id, display_name, username, avatar_path, rounds_visibility, deleted_at").in("id", ids);
      for (const p of (data ?? []) as { id: string; display_name: string | null; username: string | null; avatar_path: string | null; rounds_visibility: string | null; deleted_at: string | null }[]) {
        people.set(p.id, { name: p.display_name ?? "", gone: !!p.deleted_at, username: p.username,
          photo: p.id === viewerId || p.rounds_visibility === "public" ? profilePhotoUrl(p.avatar_path) : null });
      }
    }
    const list: JoinPlayer[] = [];
    for (const r of rows) {
      const person = r.profileId ? people.get(r.profileId) : undefined;
      if (person?.gone) continue;
      const name = (r.name ?? person?.name ?? "").trim();
      if (!name) continue;
      list.push({ id: r.id, name, photo: person?.photo ?? null, organizer: r.organizer, username: person?.username ?? null });
    }
    return sortJoinPlayers(list);
  } catch (error) {
    console.error("eventPlayers failed:", error instanceof Error ? error.message : error);
    return [];
  }
}
