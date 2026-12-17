import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { isLeagueScoreUuid, leagueScoreOperationFrom } from "@/lib/platform/leagueScoreOperationRequest";
import { notifyLeague, signalsAfter } from "@/lib/platform/liveSignalServer";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const replyError = (code: string | undefined) => code === "PGRST202" || code === "42883" || code === "42P01"
  ? NextResponse.json({ ok: false, code: "not_installed", message: "Score synchronization is not set up yet." }, { status: 503, headers })
  : code === "42501" || code === "22023"
    ? NextResponse.json({ ok: false, code: "refused", message: "This score change cannot be applied. Refresh the league and review the card." }, { status: 403, headers })
    : NextResponse.json({ ok: false, code: "failed", message: "Could not synchronize the score. Try again." }, { status: 503, headers });

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isLeagueScoreUuid(id)) return NextResponse.json({ ok: false, code: "bad_request" }, { status: 400, headers });
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401, headers });
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_league_score_versions", { p_actor: user.id, p_league: id });
  if (error) return replyError(error.code);
  if (!Array.isArray(data)) return replyError(undefined);
  return NextResponse.json({ ok: true, versions: data }, { headers });
}

async function savePOST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isLeagueScoreUuid(id)) return NextResponse.json({ ok: false, code: "bad_request" }, { status: 400, headers });
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401, headers });
  const operation = leagueScoreOperationFrom(await request.json().catch(() => null));
  if (!operation) return NextResponse.json({ ok: false, code: "bad_request" }, { status: 400, headers });
  const { data, error } = await createSupabaseServiceRoleClient().rpc("apply_league_score_operation", { p_actor: user.id, p_league: id, p_player: operation.player, p_hole: operation.hole, p_strokes: operation.strokes, p_base: operation.baseVersion, p_op: operation.operationId });
  if (error) return replyError(error.code);
  if (!data || typeof data !== "object" || !["applied", "duplicate", "conflict"].includes(data.status) || !Number.isSafeInteger(data.version) || data.version < 0) return replyError(undefined);
  return NextResponse.json({ ok: true, result: data }, { headers });
}

// Phones looking at it look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsAfter(({ id }: { id: string }) => notifyLeague(id), savePOST);
