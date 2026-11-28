import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { announcementsForProfile } from "@/lib/announcements/announcementsServer";

/** GET: the announcements I should see now, newest first (project_specs.md "Feature: Announcements"). Nothing set up = []. */
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", message: "Log in first." }, { status: 401, headers });
  const result = await announcementsForProfile(current.profile.profileId);
  return NextResponse.json({ ok: true, announcements: result.status === "ok" ? result.value : [] }, { headers });
}
