import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { loadHqOverview } from "@/app/admin/hq/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (check.status === "forbidden") return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json(await loadHqOverview(), { headers: { "Cache-Control": "private, no-store" } });
}
