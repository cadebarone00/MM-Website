import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { loadProfileReadModel, profileIdForUsername } from "@/lib/profile/profileReadModelServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status, headers });
export async function GET(request: Request) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return fail("Sign in to view a bag.", 401);
    const username = new URL(request.url).searchParams.get("username");
    const id = username ? await profileIdForUsername(username) : current.profile.profileId;
    if (!id) return fail("Profile not found.", 404);
    if (id !== current.profile.profileId) {
      const profile = await loadProfileReadModel(current.profile.profileId, id);
      if (!profile || profile.access !== "public") return fail("Bag unavailable.", 404);
    }
    const { data, error } = await createSupabaseServiceRoleClient().from("profile_golf_bags").select("clubs, ball").eq("profile_id", id).maybeSingle();
    if (error) return fail("Couldn't load the bag.", 503);
    return NextResponse.json({ ok: true, data: { clubs: data?.clubs ?? Array(14).fill(""), ball: data?.ball ?? "" } }, { headers });
  } catch { return fail("Couldn't load the bag.", 503); }
}
export async function PUT(request: Request) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return fail("Sign in to edit your bag.", 401);
    const body = await request.json();
    if (!Array.isArray(body.clubs) || body.clubs.length !== 14 || body.clubs.some((v: unknown) => typeof v !== "string" || v.length > 100) || typeof body.ball !== "string" || body.ball.length > 100) return fail("Check your bag entries.", 400);
    const { error } = await createSupabaseServiceRoleClient().from("profile_golf_bags").upsert({ profile_id: current.profile.profileId, clubs: body.clubs.map((v: string) => v.trim()), ball: body.ball.trim(), updated_at: new Date().toISOString() });
    if (error) return fail("Couldn't save your bag.", 503);
    return NextResponse.json({ ok: true }, { headers });
  } catch { return fail("Couldn't save your bag.", 503); }
}
