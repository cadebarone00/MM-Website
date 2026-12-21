import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { isCsuiteOwner, parseOwnerEmails } from "./owners";

export type CsuiteOwnerCheck = { status: "signed-out" } | { status: "forbidden" } | { status: "ok"; userId: string; email: string };

/**
 * Server guard for the C-suite pages and routes: a platform admin AND an email listed in CSUITE_OWNER_EMAILS.
 * Other admins are "forbidden" (callers answer 404, so the pages don't exist for them).
 */
export async function requireCsuiteOwner(): Promise<CsuiteOwnerCheck> {
  const admin = await requirePlatformAdmin();
  if (admin.status !== "ok") return admin;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  const email = user?.email ?? null;
  if (!user || user.id !== admin.userId || !email) return { status: "forbidden" };
  if (!isCsuiteOwner(email, parseOwnerEmails(process.env.CSUITE_OWNER_EMAILS))) return { status: "forbidden" };
  return { status: "ok", userId: admin.userId, email: email.toLowerCase() };
}
