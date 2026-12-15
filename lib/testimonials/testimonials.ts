/**
 * Testimonials, shared rules (project_specs.md "Feature: Testimonial collector"). Pure TypeScript: the admin page, the
 * server and the website all use these. Nothing is public until an admin approves it AND the person gave permission.
 */
export type TestimonialStatus = "pending" | "approved" | "hidden";
export type TestimonialSource = "app" | "manual";

export type Testimonial = {
  id: string; displayName: string; role: string | null; quote: string; editedQuote: string | null; rating: number | null;
  anonymous: boolean; permission: boolean; status: TestimonialStatus; source: TestimonialSource; milestone: string | null;
  createdAt: string; approvedAt: string | null;
};

/** What the public website gets: nothing that identifies the account. */
export type PublicTestimonial = { id: string; name: string; role: string | null; quote: string; rating: number | null };

export const LIMITS = { quoteMin: 10, quoteMax: 600, name: 60, role: 60 } as const;
/** The website section stays hidden until at least this many are approved. */
export const MIN_TO_SHOW = 3;

export function testimonialFromRow(row: Record<string, unknown>): Testimonial {
  return {
    id: String(row.id), displayName: String(row.display_name), role: (row.role as string | null) ?? null, quote: String(row.quote),
    editedQuote: (row.edited_quote as string | null) ?? null, rating: (row.rating as number | null) ?? null,
    anonymous: row.anonymous === true, permission: row.permission === true, status: row.status as TestimonialStatus,
    source: row.source as TestimonialSource, milestone: (row.milestone as string | null) ?? null,
    createdAt: String(row.created_at), approvedAt: (row.approved_at as string | null) ?? null,
  };
}

/** The words that get shown: the admin's typo fix if there is one, otherwise what the person wrote. */
export const shownQuote = (t: Pick<Testimonial, "quote" | "editedQuote">) => (t.editedQuote?.trim() || t.quote).trim();

/** Approved + permission only, newest first. Anonymous ones show as "Anonymous" with no role. */
export function publicTestimonials(rows: Testimonial[]): PublicTestimonial[] {
  return rows
    .filter((t) => t.status === "approved" && t.permission)
    .sort((a, b) => (b.approvedAt ?? b.createdAt).localeCompare(a.approvedAt ?? a.createdAt))
    .map((t) => ({ id: t.id, name: t.anonymous ? "Anonymous" : t.displayName, role: t.anonymous ? null : t.role, quote: shownQuote(t), rating: t.rating }));
}

/** Whether the website section should show at all. */
export const enoughToShow = (items: readonly unknown[]) => items.length >= MIN_TO_SHOW;

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max + 1) : "");

/** A testimonial the owner collected by text ("they said OK" must be ticked). */
export type ManualInput = { name: string; role: string | null; quote: string; rating: number | null };
export function manualFromBody(body: Record<string, unknown> | null): Parsed<ManualInput> {
  if (!body) return { ok: false, error: "Nothing was sent." };
  const name = text(body.name, LIMITS.name), role = text(body.role, LIMITS.role), quote = text(body.quote, LIMITS.quoteMax);
  if (!name) return { ok: false, error: "Add the person's name." };
  if (name.length > LIMITS.name) return { ok: false, error: `Name is too long (max ${LIMITS.name}).` };
  if (role.length > LIMITS.role) return { ok: false, error: `Role is too long (max ${LIMITS.role}).` };
  if (quote.length < LIMITS.quoteMin) return { ok: false, error: `The quote needs at least ${LIMITS.quoteMin} characters.` };
  if (quote.length > LIMITS.quoteMax) return { ok: false, error: `The quote is too long (max ${LIMITS.quoteMax}).` };
  if (body.permission !== true) return { ok: false, error: "Tick the box to confirm they said it's OK to use it." };
  const rating = body.rating == null || body.rating === "" ? null : Number(body.rating);
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) return { ok: false, error: "Rating must be 1 to 5, or empty." };
  return { ok: true, value: { name, role: role || null, quote, rating } };
}

/** An admin change to an existing one: a new status, or edited words. */
export type ChangeInput = { status?: TestimonialStatus; editedQuote?: string | null; displayName?: string; role?: string | null };
export function changeFromBody(body: Record<string, unknown> | null): Parsed<ChangeInput> {
  if (!body) return { ok: false, error: "Nothing was sent." };
  const out: ChangeInput = {};
  if (body.status !== undefined) {
    if (body.status !== "pending" && body.status !== "approved" && body.status !== "hidden") return { ok: false, error: "Unknown status." };
    out.status = body.status;
  }
  if (body.editedQuote !== undefined) {
    const q = text(body.editedQuote, LIMITS.quoteMax);
    if (q && (q.length < LIMITS.quoteMin || q.length > LIMITS.quoteMax)) return { ok: false, error: `The quote needs ${LIMITS.quoteMin} to ${LIMITS.quoteMax} characters.` };
    out.editedQuote = q || null;
  }
  if (body.displayName !== undefined) {
    const n = text(body.displayName, LIMITS.name);
    if (!n || n.length > LIMITS.name) return { ok: false, error: `Name needs 1 to ${LIMITS.name} characters.` };
    out.displayName = n;
  }
  if (body.role !== undefined) {
    const r = text(body.role, LIMITS.role);
    if (r.length > LIMITS.role) return { ok: false, error: `Role is too long (max ${LIMITS.role}).` };
    out.role = r || null;
  }
  if (Object.keys(out).length === 0) return { ok: false, error: "Nothing to change." };
  return { ok: true, value: out };
}
