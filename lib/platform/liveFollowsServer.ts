import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { followerSummary, type FollowEventKind, type FollowPerson, type FollowerSummary } from "./liveFollows.ts";

/** Balata Live → Follow on the server (project_specs.md "Balata Live — Follow"; supabase/live_follows.sql). */

export type FollowEvent = { kind: FollowEventKind; id: string };
export type FollowWho = { profileId: string | null };
export type FollowState = { following: boolean; count: number; signedIn: boolean; member: boolean };
type Missing = "not_installed";

const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
const db = () => createSupabaseServiceRoleClient();
const missing = (error: { code?: string } | null) => !!error && MISSING.has(error.code ?? "");

/** The event behind a watch code (Private events have none). */
export async function eventForCode(code: string): Promise<FollowEvent | null | Missing> {
  const { data, error } = await db().rpc("find_watch_code", { p_code: code });
  if (error) return missing(error) ? "not_installed" : null;
  const found = data as { kind?: string; id?: string } | null;
  return found?.id && (found.kind === "trip" || found.kind === "tournament" || found.kind === "league") ? { kind: found.kind, id: found.id } : null;
}

/** On the event itself: a trip's accepted member, a tournament / league organizer. They don't follow their own event. */
export async function isEventMember(event: FollowEvent, profileId: string | null): Promise<boolean> {
  if (!profileId) return false;
  if (event.kind === "trip") {
    const { data } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", event.id).eq("profile_id", profileId).eq("invitation_status", "accepted").maybeSingle();
    return !!data;
  }
  const { data } = await db().from(event.kind === "tournament" ? "code_tournaments" : "leagues").select("organizer").eq("id", event.id).maybeSingle();
  return (data as { organizer?: string } | null)?.organizer === profileId;
}

async function countFollows(event: FollowEvent): Promise<number | Missing> {
  const { count, error } = await db().from("live_follows").select("id", { count: "exact", head: true }).eq("event_kind", event.kind).eq("event_id", event.id);
  if (error) return missing(error) ? "not_installed" : 0;
  return count ?? 0;
}

export async function followState(event: FollowEvent, who: FollowWho): Promise<FollowState | Missing> {
  const [count, member] = await Promise.all([countFollows(event), isEventMember(event, who.profileId)]);
  if (count === "not_installed") return "not_installed";
  let following = false;
  if (who.profileId) {
    const { data } = await db().from("live_follows").select("id").eq("event_kind", event.kind).eq("event_id", event.id).eq("profile_id", who.profileId).maybeSingle();
    following = !!data;
  }
  return { following, count, signedIn: !!who.profileId, member };
}

/** Following needs an account (owner 2026-12-16): signed out, nothing is saved. */
export async function follow(event: FollowEvent, who: FollowWho): Promise<FollowState | "signed_out" | "member" | "failed" | Missing> {
  if (!who.profileId) return "signed_out";
  if (await isEventMember(event, who.profileId)) return "member";
  const { error } = await db().from("live_follows").upsert({ event_kind: event.kind, event_id: event.id, profile_id: who.profileId }, { onConflict: "event_kind,event_id,profile_id", ignoreDuplicates: true });
  if (error) return missing(error) ? "not_installed" : "failed";
  return followState(event, who);
}

export async function unfollow(event: FollowEvent, who: FollowWho): Promise<FollowState | Missing> {
  if (who.profileId) {
    const { error } = await db().from("live_follows").delete().eq("event_kind", event.kind).eq("event_id", event.id).eq("profile_id", who.profileId);
    if (error && missing(error)) return "not_installed";
  }
  return followState(event, who);
}

/** A trip's followers for Home: the count, the newest 3 faces, and (all) every account follower. Photos follow the profile rule. */
export async function tripFollowers(tripId: string, all: boolean): Promise<(FollowerSummary & { list?: FollowPerson[] }) | Missing> {
  const event: FollowEvent = { kind: "trip", id: tripId };
  const count = await countFollows(event);
  if (count === "not_installed") return "not_installed";
  const { data, error } = await db().from("live_follows").select("profile_id, created_at").eq("event_kind", "trip").eq("event_id", tripId)
    .order("created_at", { ascending: false }).limit(all ? 500 : 10);
  if (error) return missing(error) ? "not_installed" : { count, people: [] };
  const rows = ((data ?? []) as { profile_id: string; created_at: string }[]).map((r) => ({ profileId: r.profile_id, createdAt: r.created_at }));
  const people = await peopleFor(rows.map((r) => r.profileId));
  const summary = followerSummary(rows, people, count);
  return all ? { ...summary, list: rows.flatMap((r) => people.get(r.profileId) ? [people.get(r.profileId)!] : []) } : summary;
}

async function peopleFor(ids: string[]): Promise<Map<string, FollowPerson>> {
  if (!ids.length) return new Map();
  const { data } = await db().from("profiles").select("id, display_name, username, avatar_path, rounds_visibility").in("id", ids).is("deleted_at", null);
  return new Map(((data ?? []) as { id: string; display_name: string | null; username: string | null; avatar_path: string | null; rounds_visibility: string | null }[])
    .map((p) => [p.id, { profileId: p.id, name: p.display_name || p.username || "Golfer", username: p.username,
      photoUrl: p.rounds_visibility === "public" ? profilePhotoUrl(p.avatar_path) : null }]));
}

/** Everyone following this event (pushes). */
export async function followerProfileIds(event: FollowEvent): Promise<string[]> {
  const { data, error } = await db().from("live_follows").select("profile_id").eq("event_kind", event.kind).eq("event_id", event.id);
  if (error) return [];
  return ((data ?? []) as { profile_id: string }[]).map((r) => r.profile_id);
}

/** Claim a follower update for this event + moment; true only for the first caller (live_follow_notices). */
export async function claimNotice(event: FollowEvent, notice: string): Promise<boolean> {
  const { data, error } = await db().from("live_follow_notices").upsert({ event_kind: event.kind, event_id: event.id, notice }, { onConflict: "event_kind,event_id,notice", ignoreDuplicates: true }).select("notice");
  return !error && Array.isArray(data) && data.length === 1;
}
