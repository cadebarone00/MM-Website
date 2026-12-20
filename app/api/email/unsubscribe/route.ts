import { NextResponse, type NextRequest } from "next/server";
import { isUnsubscribeToken } from "@/lib/website/welcomeSeries";
import { unsubscribeByToken } from "@/lib/website/welcomeSeriesServer";

/**
 * POST ?t=<code> — unsubscribe from Balata list email. Called two ways:
 *   1. Gmail / Yahoo's own "Unsubscribe" button (one-click, body "List-Unsubscribe=One-Click"): answers 200, no page.
 *   2. The button on /email/unsubscribe (a normal form): goes back to that page saying it's done.
 * Works in every site mode, signed in or not (unsubscribing must always work). The random code is the only key.
 */
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("t");
  const form = await request.formData().catch(() => null);
  const oneClick = form?.get("List-Unsubscribe") === "One-Click";
  const result = isUnsubscribeToken(token) ? await unsubscribeByToken(token) : "unknown";
  if (oneClick) return new NextResponse(null, { status: result === "failed" ? 500 : 200, headers: { "Cache-Control": "no-store" } });
  const page = new URL("/email/unsubscribe", request.nextUrl.origin);
  page.searchParams.set("status", result);
  return NextResponse.redirect(page, 303);
}
