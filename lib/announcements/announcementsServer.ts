import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sendPushToEveryone } from "@/lib/notifications/pushServer";
import { announcementFromRow, announcementRow, announcementsFor, pushDue, type Announcement, type AnnouncementInput, type AppAnnouncement } from "./announcements.ts";

/**
 * Announcements on the server (project_specs.md "Feature: Announcements"; supabase/app_announcements.sql). Service role
 * only; callers check who's asking first (signed in for the app, platform admin for the admin page). Before the SQL is
 * run every call answers "not_installed" and the app simply shows nothing.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205"]);
export type Load<T> = { status: "ok"; value: T } | { status: "not_installed" } | { status: "failed" };
const fail = (code?: string): { status: "not_installed" } | { status: "failed" } => (MISSING.has(code ?? "") ? { status: "not_installed" } : { status: "failed" });

/** What this person should see now (showing, not seen, or due again). */
export async function announcementsForProfile(profileId: string, now = Date.now()): Promise<Load<AppAnnouncement[]>> {
  const nowIso = new Date(now).toISOString();
  const { data, error } = await db().from("app_announcements").select("*").is("archived_at", null).lte("starts_at", nowIso).gt("ends_at", nowIso).limit(20);
  if (error) return fail(error.code);
  const all = (data ?? []).map((row) => announcementFromRow(row as Record<string, unknown>));
  if (!all.length) return { status: "ok", value: [] };
  const views = await db().from("app_announcement_views").select("announcement_id, seen_at").eq("profile_id", profileId).in("announcement_id", all.map((a) => a.id));
  if (views.error) return fail(views.error.code);
  const seen = new Map(((views.data ?? []) as { announcement_id: string; seen_at: string }[]).map((v) => [v.announcement_id, v.seen_at]));
  return { status: "ok", value: announcementsFor(all, seen, now) };
}

/** The app showed it: remember (again) when. */
export async function markAnnouncementSeen(profileId: string, id: string): Promise<"ok" | "not_installed" | "failed"> {
  const { error } = await db().from("app_announcement_views").upsert({ announcement_id: id, profile_id: profileId, seen_at: new Date().toISOString() });
  return error ? (MISSING.has(error.code ?? "") ? "not_installed" : "failed") : "ok";
}

// ----------------------------------------------------------------------------------------------- admin page

export async function listAnnouncements(): Promise<Load<(Announcement & { views: number })[]>> {
  const { data, error } = await db().from("app_announcements").select("*").order("starts_at", { ascending: false }).limit(200);
  if (error) return fail(error.code);
  const all = (data ?? []).map((row) => announcementFromRow(row as Record<string, unknown>));
  const counts = new Map<string, number>();
  if (all.length) {
    const views = await db().from("app_announcement_views").select("announcement_id").in("announcement_id", all.map((a) => a.id));
    for (const v of (views.data ?? []) as { announcement_id: string }[]) counts.set(v.announcement_id, (counts.get(v.announcement_id) ?? 0) + 1);
  }
  return { status: "ok", value: all.map((a) => ({ ...a, views: counts.get(a.id) ?? 0 })) };
}

export async function saveAnnouncement(actorId: string, input: AnnouncementInput, id?: string): Promise<Load<Announcement>> {
  const row = announcementRow(input);
  const query = id
    ? db().from("app_announcements").update(row).eq("id", id).select("*").maybeSingle()
    : db().from("app_announcements").insert({ ...row, created_by: actorId }).select("*").maybeSingle();
  const { data, error } = await query;
  if (error) return fail(error.code);
  return data ? { status: "ok", value: announcementFromRow(data as Record<string, unknown>) } : { status: "failed" };
}

export async function archiveAnnouncement(id: string, archived: boolean): Promise<"ok" | "not_installed" | "failed"> {
  const { error } = await db().from("app_announcements").update({ archived_at: archived ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", id);
  return error ? (MISSING.has(error.code ?? "") ? "not_installed" : "failed") : "ok";
}

// ----------------------------------------------------------------------------------------------- push at start

/** The 5-minute timer: send each checked announcement's lock-screen push once, when it starts. Returns phones reached. */
export async function sendAnnouncementPushes(now = Date.now()): Promise<number> {
  const nowIso = new Date(now).toISOString();
  const { data, error } = await db().from("app_announcements").select("*").eq("push", true).is("pushed_at", null).is("archived_at", null).lte("starts_at", nowIso).gt("ends_at", nowIso).limit(10);
  if (error || !data?.length) return 0;
  let sent = 0;
  for (const announcement of data.map((row) => announcementFromRow(row as Record<string, unknown>))) {
    if (!pushDue(announcement, now)) continue;
    // Claim it first (pushed_at), so two timer runs never both send.
    const claimed = await db().from("app_announcements").update({ pushed_at: nowIso }).eq("id", announcement.id).is("pushed_at", null).select("id");
    if (claimed.error || !claimed.data?.length) continue;
    sent += await sendPushToEveryone({ title: announcement.pushTitle || announcement.title, body: announcement.pushBody || announcement.body }, "/", `announcement:${announcement.id}`);
  }
  return sent;
}
