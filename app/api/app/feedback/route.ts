import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { feedbackEmailSettings, sendFeedbackEmail } from "@/lib/platform/feedbackEmail";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });

export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return fail("Please sign in to send feedback.", 401);
  const body = await request.json().catch(() => null) as { message?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 4000) return fail("Enter feedback of up to 4,000 characters.", 400);
  const { error } = await createSupabaseServiceRoleClient().rpc("submit_app_feedback", { p_author: user.id, p_message: message });
  if (error) return fail(error.code === "54000" ? "Too many submissions. Please try again later." : "Couldn't send feedback. Please try again.", error.code === "54000" ? 429 : 503);
  // Saved first; the email copy to the Balata inbox is best-effort and never changes the answer.
  if (feedbackEmailSettings()) {
    const { data: profile } = await createSupabaseServiceRoleClient().from("profiles").select("username, display_name").eq("id", user.id).maybeSingle();
    await sendFeedbackEmail({ username: profile?.username ?? null, displayName: profile?.display_name ?? null, message });
  }
  return NextResponse.json({ ok: true }, { headers });
}

export async function GET(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return fail("Please sign in.", 401);
  const service = createSupabaseServiceRoleClient();
  const { data: profile, error: profileError } = await service.from("profiles").select("platform_role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.platform_role !== "admin") return fail("Not available.", 403);
  const { data, error } = await service.from("app_feedback").select("id, message, created_at").order("created_at", { ascending: false }).limit(100);
  if (error) return fail("Couldn't load feedback. Please try again.", 503);
  return NextResponse.json({ ok: true, data: { items: data } }, { headers });
}
