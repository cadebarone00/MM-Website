import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { normalizeLaunchEmail, waitlistOpen } from "@/lib/website/publicSite";

/**
 * POST { email } from the website's "Notify me" box (project_specs.md "Public coming soon website"). Saves the email
 * once; the same email again gets the same thank-you, so nobody can tell who already signed up. A basic per-visitor
 * limit (5 a minute per server instance) stops someone spamming it.
 */
const recent = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;

function tooMany(ip: string): boolean {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > MAX_PER_WINDOW;
}

export async function POST(request: NextRequest) {
  // Closed until the owner approves the privacy text, consent and unsubscribe (WAITLIST_OPEN=on). Existing saved emails stay as they are.
  if (!waitlistOpen()) return NextResponse.json({ ok: false, code: "waitlist_closed", error: "The waiting list isn't open yet." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(ip)) return NextResponse.json({ ok: false, error: "Too many tries. Wait a minute and try again." }, { status: 429 });
  const body = await request.json().catch(() => null) as { email?: unknown } | null;
  const email = normalizeLaunchEmail(body?.email);
  if (!email) return NextResponse.json({ ok: false, error: "Enter a real email." }, { status: 400 });
  const { error } = await createSupabaseServiceRoleClient().from("launch_interest").upsert({ email }, { onConflict: "email", ignoreDuplicates: true });
  if (error) {
    console.error("launch-interest save failed", error.code);
    return NextResponse.json({ ok: false, error: "Something went wrong. Try again." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
