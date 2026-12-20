import { NextResponse } from "next/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import { libraryCourseGpsScoringCourse } from "@/lib/platform/golfGps/courseMap/courseMapServer";

/**
 * The drawn hole shapes for one course, for the phone: GET /api/courses/<ref>/gps-scoring. Signed-in players only
 * (cookie or Bearer). The phone downloads this once per course.
 */
export async function GET(request: Request, { params }: { params: Promise<{ ref: string }> }) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    if (!tripProfileId(await getCurrentProfileForRequest(request))) return NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401, headers });
    const { ref } = await params;
    const course = await libraryCourseGpsScoringCourse(ref);
    if (course === "no_course") return NextResponse.json({ ok: false, error: "We couldn't find that course." }, { status: 404, headers });
    if (!course) return NextResponse.json({ ok: false, error: "GPS scoring isn't available on this course yet." }, { status: 409, headers });
    return NextResponse.json({ ok: true, course }, { headers });
  } catch (error) {
    console.error("GPS scoring course failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't load the course map. Try again." }, { status: 500, headers });
  }
}
