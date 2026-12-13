import { badRequest, json, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { cleanText, isDrillId } from "@/lib/platform/liveDrills";
import { startDrill } from "@/lib/platform/liveDrillsServer";

/** POST { drillId, drillName, section }: I tapped Start Drill; my friends see it live. Replies { sessionId }. */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const drillName = cleanText(body?.drillName, 80);
  if (!body || !isDrillId(body.drillId) || !drillName) return badRequest();
  const result = await startDrill(me, { drillId: body.drillId, drillName, section: cleanText(body.section, 40) });
  if (result.ok) return json({ ok: true, sessionId: result.value.sessionId }, 201);
  if (result.code === "not_installed") return json({ ok: false, error: "Live drills are not switched on yet." }, 503);
  return json({ ok: false, error: "Couldn't start the drill. Try again." }, 500);
}
