import { NextResponse } from "next/server";
import { announcementFromBody } from "@/lib/announcements/announcements";
import { archiveAnnouncement, listAnnouncements, saveAnnouncement } from "@/lib/announcements/announcementsServer";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

/**
 * Announcements admin (platform admins only; project_specs.md "Feature: Announcements").
 *   GET                                  every announcement + how many people have seen each
 *   POST { ...announcement }             create
 *   PATCH { id, ...announcement }        edit
 *   PATCH { id, archived: boolean }      archive / bring back
 */
const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });
const NOT_INSTALLED = "Announcements aren't set up in the database yet (run supabase/app_announcements.sql).";

async function admin() {
  const check = await requirePlatformAdmin();
  return check.status === "ok" ? check.userId : check.status === "signed-out" ? "signed-out" : null;
}

export async function GET() {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const result = await listAnnouncements();
  if (result.status !== "ok") return fail(result.status === "not_installed" ? 503 : 500, result.status === "not_installed" ? NOT_INSTALLED : "Couldn't load announcements.");
  return NextResponse.json({ ok: true, announcements: result.value }, { headers });
}

async function save(request: Request, editing: boolean) {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const id = typeof body?.id === "string" && UUID.test(body.id) ? body.id : undefined;
  if (editing && !id) return fail(400, "Which announcement?");
  if (editing && typeof body?.archived === "boolean") {
    const r = await archiveAnnouncement(id!, body.archived);
    return r === "ok" ? NextResponse.json({ ok: true }, { headers }) : fail(r === "not_installed" ? 503 : 500, r === "not_installed" ? NOT_INSTALLED : "Couldn't save that.");
  }
  const parsed = announcementFromBody(body);
  if (!parsed.ok) return fail(400, parsed.error);
  const result = await saveAnnouncement(who, parsed.value, editing ? id : undefined);
  if (result.status !== "ok") return fail(result.status === "not_installed" ? 503 : 500, result.status === "not_installed" ? NOT_INSTALLED : "Couldn't save the announcement.");
  return NextResponse.json({ ok: true, announcement: result.value }, { headers });
}
export const POST = (request: Request) => save(request, false);
export const PATCH = (request: Request) => save(request, true);
