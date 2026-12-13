import { badRequest, json, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { isId } from "@/lib/platform/eventInvites";
import { cleanText } from "@/lib/platform/liveDrills";
import { updateDrill } from "@/lib/platform/liveDrillsServer";

/** PATCH { score?, finish? }: my own drill: set its score (null clears it) and/or finish it. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!isId(id) || !body) return badRequest();
  const score = body.score === undefined ? undefined : body.score === null ? null : cleanText(body.score, 40);
  if (score === null && body.score !== null && body.score !== undefined) return badRequest();
  const result = await updateDrill(me, id, { score, finish: body.finish === true });
  if (result.ok) return json({ ok: true });
  if (result.code === "not_found") return json({ ok: false, error: "Drill not found." }, 404);
  if (result.code === "not_installed") return json({ ok: false, error: "Live drills are not switched on yet." }, 503);
  return json({ ok: false, error: "Couldn't save the drill. Try again." }, 500);
}
