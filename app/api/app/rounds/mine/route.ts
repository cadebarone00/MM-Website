import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ownerCanChange, withEditedStrokes } from "@/lib/platform/playerRoundOwnerEdits";
import { deleteMyPlayerRound, getMyPlayerRounds, updateMyPlayerRoundStrokes, type OwnerRoundResult } from "@/lib/platform/playerRoundsServer";

/**
 * Profile → Rounds: edit / delete my Play rounds (owner 2026-12-01). POST { action: "delete", id } or
 * { action: "edit", id, strokes: number[] }. `id` = the round's id (its source key). Only my own copy of a Play /
 * Import Round round; friends' copies, the game result and game money never change.
 */
export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  let body: { action?: unknown; id?: unknown; strokes?: unknown };
  try { body = await request.json(); } catch { body = {}; }
  const id = typeof body.id === "string" && body.id.length > 0 && body.id.length <= 200 ? body.id : null;
  if (!id || (body.action !== "delete" && body.action !== "edit")) return NextResponse.json({ ok: false, code: "bad_request", message: "Missing round." }, { status: 400 });

  const mine = await getMyPlayerRounds(user.id);
  if (mine.status !== "ok") return NextResponse.json({ ok: false, code: "failed", message: "Couldn't load your rounds. Try again." }, { status: 503 });
  const round = mine.rounds.find((r) => r.id === id);
  if (!round) return NextResponse.json({ ok: false, code: "not_found", message: "That round isn't on your profile anymore." }, { status: 404 });
  if (!ownerCanChange(round)) return NextResponse.json({ ok: false, code: "refused", message: "Only your own Play rounds can be changed." }, { status: 403 });

  if (body.action === "delete") return reply(await deleteMyPlayerRound(user.id, id), () => ({}));

  let edited;
  try {
    edited = withEditedStrokes(round, body.strokes as number[]);
  } catch (error) {
    return NextResponse.json({ ok: false, code: "bad_round", message: error instanceof Error ? error.message : "Bad scores." }, { status: 400 });
  }
  return reply(await updateMyPlayerRoundStrokes(user.id, edited), (saved) => ({ round: saved }));
}

function reply<T>(result: OwnerRoundResult<T>, fields: (value: T) => object) {
  if (result.status === "ok") return NextResponse.json({ ok: true, ...fields(result.value) });
  const [status, message] = {
    "not-installed": [503, "Editing rounds isn't set up in this database yet."],
    "not-found": [404, "That round isn't on your profile anymore."],
    refused: [403, result.message || "That change isn't allowed."],
    failed: [500, "That didn't work. Try again."],
  }[result.status] as [number, string];
  return NextResponse.json({ ok: false, code: result.status.replace("-", "_"), message }, { status });
}
