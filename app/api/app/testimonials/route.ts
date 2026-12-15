import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { submissionFromBody } from "@/lib/testimonials/testimonialAsk";
import { submitTestimonial } from "@/lib/testimonials/testimonialAskServer";

/**
 * A review written in the app (project_specs.md "Feature: Testimonial collector", Part 2). Bearer token.
 * POST { milestone, quote, name, anonymous, rating, permission: true } → saved as Pending; nothing is public until an admin approves it.
 */
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });

export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return fail("Please sign in to share a review.", 401);
  const parsed = submissionFromBody(await request.json().catch(() => null) as Record<string, unknown> | null);
  if (!parsed.ok) return fail(parsed.error, 400);
  const result = await submitTestimonial(user.id, parsed.value);
  if (result.status === "too_many") return fail("You've sent a few already today. Please try again tomorrow.", 429);
  if (result.status !== "ok") return fail("Couldn't send your review. Please try again.", result.status === "not_installed" ? 503 : 500);
  return NextResponse.json({ ok: true }, { headers });
}
