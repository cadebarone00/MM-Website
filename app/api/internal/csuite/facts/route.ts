import { NextResponse } from "next/server";
import { loadFactSheet } from "@/lib/csuite/csuiteServer";
import { writerAllowed } from "@/lib/csuite/writerAuth";

/**
 * GET: today's C-suite fact sheet for Claude's 6:45 AM scheduled write-up (docs/csuite/writer-instructions.md).
 * Needs `Authorization: Bearer <CSUITE_WRITER_TOKEN>`. 409 until the 6:30 facts run has finished.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  if (!writerAllowed(request.headers.get("authorization"), process.env.CSUITE_WRITER_TOKEN)) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401, headers });
  const result = await loadFactSheet(new Date());
  if (result.status === "not_installed") return NextResponse.json({ ok: false, code: "not_installed", error: "Run supabase/csuite_core.sql first." }, { status: 503, headers });
  if (result.status === "facts_not_ready") return NextResponse.json({ ok: false, code: "facts_not_ready", error: "The 6:30 facts run hasn't finished yet. Try again in a few minutes." }, { status: 409, headers });
  return NextResponse.json({ ok: true, factSheet: result.factSheet }, { headers });
}
