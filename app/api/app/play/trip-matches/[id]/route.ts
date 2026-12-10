import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { getTripRoundScoring } from "@/lib/platform/tripScoringServer";
import { boardTripMatches } from "@/lib/platform/boardTripMatches";
import { boardTripNetInputs } from "@/lib/platform/boardTripNetServer";
import { isBoardDay } from "@/lib/platform/boardEvent";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Sign in." }, { status: 401 });
  const { id } = await params;
  const today = new URL(request.url).searchParams.get("today") ?? "";
  if (!isBoardDay(today)) return NextResponse.json({ ok: false, error: "Invalid date." }, { status: 400 });
  try {
    const loaded = await getGolfTripForProfile(id, current);
    if (loaded.status !== "ok") return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
    const rounds = loaded.trip.rounds.filter(r => r.playDate === today);
    if (!rounds.length) return NextResponse.json({ ok: true, data: [] }, { headers: { "Cache-Control": "private, no-store" } });
    const [setup, ...scores] = await Promise.all([loadSavedTripSetup(loaded.trip), ...rounds.map(r => getTripRoundScoring(current.profile.profileId, id, r.roundNumber))]);
    if (!setup.available || scores.some(s => s === "failed")) return NextResponse.json({ ok: false, error: "Scores unavailable." }, { status: 503 });
    const formats = Object.values((setup.values.compFormats ?? {}) as Record<string, { scoring?: string }>);
    const netInputs = formats.some(f => f.scoring === "Net" || f.scoring === "Both") ? await boardTripNetInputs(loaded.trip, today, scores.filter(s => s !== "failed")).catch(() => new Map()) : new Map();
    const courses = new Set(rounds.map(r => r.courseName?.trim()).filter(Boolean));
    const lines = scores.flatMap((score, i) => score && score !== "failed" ? boardTripMatches(loaded.trip, setup, score, netInputs.get(score.roundNumber)).map(line => courses.size > 1 && rounds[i].courseName ? `${rounds[i].courseName}  ${line}` : line) : []);
    return NextResponse.json({ ok: true, data: lines }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Scores unavailable." }, { status: 503 });
  }
}
