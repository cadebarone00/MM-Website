import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { changeFromBody, manualFromBody } from "@/lib/testimonials/testimonials";
import { addManualTestimonial, changeTestimonial, listTestimonials } from "@/lib/testimonials/testimonialsServer";

/**
 * Testimonials admin (platform admins only; project_specs.md "Feature: Testimonial collector").
 *   GET                                       every testimonial
 *   POST { name, role?, quote, rating?, permission: true }   add one collected by text (saved approved)
 *   PATCH { id, status?, editedQuote?, displayName?, role? } approve / hide / back to pending / fix typos
 */
const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });
const NOT_INSTALLED = "Testimonials aren't set up in the database yet (run supabase/testimonials.sql).";

async function admin() {
  const check = await requirePlatformAdmin();
  return check.status === "ok" ? check.userId : check.status === "signed-out" ? "signed-out" : null;
}

export async function GET() {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const result = await listTestimonials();
  if (result.status !== "ok") return fail(result.status === "not_installed" ? 503 : 500, result.status === "not_installed" ? NOT_INSTALLED : "Couldn't load testimonials.");
  return NextResponse.json({ ok: true, testimonials: result.value }, { headers });
}

export async function POST(request: Request) {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const parsed = manualFromBody(await request.json().catch(() => null) as Record<string, unknown> | null);
  if (!parsed.ok) return fail(400, parsed.error);
  const result = await addManualTestimonial(parsed.value);
  if (result.status !== "ok") return fail(result.status === "not_installed" ? 503 : 500, result.status === "not_installed" ? NOT_INSTALLED : "Couldn't save that.");
  return NextResponse.json({ ok: true, testimonial: result.value }, { headers });
}

export async function PATCH(request: Request) {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const id = typeof body?.id === "string" && UUID.test(body.id) ? body.id : null;
  if (!id) return fail(400, "Which testimonial?");
  const parsed = changeFromBody(body);
  if (!parsed.ok) return fail(400, parsed.error);
  const result = await changeTestimonial(id, parsed.value);
  if (result.status === "no_permission") return fail(409, "This person didn't give permission to share it, so it can't be approved.");
  if (result.status === "not_found") return fail(404, "That testimonial no longer exists.");
  if (result.status !== "ok") return fail(result.status === "not_installed" ? 503 : 500, result.status === "not_installed" ? NOT_INSTALLED : "Couldn't save that.");
  return NextResponse.json({ ok: true, testimonial: result.value }, { headers });
}
