import "server-only";

/**
 * QC's "crashes and errors" count for the last 24 hours.
 *
 * Returns null for now, so the group scores 0 and says "needs a number". Vercel's documented REST API only offers a
 * live log stream per deployment, not an error count, and we don't guess endpoints. When a documented count endpoint
 * is confirmed, read it here using VERCEL_API_TOKEN, VERCEL_PROJECT_ID and VERCEL_TEAM_ID (read-only token).
 */
export async function fetchErrors24h(): Promise<number | null> {
  return null;
}
