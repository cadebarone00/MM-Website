import { NextResponse } from "next/server";
import { emailConfigured, sendEmail } from "@/lib/email/sendEmail";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildAskEmail } from "@/lib/testimonials/askEmail";
import { isMilestone } from "@/lib/testimonials/testimonialAsk";

/**
 * Send MYSELF a test of the testimonial ask email (platform admins only; project_specs.md "Feature: Testimonial collector",
 * Part 3). POST { milestone } → one email to the signed-in admin's own address. Nothing here ever emails other people.
 */
const headers = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });

export async function POST(request: Request) {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") return fail(401, "Log in first.");
  if (check.status !== "ok") return fail(403, "Platform admins only.");
  const body = await request.json().catch(() => null) as { milestone?: unknown } | null;
  if (!isMilestone(body?.milestone)) return fail(400, "Pick a milestone.");
  if (!emailConfigured()) return fail(503, "Email isn't set up (RESEND_API_KEY and EMAIL_FROM).");
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user?.email) return fail(400, "Your account has no email address.");
  const mail = buildAskEmail({ milestone: body.milestone, to: user.email, from: process.env.EMAIL_FROM ?? "" });
  const sent = await sendEmail({ to: mail.to, subject: `[TEST] ${mail.subject}`, html: mail.html, text: mail.text, replyTo: mail.replyTo });
  if (!sent.ok) return fail(502, "The email didn't send. Check the Resend settings.");
  return NextResponse.json({ ok: true, to: user.email }, { headers });
}
