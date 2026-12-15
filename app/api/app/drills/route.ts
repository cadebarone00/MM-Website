import { badRequest, json, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { cleanText, isDrillId } from "@/lib/platform/liveDrills";
import { myDrillBests, startDrill } from "@/lib/platform/liveDrillsServer";

/** POST { drillId, drillName, section }: I tapped Start Drill; my friends see it live. Replies { sessionId }. */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const drillName = cleanText(body?.drillName, 80);
  if (!body || body.drillId !== "around-the-world" || drillName !== "Around the World" || !["Easy", "Medium", "Hard"].includes(String(body.difficulty))) return badRequest();
  const result = await startDrill(me, { drillId: body.drillId, drillName, section: "Putting", difficulty: body.difficulty as "Easy" | "Medium" | "Hard" });
  if (result.ok) return json({ ok: true, sessionId: result.value.sessionId }, 201);
  if (result.code === "not_installed") return json({ ok: false, error: "Live drills are not switched on yet." }, 503);
  return json({ ok: false, error: "Couldn't start the drill. Try again." }, 500);
}

export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const result = await myDrillBests(me);
  if (!result.ok) return json({ ok: false, error: "Drill results unavailable." }, 503);
  return json({ ok: true, bests: result.value });
}
