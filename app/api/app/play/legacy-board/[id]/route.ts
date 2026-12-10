import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { legacyAdapterFor } from "@/lib/platform/legacyTournaments";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Sign in." }, { status: 401 });
  const { id } = await params;
  const match = /^([a-z0-9-]+)~(\d{4})$/.exec(id);
  const adapter = match && legacyAdapterFor(match[1]);
  if (!match || !adapter) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  try {
    const home = await adapter.loadHome(match[2], current.profile.profileId);
    if (!home) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
    const names = new Map(home.site.players.map(p => [p.id, p.name]));
    const matches = home.site.matches.filter(m => m.result && (m.status === "live" || m.status === "final")).map(m => `${m.sideA.players.map(p => names.get(p)).filter(Boolean).join(" / ")} VS ${m.sideB.players.map(p => names.get(p)).filter(Boolean).join(" / ")}  ${m.result}  ${m.progress ?? (m.status === "final" ? "F" : "")}`);
    const individuals = home.site.standings.filter(s => s.status !== "waiting" && s.status !== "scheduled" && names.has(s.playerId) && s.score && s.score !== "—").map(s => `${names.get(s.playerId)}  ${s.score}  ${s.progress ?? (s.status === "final" ? "F" : "")}`);
    return NextResponse.json({ ok: true, data: { scores: [...matches, ...individuals], colors: home.site.teams.slice(0, 2).map(t => t.color) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return NextResponse.json({ ok: false, error: "Scores unavailable." }, { status: 503 }); }
}
