import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runWelcomeSeries } from "@/lib/website/welcomeSeriesServer";
import { runCsuiteIfDue } from "@/lib/csuite/csuiteServer";

/**
 * GET — the Balata HQ 5-minute timer (supabase/hq_schedule_cron.sql; project_specs.md "Welcome series + HQ Email
 * schedule + HQ Social schedule"). Sends due welcome-series emails (Phase 1); social reminders join in Phase 3.
 * Needs `Authorization: Bearer <CRON_SECRET>`, like the other timers; anything else is refused.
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
  // C-suite morning first (6:30 facts, 7:00 email, once a day each). It never throws and never changes the welcome-series answer.
  const csuite = await runCsuiteIfDue();
  const series = await runWelcomeSeries();
  if (series.status === "not_installed") return NextResponse.json({ ok: false, code: "not_installed", error: "Run supabase/email_welcome_series.sql first.", csuite }, { status: 503, headers });
  if (series.status === "failed") return NextResponse.json({ ok: false, error: "Welcome series failed this time.", csuite }, { status: 500, headers });
  return NextResponse.json({ ok: true, series, csuite }, { headers });
}
