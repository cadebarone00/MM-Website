import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { normalizeLaunchEmail, waitlistOpen } from "@/lib/website/publicSite";
import { buildWaitlistNotice, waitlistNotifyTo } from "@/lib/website/waitlistNotify";
import { buildWaitlistThanks } from "@/lib/website/waitlistThanks";
import { OPT_IN_WORDING, optInSource, readOptIn } from "@/lib/website/emailList";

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
  const body = await request.json().catch(() => null) as { email?: unknown; emailList?: unknown } | null;
  const email = normalizeLaunchEmail(body?.email);
  if (!email) return NextResponse.json({ ok: false, error: "Enter a real email." }, { status: 400 });
  const wantsList = readOptIn(body?.emailList); // the "Also email me Balata news" checkbox (owner 2026-12-17)
  const source = optInSource(request.headers.get("referer"));
  const db = createSupabaseServiceRoleClient();
  let { data, error } = await db.from("launch_interest").upsert({ email, opt_in_source: source }, { onConflict: "email", ignoreDuplicates: true }).select("email");
  // supabase/launch_interest_marketing.sql not run yet: save the email the old way so no signup is ever lost.
  if (error?.code === "42703") ({ data, error } = await db.from("launch_interest").upsert({ email }, { onConflict: "email", ignoreDuplicates: true }).select("email"));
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
    const thanks = await sendEmail(buildWaitlistThanks({ to: email, onList: wantsList }));
    const alert = await sendEmail({ to: waitlistNotifyTo(), ...buildWaitlistNotice({ email, at: new Date(), page, thanksSent: thanks.ok }) });
    if (!alert.ok) console.error("launch-interest notify email not sent", alert.code);
    if (!thanks.ok) console.error("launch-interest thank-you email not sent", thanks.code);
  }
  // Ticked the box: save the proof (when, where, exact words), then add them to the Resend list with every topic on.
  // Same answer either way, so nobody can tell who was already signed up. A Resend failure leaves them "not synced" for the admin button.
  if (wantsList) {
    const yes = { email_list_opt_in: true, opt_in_at: new Date().toISOString(), opt_in_source: source, opt_in_wording: OPT_IN_WORDING };
    // A new yes, or someone who unsubscribed and ticked the box again (a fresh yes: new proof, back on the list).
    let proof = await db.from("launch_interest").update({ ...yes, unsubscribed_at: null }).eq("email", email).or("email_list_opt_in.eq.false,unsubscribed_at.not.is.null");
    if (proof.error?.code === "42703") proof = await db.from("launch_interest").update(yes).eq("email", email).eq("email_list_opt_in", false); // welcome series SQL not run yet
    if (proof.error) console.error("launch-interest opt-in not saved", proof.error.code);
    else {
      const { addToEmailList, markSynced } = await import("@/lib/website/emailListServer");
      if (await addToEmailList(email)) await markSynced(email);
    }
  }
  return NextResponse.json({ ok: true });
}
