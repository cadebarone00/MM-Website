import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isMilestone } from "@/lib/testimonials/testimonialAsk";
import { dismissAsk, nextAsk } from "@/lib/testimonials/testimonialAskServer";

/**
 * The testimonial ask, for the app (project_specs.md "Feature: Testimonial collector", Part 2). Bearer token.
 *   GET   → { milestone, fullName } when the "Share a Review!" slide-up should show now (and remembers it was shown), else { milestone: null }
 *   POST { milestone } → they closed it ("not now")
 */
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });

export async function GET(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return fail("Please sign in.", 401);
  const ask = await nextAsk(user.id);
  return NextResponse.json({ ok: true, data: ask ?? { milestone: null } }, { headers });
}

export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return fail("Please sign in.", 401);
  const body = await request.json().catch(() => null) as { milestone?: unknown } | null;
  if (!isMilestone(body?.milestone)) return fail("Unknown milestone.", 400);
  await dismissAsk(user.id, body.milestone);
  return NextResponse.json({ ok: true }, { headers });
}
