import { followDestination } from "@/lib/platform/tripTimeZoneServer";
import { NextResponse } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { golfTripCreateFailure, golfTripPayloadFromBody, golfTripUrl, isGolfTripId } from "@/lib/platform/golfTripCreate";
import { golfTripListResponse } from "@/lib/platform/golfTripReadApi";
import { tripCoursePicks } from "@/lib/platform/tripCreateCourses";
import { prepareTripCourses } from "@/lib/platform/tripCreateCoursesServer";

export async function GET(request: Request) {
  return golfTripListResponse(request);
}

/**
 * Create Golf Trip: saves the questionnaire as a trip owned by the signed-in golfer's profile, in one
 * all-or-nothing create_golf_trip call. The same requestId always returns the same trip, so a
 * double tap or a retry never makes two. Courses picked from the search then go into Trip Settings with their scorecard
 * pars (prepareTripCourses), before the reply, so the trip opens ready to score.
 */
export async function POST(request: Request) {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in to create your trip. Your answers will still be here." }, { status: 401 });
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  // Everyone in the app is signed in, so the organizer's name and email come from their profile, never the form.
  const organizer = { yourName: current.profile.displayName, yourEmail: current.profile.email || current.account.email || "" };
  const parsed = golfTripPayloadFromBody(body && typeof body === "object" && !Array.isArray(body) ? { ...body, ...organizer } : body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.errors[0]?.message ?? "Check your answers.", errors: parsed.errors }, { status: 400 });
  }

  const service = createSupabaseServiceRoleClient();
  // Trip History → Create next edition (owner 2026-12-23): { folderId } makes the new trip a year inside that folder.
  const folderId = (body as { folderId?: unknown }).folderId;
  const inFolder = typeof folderId === "string" && isGolfTripId(folderId) ? folderId : null;
  const { data, error } = inFolder
    ? await service.rpc("create_golf_trip_in_folder", { p_profile: current.profile.profileId, p_input: parsed.payload, p_folder: inFolder })
    : await service.rpc("create_golf_trip", { p_profile: current.profile.profileId, p_input: parsed.payload });
  if (error?.message === "folder_not_yours") return NextResponse.json({ ok: false, error: "Only this trip's organizer can add a new year." }, { status: 403 });
  const tripId = (data as { tripId?: unknown } | null)?.tripId;
  if (error || typeof tripId !== "string") {
    const failure = golfTripCreateFailure(error ?? {});
    if (failure.status >= 500) console.error("create_golf_trip failed:", error?.message ?? "no trip id returned");
    return NextResponse.json({ ok: false, error: failure.error }, { status: failure.status });
  }

  const picks = tripCoursePicks(body as Record<string, unknown>, parsed.payload.rounds.map((round) => round.roundNumber));
  await prepareTripCourses(current, current.profile.profileId, tripId, picks);
  // The new trip's time zone comes from its destination (owner 2026-12-31), so nobody has to remember to pick one.
  await followDestination(tripId);
  return NextResponse.json({ ok: true, tripId, url: golfTripUrl(tripId) }, { status: 201 });
}
