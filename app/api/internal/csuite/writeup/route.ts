import { NextResponse } from "next/server";
import { storeWriteup } from "@/lib/csuite/csuiteServer";
import { chicagoNow } from "@/lib/csuite/schedule";
import { validateWriteup } from "@/lib/csuite/writeup";
import { writerAllowed } from "@/lib/csuite/writerAuth";

/**
 * POST: Claude's daily write-up (docs/csuite/writer-instructions.md). Checked against the rules and caps first; a bad one
 * gets 400 with a reason Claude can fix. One per Central date. Needs `Authorization: Bearer <CSUITE_WRITER_TOKEN>`.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (!writerAllowed(request.headers.get("authorization"), process.env.CSUITE_WRITER_TOKEN)) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401, headers });
  const body = await request.json().catch(() => null);
  const checked = validateWriteup(body, chicagoNow(new Date()).date);
  if (!checked.ok) return NextResponse.json({ ok: false, reason: checked.reason }, { status: 400, headers });
  const stored = await storeWriteup(checked.writeup);
  if (stored.status === "already_received") return NextResponse.json({ ok: false, code: "already_received", error: "Today's write-up is already in." }, { status: 409, headers });
  if (stored.status === "not_installed") return NextResponse.json({ ok: false, code: "not_installed", error: "Run supabase/csuite_core.sql first." }, { status: 503, headers });
  if (stored.status === "failed") return NextResponse.json({ ok: false, error: "Couldn't save the write-up this time." }, { status: 500, headers });
  return NextResponse.json(stored.emailAlreadySent ? { ok: true, note: "email_already_sent" } : { ok: true }, { headers });
}
