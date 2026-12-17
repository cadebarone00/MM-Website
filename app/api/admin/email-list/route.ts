import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

/**
 * POST: adds every "yes" that isn't in Resend yet to the Balata email list (the "Add to email list" button on
 * /admin/launch-interest; project_specs.md "Email list with topics", owner 2026-12-17). Platform admins only.
 */
export async function POST() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") return NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401 });
  if (check.status === "forbidden") return NextResponse.json({ ok: false, error: "Admins only." }, { status: 403 });
  try {
    const { syncPending } = await import("@/lib/website/emailListServer");
    return NextResponse.json({ ok: true, ...(await syncPending()) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("email list sync failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't read the list. Has supabase/launch_interest_marketing.sql been run?" }, { status: 503 });
  }
}
