import { NextResponse } from "next/server";
import { reportsList, resolveReport } from "@/lib/platform/directMessagesServer";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { activeBans, banAccount, commentReports, liftBan, resolveCommentReport } from "@/lib/moderation/moderationServer";
import { parseBanDays } from "@/lib/moderation/bans";

/**
 * Message reports admin (platform admins only; supabase/direct_messages.sql). The database checks the admin role too.
 *   GET                 every report, waiting ones first, + reported round comments + bans that are on
 *   POST { id }         mark one resolved
 *   POST { action: "comment", id, remove }            mark a reported comment dealt with (remove = take it down too)
 *   POST { action: "ban", username, days, reason }    ban someone (days 1 / 7 / 30, null = for good; supabase/account_bans.sql)
 *   POST { action: "lift", id }                       lift a ban early
 */
const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });
const NOT_INSTALLED = "Messages aren't set up in the database yet (run supabase/direct_messages.sql).";

async function admin() {
  const check = await requirePlatformAdmin();
  return check.status === "ok" ? check.userId : check.status === "signed-out" ? "signed-out" : null;
}

export async function GET() {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const result = await reportsList(who);
  if (!result.ok) return fail(result.code === "not_installed" ? 503 : result.code === "refused" ? 403 : 500, result.code === "not_installed" ? NOT_INSTALLED : result.message ?? "Couldn't load the reports.");
  const [comments, bans] = await Promise.all([commentReports(), activeBans()]);
  return NextResponse.json({ ok: true, reports: result.value ?? [], commentReports: comments, bans }, { headers });
}

export async function POST(request: Request) {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const body = await request.json().catch(() => null) as { id?: unknown; action?: unknown; remove?: unknown; username?: unknown; days?: unknown; reason?: unknown } | null;
  if (body?.action === "ban") {
    const days = parseBanDays(body.days === undefined ? "bad" : body.days); // null = for good
    if (days === "bad" || typeof body.username !== "string") return fail(400, "Pick who and for how long.");
    const done = await banAccount(who, body.username, days, typeof body.reason === "string" ? body.reason.trim() || null : null);
    return done.ok ? NextResponse.json({ ok: true }, { headers }) : fail(400, done.error);
  }
  if (typeof body?.id !== "string" || !UUID.test(body.id)) return fail(400, "Which report?");
  if (body.action === "comment" || body.action === "lift") {
    const done = body.action === "lift" ? await liftBan(who, body.id) : await resolveCommentReport(who, body.id, body.remove === true);
    return done.ok ? NextResponse.json({ ok: true }, { headers }) : fail(400, done.error);
  }
  const result = await resolveReport(who, body.id);
  if (!result.ok) return fail(result.code === "not_installed" ? 503 : 500, result.code === "not_installed" ? NOT_INSTALLED : "Couldn't save. Try again.");
  return NextResponse.json({ ok: true }, { headers });
}
