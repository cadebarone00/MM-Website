import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { savedRoundForViewer } from "@/lib/platform/roundPostsServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET ?key=<live round key>: a finished live round's saved round (owner 2026-12-08, project_specs.md "Live round sheet:
 * no 'isn't live anymore'"). { status: "saved", round, owner } when the viewer may see it, else { status: "private" }
 * (Private round, not allowed, or never saved — the app closes the sheet with a "This round is private" toast).
 */
export async function GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see this round." }, { status: 401 });
  const { profileId } = await params;
  const key = new URL(request.url).searchParams.get("key") ?? "";
  const headers = { "Cache-Control": "no-store" };
  if (!UUID.test(profileId) || !key || key.length > 200) return NextResponse.json({ ok: true, data: { status: "private" } }, { headers });
  try {
    const found = await savedRoundForViewer(current.profile.profileId, profileId, key);
    return NextResponse.json({ ok: true, data: found ? { status: "saved", ...found } : { status: "private" } }, { headers });
  } catch {
    return NextResponse.json({ ok: true, data: { status: "private" } }, { headers });
  }
}
