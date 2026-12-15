import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { publicTestimonials, testimonialFromRow, type ChangeInput, type ManualInput, type PublicTestimonial, type Testimonial } from "./testimonials.ts";

/**
 * Testimonials on the server (supabase/testimonials.sql), same shape as lib/feed/feedPostsServer.ts. Service role only;
 * callers check who's asking first (platform admin for the admin page; the public website only calls `approvedForWebsite`).
 * Before the SQL is run every call answers "not_installed" and the website simply shows no testimonials.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205"]);
export type Load<T> = { status: "ok"; value: T } | { status: "not_installed" } | { status: "failed" };
const fail = (code?: string): { status: "not_installed" } | { status: "failed" } => (MISSING.has(code ?? "") ? { status: "not_installed" } : { status: "failed" });

/** Everything, for the admin page. */
export async function listTestimonials(): Promise<Load<Testimonial[]>> {
  const { data, error } = await db().from("testimonials").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return fail(error.code);
  return { status: "ok", value: (data ?? []).map((row) => testimonialFromRow(row as Record<string, unknown>)) };
}

/** What the public website shows: approved + permission only, no account details. Any problem = an empty list. */
export async function approvedForWebsite(): Promise<PublicTestimonial[]> {
  try {
    const { data, error } = await db().from("testimonials").select("*").eq("status", "approved").eq("permission", true).order("approved_at", { ascending: false }).limit(30);
    if (error) return [];
    return publicTestimonials((data ?? []).map((row) => testimonialFromRow(row as Record<string, unknown>)));
  } catch { return []; }
}

/** One the owner collected by text: saved already approved (the admin is the approver), permission ticked on the form. */
export async function addManualTestimonial(input: ManualInput): Promise<Load<Testimonial>> {
  const { data, error } = await db().from("testimonials").insert({
    display_name: input.name, role: input.role, quote: input.quote, rating: input.rating, permission: true,
    status: "approved", source: "manual", approved_at: new Date().toISOString(),
  }).select("*").maybeSingle();
  if (error) return fail(error.code);
  return data ? { status: "ok", value: testimonialFromRow(data as Record<string, unknown>) } : { status: "failed" };
}

/** Approve / hide / bring back to pending, or fix typos. Approving needs permission (the database enforces it too). */
export async function changeTestimonial(id: string, change: ChangeInput): Promise<Load<Testimonial> | { status: "no_permission" } | { status: "not_found" }> {
  const row: Record<string, unknown> = {};
  if (change.status) { row.status = change.status; row.approved_at = change.status === "approved" ? new Date().toISOString() : null; }
  if (change.editedQuote !== undefined) row.edited_quote = change.editedQuote;
  if (change.displayName !== undefined) row.display_name = change.displayName;
  if (change.role !== undefined) row.role = change.role;
  const { data, error } = await db().from("testimonials").update(row).eq("id", id).select("*").maybeSingle();
  if (error) return error.code === "23514" ? { status: "no_permission" } : fail(error.code);
  return data ? { status: "ok", value: testimonialFromRow(data as Record<string, unknown>) } : { status: "not_found" };
}
