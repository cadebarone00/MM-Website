import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { friendRoundAudience } from "./liveRoundsServer.ts";
import { drillStatus, type LiveDrillCard } from "./liveDrills.ts";

/**
 * Live drills, server side (docs/superpowers/specs/2026-12-12-live-drills-design.md). supabase/drill_sessions.sql, read
 * and written with the service-role key; the routes check who's signed in. Table not installed = nobody is live.
 */
const db = () => createSupabaseServiceRoleClient();
export type DrillResult<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "not_found" | "failed" };
const failed = (error: { code?: string } | null): DrillResult<never> => ({ ok: false, code: error?.code === "42P01" ? "not_installed" : "failed" });

type SessionRow = { id: string; player: string; drill_id: string; drill_name: string; section: string | null; score: string | null; started_at: string; finished_at: string | null };

/** Tap Start Drill: a new live session for me. */
export async function startDrill(me: string, drill: { drillId: string; drillName: string; section: string | null }): Promise<DrillResult<{ sessionId: string }>> {
  const { data, error } = await db().from("drill_sessions")
    .insert({ player: me, drill_id: drill.drillId, drill_name: drill.drillName, section: drill.section })
    .select("id").single();
  if (error || !data) return failed(error);
  return { ok: true, value: { sessionId: (data as { id: string }).id } };
}

/** My own session only: set the score and/or finish it. */
export async function updateDrill(me: string, sessionId: string, change: { score?: string | null; finish?: boolean }): Promise<DrillResult<null>> {
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { updated_at: now };
  if (change.score !== undefined) patch.score = change.score;
  if (change.finish) patch.finished_at = now;
  const { data, error } = await db().from("drill_sessions").update(patch).eq("id", sessionId).eq("player", me).select("id");
  if (error) return failed(error);
  return (data ?? []).length ? { ok: true, value: null } : { ok: false, code: "not_found" };
}

/** My friends' drills from the last day, newest per friend, live or final (blocked people left out). */
export async function friendsDrills(viewerId: string, now = new Date()): Promise<LiveDrillCard[]> {
  const ids = await friendRoundAudience(viewerId);
  if (!ids.length) return [];
  const { data, error } = await db().from("drill_sessions")
    .select("id, player, drill_id, drill_name, section, score, started_at, finished_at")
    .in("player", ids).gte("started_at", new Date(now.getTime() - 24 * 3_600_000).toISOString())
    .order("started_at", { ascending: false });
  if (error || !data) return [];
  const newest = new Map<string, SessionRow>();
  for (const row of data as SessionRow[]) if (!newest.has(row.player)) newest.set(row.player, row);
  const shown = [...newest.values()].map((row) => ({ row, status: drillStatus({ startedAt: row.started_at, finishedAt: row.finished_at }, now) }))
    .filter((x): x is { row: SessionRow; status: "live" | "final" } => x.status !== null);
  if (!shown.length) return [];
  const { data: people } = await db().from("profiles").select("id, display_name, username, avatar_path").in("id", shown.map((x) => x.row.player)).is("deleted_at", null);
  const byId = new Map(((people ?? []) as { id: string; display_name: string | null; username: string | null; avatar_path: string | null }[]).map((p) => [p.id, p]));
  return shown.flatMap(({ row, status }) => {
    const p = byId.get(row.player);
    if (!p) return [];
    return [{
      sessionId: row.id, drillId: row.drill_id, drillName: row.drill_name, section: row.section, score: row.score, status,
      startedAt: row.started_at, finishedAt: row.finished_at,
      player: { profileId: p.id, name: p.display_name?.trim() || p.username || "Golfer", username: p.username, photoUrl: profilePhotoUrl(p.avatar_path) },
    }];
  });
}
