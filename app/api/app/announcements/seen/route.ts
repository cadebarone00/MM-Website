import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { markAnnouncementSeen } from "@/lib/announcements/announcementsServer";

/** POST { id }: the app showed this announcement to me (project_specs.md "Feature: Announcements"). */
const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function POST(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", message: "Log in first." }, { status: 401, headers });
  const body = await request.json().catch(() => null) as { id?: unknown } | null;
  if (typeof body?.id !== "string" || !UUID.test(body.id)) return NextResponse.json({ ok: false, code: "invalid", message: "Unknown announcement." }, { status: 400, headers });
  const result = await markAnnouncementSeen(current.profile.profileId, body.id);
  return result === "ok" ? NextResponse.json({ ok: true }, { headers }) : NextResponse.json({ ok: false, code: result, message: "Couldn't save that." }, { status: result === "not_installed" ? 503 : 500, headers });
}
