import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runTestimonialPushes } from "@/lib/testimonials/testimonialPushServer";

/**
 * GET — the once-a-day timer (Supabase Cron; project_specs.md "Feature: Testimonial collector", Part 2b) sends the
 * "Share a review" push to golfers who just hit a milestone. Needs `Authorization: Bearer <CRON_SECRET>` (the same secret
 * as the other timers); anything else is refused. Each person gets at most one ask per 90 days.
 */
export const runtime = "nodejs";
export const maxDuration = 60;
const headers = { "Cache-Control": "no-store" };

function allowed(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${expected}`);
  return supplied.length === wanted.length && timingSafeEqual(supplied, wanted);
}

export async function GET(request: Request) {
  if (!allowed(request)) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401, headers });
  const result = await runTestimonialPushes();
  if (result === "not_installed") return NextResponse.json({ ok: false, code: "not_installed", error: "Run supabase/push_devices.sql first." }, { status: 503, headers });
  if (result === "failed") return NextResponse.json({ ok: false, error: "The testimonial pushes failed this time." }, { status: 500, headers });
  return NextResponse.json({ ok: true, checked: result.checked, sent: result.sent }, { headers });
}
