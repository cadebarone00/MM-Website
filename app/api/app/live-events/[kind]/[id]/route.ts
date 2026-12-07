import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { extraAllowed } from "@/lib/platform/liveRoundsServer";
import { loadEventView } from "@/lib/platform/watchServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KINDS = new Set(["trip", "tourney", "league"]);

/**
 * GET: a Trip / Tourney / League's Balata Live view by id, for the live round sheet's event profile (project_specs.md
 * "Live round profile", owner 2026-12-07). The same stripped view the website's /api/watch/<code> gives, but only to a
 * signed-in member or for a Public event; a Private event the viewer isn't in is refused. No watch code is returned.
 */
export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const headers = { "Cache-Control": "no-store" };
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see this event." }, { status: 401, headers });
  const { kind, id } = await params;
  if (!KINDS.has(kind) || !UUID.test(id)) return NextResponse.json({ ok: false, error: "Event not found." }, { status: 404, headers });
  const event = kind as "trip" | "tourney" | "league";
  try {
    if (!await extraAllowed(current.profile.profileId, event, id)) return NextResponse.json({ ok: false, error: "This event is private." }, { status: 403, headers });
    const load = await loadEventView(event, id);
    if (load.status === "ok") return NextResponse.json({ ok: true, data: load.view }, { headers });
    return NextResponse.json({ ok: false, error: load.status === "missing" ? "Event not found." : "Couldn't load the event." }, { status: load.status === "missing" ? 404 : 503, headers });
  } catch {
    return NextResponse.json({ ok: false, error: "Couldn't load the event." }, { status: 500, headers });
  }
}
