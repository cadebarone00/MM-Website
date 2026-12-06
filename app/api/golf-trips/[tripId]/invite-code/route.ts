import { NextResponse } from "next/server";

/**
 * Retired (spec "Invites cleanup" 2026-12-06): trips no longer have a 6-character invite code. The organizer shares
 * the Trip link (/api/golf-trips/<id>/join-link) instead. Kept only so old app builds get a clear answer.
 */
const gone = () => NextResponse.json({ ok: false, error: "Trip codes were replaced by the trip link in Settings." }, { status: 410, headers: { "Cache-Control": "private, no-store" } });

export const GET = gone;
export const POST = gone;
