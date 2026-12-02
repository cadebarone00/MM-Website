import { NextResponse } from "next/server";
import { reportsList, resolveReport } from "@/lib/platform/directMessagesServer";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

/**
 * Message reports admin (platform admins only; supabase/direct_messages.sql). The database checks the admin role too.
 *   GET                 every report, waiting ones first
 *   POST { id }         mark one resolved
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
  return NextResponse.json({ ok: true, reports: result.value ?? [] }, { headers });
}

export async function POST(request: Request) {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const body = await request.json().catch(() => null) as { id?: unknown } | null;
  if (typeof body?.id !== "string" || !UUID.test(body.id)) return fail(400, "Which report?");
  const result = await resolveReport(who, body.id);
  if (!result.ok) return fail(result.code === "not_installed" ? 503 : 500, result.code === "not_installed" ? NOT_INSTALLED : "Couldn't save. Try again.");
  return NextResponse.json({ ok: true }, { headers });
}
