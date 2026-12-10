import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { withEditedStats } from "@/lib/platform/playerRoundStatEdits";
import { getMyPlayerRounds, updateMyPlayerRoundStats } from "@/lib/platform/playerRoundsServer";

const headers = { "Cache-Control": "no-store" };

/**
 * Edit my stats after a round is submitted (owner 2026-12-10, project_specs.md "Edit my stats after a round is submitted").
 *   PATCH { id, stats: [{ putts, fairway, green, penalties }] }   one entry per hole, same order as the round's holes.
 * Only my own round; scores, total and handicap never change (the database re-checks).
 */
export async function PATCH(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in first." }, { status: 401, headers });
  const me = current.profile.profileId;
  const body = await request.json().catch(() => null) as { id?: unknown; stats?: unknown } | null;
  const id = typeof body?.id === "string" && body.id.length > 0 && body.id.length <= 200 ? body.id : null;
  if (!id) return NextResponse.json({ ok: false, error: "Missing round." }, { status: 400, headers });

  const mine = await getMyPlayerRounds(me);
  if (mine.status !== "ok") return NextResponse.json({ ok: false, error: "Couldn't load your rounds. Try again." }, { status: 503, headers });
  const round = mine.rounds.find((r) => r.id === id);
  if (!round) return NextResponse.json({ ok: false, error: "That round isn't on your profile anymore." }, { status: 404, headers });

  let holes;
  try {
    holes = withEditedStats(round, body?.stats);
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Bad stats." }, { status: 400, headers });
  }
  const saved = await updateMyPlayerRoundStats(me, id, holes);
  if (saved.status === "ok") return NextResponse.json({ ok: true, data: { round: saved.value } }, { headers });
  const [status, error] = {
    "not-installed": [503, "Editing stats isn't switched on yet."],
    "not-found": [404, "That round isn't on your profile anymore."],
    refused: [403, saved.message || "That change isn't allowed."],
    failed: [500, "Couldn't save that. Try again."],
  }[saved.status] as [number, string];
  return NextResponse.json({ ok: false, error }, { status, headers });
}
