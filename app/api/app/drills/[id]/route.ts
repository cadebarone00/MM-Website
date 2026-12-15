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
  const finish = body.finish === true;
  const cancel = body.cancel === true;
  if (finish === cancel || (finish && (!Number.isInteger(body.made) || Number(body.made) < 0 || Number(body.made) > 10))) return badRequest();
  const result = await updateDrill(me, id, { ...(finish ? { made: Number(body.made), finish: true } : { cancel: true }) });
  if (result.ok) return json({ ok: true });
  if (result.code === "not_found") return json({ ok: false, error: "Drill not found." }, 404);
  if (result.code === "not_installed") return json({ ok: false, error: "Live drills are not switched on yet." }, 503);
  return json({ ok: false, error: "Couldn't save the drill. Try again." }, 500);
}
