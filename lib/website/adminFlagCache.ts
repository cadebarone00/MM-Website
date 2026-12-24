/**
 * A short memory of "is this account an admin?" for middleware.ts (Supabase clean-up 2026-12-24,
 * docs/supabase-cleanup-plan-2026-12-24.md "Speed fixes" item 4). Without it, every walled website page a signed-in person
 * opened read profiles.platform_role again.
 *
 * Safe because: the key is the account id the server got from Supabase's own session check (never anything the visitor
 * sends), the memory lives only in the server, and an answer is kept for at most `ttlMs` (60 seconds), so an admin who is
 * removed loses access within a minute. A failed look-up is never remembered. Pure (the clock is passed in) for tests.
 */
export const ADMIN_FLAG_TTL_MS = 60_000;

export function createAdminFlagCache(ttlMs = ADMIN_FLAG_TTL_MS, maxEntries = 2000, now: () => number = Date.now) {
  const entries = new Map<string, { admin: boolean; expires: number }>();
  return {
    /** The remembered answer while it's fresh, otherwise `lookup` (which may throw: then nothing is remembered). */
    async get(userId: string, lookup: (userId: string) => Promise<boolean>): Promise<boolean> {
      const hit = entries.get(userId);
      if (hit && hit.expires > now()) return hit.admin;
      entries.delete(userId);
      const admin = await lookup(userId);
      // Oldest first out when full (a Map keeps the order things were added).
      while (entries.size >= maxEntries) entries.delete(entries.keys().next().value as string);
      entries.set(userId, { admin, expires: now() + ttlMs });
      return admin;
    },
  };
}
