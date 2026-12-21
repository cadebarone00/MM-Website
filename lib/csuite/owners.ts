/**
 * Who counts as a C-suite owner (docs/superpowers/specs/2026-12-21-ai-csuite-design.md section 12): only Cade and Cam see
 * the approval queue, Financials and the phone pings. Their login emails live in CSUITE_OWNER_EMAILS (comma list).
 * Pure, so it can be tested without Supabase. The server guard is requireCsuiteOwner.ts.
 */
export function parseOwnerEmails(raw: string | undefined): string[] {
  return (raw ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
}

export function isCsuiteOwner(email: string | null | undefined, owners: string[]): boolean {
  if (!email) return false;
  return owners.includes(email.trim().toLowerCase());
}
