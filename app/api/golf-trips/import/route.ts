import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { golfTripUrl } from "@/lib/platform/golfTripCreate";
import { importInput, importSummary } from "@/lib/platform/pastTripImport";
import { readImportRequest } from "@/lib/platform/pastTripImportRequest";
import { pushEventInvite } from "@/lib/notifications/eventInvitePushes";

export const runtime = "nodejs";

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/**
 * Golf Trips → Import past trip, from the spreadsheet (a form with the file) or the in-app walkthrough (JSON with the
 * draft) — see readImportRequest. "preview" checks it and answers the summary or every problem, saving nothing.
 * "create" saves it in one import_golf_trip call; the same requestId always returns the same trip.
 */
export async function POST(request: Request) {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return fail(401, "Log in to import a trip.");
  if (current.status !== "ok") return fail(409, "Finish setting up your profile first.");
  const read = await readImportRequest(request);
  if (!read.ok) return NextResponse.json(read.body, { status: read.status });
  if (read.action === "preview") return NextResponse.json({ ok: true, summary: importSummary(read.trip) });

  const { links, ...input } = importInput(read.trip, read.me || null, current.profile.displayName, read.requestId, randomUUID);
  const db = createSupabaseServiceRoleClient();
  const { data, error } = await db.rpc("import_golf_trip", { p_profile: current.profile.profileId, p_input: input });
  const tripId = (data as { tripId?: unknown } | null)?.tripId;
  if (error || typeof tripId !== "string") {
    if (error?.code === "22023") return fail(400, error.message);
    console.error("import_golf_trip failed:", error?.message ?? "no trip id returned");
    return fail(500, "We couldn't save the trip. Try again.");
  }
  // Players picked from search (owner 2026-12-09): each account gets the trip invite for their spot. Only on the first
  // save (a retry of the same request doesn't send them again); one that fails never undoes the trip.
  if ((data as { created?: unknown }).created !== false) {
    for (const link of links) {
      const token = randomBytes(24).toString("base64url");
      const { error: linkError } = await db.rpc("link_imported_trip_player", { p_profile: current.profile.profileId, p_trip: tripId, p_member: link.member, p_user: link.profile, p_token: token });
      if (linkError) console.error("link_imported_trip_player failed:", linkError.message);
      else pushEventInvite("trip", tripId, current.profile.profileId, link.profile, token);
    }
  }
  return NextResponse.json({ ok: true, tripId, url: golfTripUrl(tripId) }, { status: 201 });
}
