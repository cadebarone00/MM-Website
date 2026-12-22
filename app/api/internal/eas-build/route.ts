import { after, NextResponse } from "next/server";
import { buildEventFrom } from "@/lib/releases/releases";
import { expoSignatureOk } from "@/lib/releases/expoSignature";
import { recordBuild } from "@/lib/releases/releasesServer";

/**
 * POST — Expo (EAS) calls this when an app build ends (`eas webhook:create --event BUILD`, owner 2026-12-21). Signed with
 * EAS_WEBHOOK_SECRET (header expo-signature); anything else is refused. We answer at once and save the build and its
 * changes (from GitHub) right after, for HQ → Releases.
 */
export const runtime = "nodejs";
export const maxDuration = 120;
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const raw = await request.text();
  if (!expoSignatureOk(raw, request.headers.get("expo-signature"), process.env.EAS_WEBHOOK_SECRET)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401, headers });
  }
  let body: unknown = null;
  try { body = JSON.parse(raw); } catch { /* bad JSON = not a build */ }
  const event = buildEventFrom(body);
  if (!event) return NextResponse.json({ ok: true, ignored: true }, { headers });
  after(() => recordBuild(event).then((r) => { if (!r.ok) console.error("Releases:", r.error); }));
  return NextResponse.json({ ok: true }, { headers });
}
