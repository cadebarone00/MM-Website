import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { normalizeLaunchEmail, waitlistOpen } from "@/lib/website/publicSite";
import { buildWaitlistNotice, waitlistNotifyTo } from "@/lib/website/waitlistNotify";
import { buildWaitlistThanks } from "@/lib/website/waitlistThanks";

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
  // Open by default (owner 2026-12-16); WAITLIST_OPEN=off closes it. Existing saved emails stay as they are.
  if (!waitlistOpen()) return NextResponse.json({ ok: false, code: "waitlist_closed", error: "The waiting list isn't open yet." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(ip)) return NextResponse.json({ ok: false, error: "Too many tries. Wait a minute and try again." }, { status: 429 });
  const body = await request.json().catch(() => null) as { email?: unknown } | null;
  const email = normalizeLaunchEmail(body?.email);
  if (!email) return NextResponse.json({ ok: false, error: "Enter a real email." }, { status: 400 });
  const { data, error } = await createSupabaseServiceRoleClient().from("launch_interest").upsert({ email }, { onConflict: "email", ignoreDuplicates: true }).select("email");
  if (error) {
    console.error("launch-interest save failed", error.code);
    return NextResponse.json({ ok: false, error: "Something went wrong. Try again." }, { status: 503 });
  }
  // A new address (not a repeat) emails the Balata inbox and thanks the person (owner 2026-12-16). A failed email never undoes the signup.
  if ((data?.length ?? 0) > 0) {
    const page = (() => { try { return new URL(request.headers.get("referer") ?? "").pathname; } catch { return null; } })();
    const { sendEmail } = await import("@/lib/email/sendEmail"); // loaded only when an email goes out (server-only module)
    // Two emails, once per new address: first the "thank you for joining" email to the person, then the alert to the Balata inbox,
    // which says whether the thank-you went out (owner 2026-12-16: "how can I make sure people are getting it").
    const thanks = await sendEmail(buildWaitlistThanks({ to: email }));
    const alert = await sendEmail({ to: waitlistNotifyTo(), ...buildWaitlistNotice({ email, at: new Date(), page, thanksSent: thanks.ok }) });
    if (!alert.ok) console.error("launch-interest notify email not sent", alert.code);
    if (!thanks.ok) console.error("launch-interest thank-you email not sent", thanks.code);
  }
  return NextResponse.json({ ok: true });
}
