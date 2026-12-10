import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { readScoreSheet, scoreTemplate, type SheetRound } from "@/lib/platform/pastTripScoreSheet";

export const runtime = "nodejs";

/**
 * Import a trip → Scores → the spreadsheet (owner 2026-12-09, project_specs.md "Scores page as scorecards, or upload a
 * spreadsheet"). GET ?r=<rounds JSON>: the template (the trip's rounds and players filled in, scores empty) as an .xlsx
 * download. POST (form: file, rounds): the filled-in file read back into scores. Nothing is saved here.
 */

/** The rounds the app sends: shape-checked and capped (it only echoes them back into a sheet). */
function roundsFrom(value: unknown): SheetRound[] | null {
  if (!Array.isArray(value) || value.length > 62) return null;
  const ok = value.every((r) => r && Number.isInteger(r.number) && typeof r.title === "string" && r.title.length <= 300 && (r.holes === 9 || r.holes === 18)
    && Array.isArray(r.par) && r.par.length <= 18 && typeof r.stats === "boolean" && Array.isArray(r.rows) && r.rows.length <= 64
    && r.rows.every((x: { key?: unknown; name?: unknown }) => typeof x?.key === "string" && typeof x?.name === "string" && x.name.length <= 200));
  return ok ? value as SheetRound[] : null;
}

export async function GET(request: Request) {
  let rounds: SheetRound[] | null = null;
  try { rounds = roundsFrom(JSON.parse(new URL(request.url).searchParams.get("r") ?? "")); } catch { rounds = null; }
  if (!rounds?.length) return NextResponse.json({ ok: false, error: "No rounds need scores." }, { status: 400 });
  return new Response(Buffer.from(scoreTemplate(rounds)), { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": 'attachment; filename="trip-scores.xlsx"', "Cache-Control": "no-store",
  } });
}

export async function POST(request: Request) {
  const current = await getCurrentProfileForRequest(request).catch(() => null);
  if (!current || current.status !== "ok") return NextResponse.json({ ok: false, error: "Log in to upload scores." }, { status: 401 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  let rounds: SheetRound[] | null = null;
  try { rounds = roundsFrom(JSON.parse(String(form?.get("rounds") ?? ""))); } catch { rounds = null; }
  if (!(file instanceof Blob) || !rounds) return NextResponse.json({ ok: false, error: "Choose the filled-in sheet." }, { status: 400 });
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) return NextResponse.json({ ok: false, error: "Choose an Excel or CSV file under 5 MB." }, { status: 400 });
  return NextResponse.json({ ok: true, ...readScoreSheet(new Uint8Array(await file.arrayBuffer()), rounds) });
}
