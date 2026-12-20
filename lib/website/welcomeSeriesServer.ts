import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/sendEmail";
import { resend } from "./emailListServer";
import { buildSeriesEmail, MAILING_ADDRESS, nextStep, seriesReady, SERIES_STEPS, type SeriesStep } from "./welcomeSeries";

// Welcome series (project_specs.md Phase 1): the 5-minute timer sends due Day 3 / Day 7 emails, and the unsubscribe
// link marks people off here and in Resend. launch_interest is the record; email_series_sends says who got what.

const DAY = 24 * 60 * 60 * 1000;
const MAX_PER_RUN = 40; // ~2 Resend calls each, spaced out, well inside the 60-second timer run
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type SeriesRun =
  | { status: "waiting_for_approval" }
  | { status: "not_installed" }
  | { status: "failed" }
  | { status: "ok"; sent: number; failed: number; skipped: number };

/** True when Resend says this person unsubscribed (e.g. from a list email's own link). Any doubt = false. */
async function unsubscribedInResend(email: string): Promise<boolean> {
  try {
    const got = await resend(`/contacts/${encodeURIComponent(email)}`, { method: "GET" });
    if (!got.ok) return false;
    const json = await got.json() as { unsubscribed?: unknown };
    return json.unsubscribed === true;
  } catch { return false; }
}

export async function runWelcomeSeries(now = new Date()): Promise<SeriesRun> {
  if (!seriesReady() || !MAILING_ADDRESS) return { status: "waiting_for_approval" };
  const db = createSupabaseServiceRoleClient();
  const people = await db.from("launch_interest")
    .select("email, opt_in_at, unsubscribe_token")
    .eq("email_list_opt_in", true).is("unsubscribed_at", null)
    .lte("opt_in_at", new Date(now.getTime() - 3 * DAY).toISOString())
    .order("opt_in_at").limit(1000);
  if (people.error) return people.error.code === "42703" ? { status: "not_installed" } : { status: "failed" };
  const emails = (people.data ?? []).map((row) => row.email as string);
  if (emails.length === 0) return { status: "ok", sent: 0, failed: 0, skipped: 0 };

  const sends = await db.from("email_series_sends").select("email, step, sent_at").in("email", emails);
  if (sends.error) return sends.error.code === "42P01" ? { status: "not_installed" } : { status: "failed" };
  const sentBy = new Map<string, Partial<Record<SeriesStep, Date>>>();
  for (const row of sends.data ?? []) {
    const step = row.step as SeriesStep;
    if (!SERIES_STEPS.includes(step)) continue;
    sentBy.set(row.email, { ...sentBy.get(row.email), [step]: new Date(row.sent_at) });
  }

  let sent = 0, failed = 0, skipped = 0;
  for (const row of people.data ?? []) {
    if (sent + failed >= MAX_PER_RUN) break;
    const email = row.email as string;
    const step = nextStep({ optInAt: row.opt_in_at ? new Date(row.opt_in_at) : null, unsubscribedAt: null, sent: sentBy.get(email) ?? {} }, now);
    if (!step) continue;
    if (await unsubscribedInResend(email)) {
      await db.from("launch_interest").update({ unsubscribed_at: now.toISOString() }).eq("email", email).is("unsubscribed_at", null);
      skipped++;
      continue;
    }
    // Record first: if another timer run already claimed this email, the insert fails and we skip it.
    const claim = await db.from("email_series_sends").insert({ email, step, sent_at: now.toISOString() });
    if (claim.error) { skipped++; continue; }
    const result = await sendEmail({ ...buildSeriesEmail(step, { to: email, token: row.unsubscribe_token as string, address: MAILING_ADDRESS }), idempotencyKey: `welcome-${step}-${email}` });
    if (result.ok) sent++;
    else {
      // Not sent: remove the record so the next run tries again (Resend's idempotency key stops a double send).
      await db.from("email_series_sends").delete().eq("email", email).eq("step", step);
      failed++;
      if (result.code === "not_configured" || (failed >= 3 && sent === 0)) break;
    }
    await wait(600); // Resend allows a couple of calls a second
  }
  return { status: "ok", sent, failed, skipped };
}

/**
 * The unsubscribe link (page button or Gmail/Yahoo one-click). Marks them off here (stops the series and future list
 * email) and in Resend. "unknown" = no such code. Already unsubscribed counts as done.
 */
export async function unsubscribeByToken(token: string): Promise<"done" | "unknown" | "failed"> {
  const db = createSupabaseServiceRoleClient();
  const found = await db.from("launch_interest").select("email, unsubscribed_at").eq("unsubscribe_token", token).maybeSingle();
  if (found.error) { console.error("unsubscribe lookup failed", found.error.code); return "failed"; }
  if (!found.data) return "unknown";
  const email = found.data.email as string;
  if (!found.data.unsubscribed_at) {
    const marked = await db.from("launch_interest").update({ unsubscribed_at: new Date().toISOString() }).eq("email", email).is("unsubscribed_at", null);
    if (marked.error) { console.error("unsubscribe save failed", marked.error.code); return "failed"; }
  }
  try {
    const off = await resend(`/contacts/${encodeURIComponent(email)}`, { method: "PATCH", body: { unsubscribed: true } });
    if (!off.ok && off.status !== 404) console.error("unsubscribe: Resend said no", off.status);
  } catch (error) {
    console.error("unsubscribe: Resend unavailable", error instanceof Error ? error.message : error); // our record is what counts
  }
  return "done";
}
