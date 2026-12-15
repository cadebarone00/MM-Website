import { refreshPredictOddsForPlayerAfter } from "@/lib/platform/predictOddsServer";
import { privateJson } from "@/lib/account/selfServiceRequest";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/**
 * Join a past trip with its code (owner 2026-12-14, supabase/imported_trip_claims.sql).
 * POST { code } = look it up (the trip, its year, the spots nobody has claimed);
 * POST { code, memberId } = claim that spot: it becomes mine and its rounds are saved to my profile.
 */
const CODE = /^[A-Za-z2-9]{6}$/, UUID = /^[0-9a-f-]{36}$/i;

export async function POST(request: Request) {
  const current = await getCurrentProfile();
  if (current.status !== "ok") return privateJson({ ok: false, error: "Log in to join a trip." }, 401);
  const body = (await request.json().catch(() => null)) as { code?: unknown; memberId?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!CODE.test(code)) return privateJson({ ok: false, error: "Trip codes are 6 letters and numbers." }, 400);
  const memberId = typeof body?.memberId === "string" ? body.memberId : null;
  if (memberId !== null && !UUID.test(memberId)) return privateJson({ ok: false, error: "Pick your name." }, 400);
  const db = createSupabaseServiceRoleClient();
  try {
    if (memberId === null) {
      const { data, error } = await db.rpc("find_imported_trip_by_code", { p_profile: current.profile.profileId, p_code: code });
      if (error) throw new Error(error.message);
      const found = data as { status: string; tripId?: string; name?: string; year?: number; spots?: { id: string; name: string }[] };
      if (found.status === "not_found") return privateJson({ ok: false, error: "No trip has that code." }, 404);
      if (found.status === "already_member") return privateJson({ ok: true, status: "already_member", tripId: found.tripId });
      return privateJson({ ok: true, status: "ok", tripId: found.tripId, name: found.name, year: found.year, spots: found.spots ?? [] });
    }
    const { data, error } = await db.rpc("claim_imported_trip_spot", { p_profile: current.profile.profileId, p_code: code, p_member: memberId });
    if (error) throw new Error(error.message);
    const claimed = data as { status: string; tripId?: string };
    if (claimed.status === "not_found") return privateJson({ ok: false, error: "No trip has that code." }, 404);
    if (claimed.status === "taken") return privateJson({ ok: false, error: "Someone already claimed that spot." }, 409);
    // Imported rounds landed on a profile (owner 2026-12-15): re-work the odds of every trip this player is on.
    if (claimed.status === "claimed") refreshPredictOddsForPlayerAfter(current.profile.profileId);
    return privateJson({ ok: true, status: claimed.status, tripId: claimed.tripId });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return privateJson({ ok: false, error: "Couldn't join the trip. Try again." }, 500);
  }
}
