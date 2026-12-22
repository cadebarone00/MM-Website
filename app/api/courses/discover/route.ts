import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { searchCourseLibraryLocation } from "@/lib/platform/golfGps/repository/courseLibrarySearch";

export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false }, { status: 401 });
  const location = (new URL(request.url).searchParams.get("q") ?? "").trim();
  if (location.length < 2 || location.length > 80) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const courses = await searchCourseLibraryLocation(location, 30);
    return NextResponse.json({ ok: true, courses }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
