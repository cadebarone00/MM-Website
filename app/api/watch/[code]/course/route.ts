import { NextResponse } from "next/server";
import { loadWatchCourse } from "@/lib/platform/watchCourseServer";

/** GET: the 3D course behind an event's shots (its holes and grandstands). `course: null` = nothing to show in 3D. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const headers = { "Cache-Control": "no-store" };
  if (!/^W[A-Z0-9]{5}$/i.test(code.replace(/[^A-Za-z0-9]/g, ""))) return NextResponse.json({ ok: false }, { status: 404, headers });
  return NextResponse.json({ ok: true, course: await loadWatchCourse(code) }, { headers });
}
