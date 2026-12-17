// Website visits for Balata HQ: turns Vercel Web Analytics answers into the numbers HQ shows.
// Pure functions only (no network) so they can be tested. The fetching lives in websiteVisitsServer.ts.

export type VisitsRange = "7" | "28";
export const VISITS_RANGES: VisitsRange[] = ["7", "28"];

export type RankedRow = { label: string; pageViews: number };
export type VisitsPeriod = {
  visitors: number;
  pageViews: number;
  daily: { date: string; pageViews: number }[];
  topPages: RankedRow[];
  topSources: RankedRow[];
};
export type WebsiteVisits =
  | { state: "available"; checkedAt: string; periods: Record<VisitsRange, VisitsPeriod> }
  | { state: "unavailable"; checkedAt: string; reason: string };

type Row = Record<string, unknown>;

/** The rows inside a Vercel answer. Throws if the answer isn't the expected shape. */
export function readRows(json: unknown): Row[] {
  const data = (json as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) throw new Error("Unexpected answer from Vercel");
  return data.filter((row): row is Row => typeof row === "object" && row !== null);
}

function num(value: unknown): number {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0;
}
/** Page views in one row (Vercel calls it "count"; other names accepted just in case). */
export const rowPageViews = (row: Row) => num(row.count ?? row.pageViews ?? row.total);
export const rowVisitors = (row: Row) => num(row.visitors);

/** Totals for a period: rows from a query broken down by "environment" (production only). */
export function totals(rows: Row[]): { visitors: number; pageViews: number } {
  return rows.reduce<{ visitors: number; pageViews: number }>((sum, row) => ({ visitors: sum.visitors + rowVisitors(row), pageViews: sum.pageViews + rowPageViews(row) }), { visitors: 0, pageViews: 0 });
}

/** First day (UTC, YYYY-MM-DD) of a period that ends today. */
export function periodStart(now: Date, days: number): string {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1)));
  return start.toISOString().slice(0, 10);
}

/** One entry per day of the period, oldest first; days Vercel didn't mention count as 0. */
export function dailySeries(rows: Row[], now: Date, days: number): { date: string; pageViews: number }[] {
  const byDay = new Map<string, number>();
  for (const row of rows) {
    if (typeof row.timestamp !== "string") continue;
    const day = row.timestamp.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + rowPageViews(row));
  }
  const first = new Date(periodStart(now, days) + "T00:00:00Z");
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(first.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    return { date, pageViews: byDay.get(date) ?? 0 };
  });
}

/** HQ's own pages are hidden from the top pages list. */
export const isHiddenPath = (path: string) => /^\/(admin|dev)(\/|$)/.test(path);

/** Top pages, most viewed first, HQ/dev pages and Vercel's "Others" bucket removed. */
export function topPages(rows: Row[], count = 5): RankedRow[] {
  return rows
    .map(row => ({ label: typeof row.requestPath === "string" ? row.requestPath : "", pageViews: rowPageViews(row) }))
    .filter(row => row.label.startsWith("/") && !isHiddenPath(row.label) && row.pageViews > 0)
    .sort((a, b) => b.pageViews - a.pageViews)
    .slice(0, count);
}

/** "www.google.com" -> "google.com"; no referrer -> "Direct (typed in or app link)". */
export function sourceLabel(host: unknown): string {
  const text = typeof host === "string" ? host.trim().toLowerCase().replace(/^www\./, "") : "";
  return text || "Direct (typed in or app link)";
}

/** Top places visitors came from, merged by label, our own site left out. */
export function topSources(rows: Row[], count = 5): RankedRow[] {
  const merged = new Map<string, number>();
  for (const row of rows) {
    if (row.referrerHostname === "Others") continue;
    const label = sourceLabel(row.referrerHostname);
    if (label.endsWith("balatagolfapp.com")) continue;
    merged.set(label, (merged.get(label) ?? 0) + rowPageViews(row));
  }
  return [...merged].map(([label, pageViews]) => ({ label, pageViews })).filter(row => row.pageViews > 0).sort((a, b) => b.pageViews - a.pageViews).slice(0, count);
}

/** Plain-English reason shown in HQ when Vercel says no. */
export function failureReason(status: number): string {
  if (status === 401 || status === 403) return "Vercel refused the key. Check VERCEL_ANALYTICS_TOKEN.";
  if (status === 402) return "Vercel says this isn't included in your current plan.";
  if (status === 404) return "Vercel can't find Web Analytics for this project. Make sure it's enabled and the project ID is right.";
  if (status === 429) return "Vercel asked us to slow down. Try again in a few minutes.";
  return `Vercel didn't answer properly (error ${status}). Try again later.`;
}
