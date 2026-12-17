import "server-only";
import { dailySeries, failureReason, periodStart, readRows, topPages, topSources, totals, VISITS_RANGES, type VisitsPeriod, type VisitsRange, type WebsiteVisits } from "./websiteVisits";

// Reads website visit totals from Vercel Web Analytics for Balata HQ.
// Needs 3 private settings (server only): VERCEL_ANALYTICS_TOKEN, VERCEL_ANALYTICS_PROJECT_ID, VERCEL_ANALYTICS_TEAM_ID.
// Answers are kept in memory for 1 hour (failures for 5 minutes) so HQ doesn't ask Vercel on every visit.

const API = "https://api.vercel.com/v1/query/web-analytics/visits/aggregate";
const KEEP_MS = 60 * 60 * 1000;
const KEEP_FAILURE_MS = 5 * 60 * 1000;

let saved: { until: number; value: WebsiteVisits } | null = null;

class VercelError extends Error { constructor(readonly status: number) { super(`Vercel ${status}`); } }

export async function loadWebsiteVisits(): Promise<WebsiteVisits> {
  if (saved && saved.until > Date.now()) return saved.value;
  const now = new Date();
  const checkedAt = now.toISOString();
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  const projectId = process.env.VERCEL_ANALYTICS_PROJECT_ID;
  const teamId = process.env.VERCEL_ANALYTICS_TEAM_ID;
  if (!token || !projectId) return { state: "unavailable", checkedAt, reason: "Not connected yet: add VERCEL_ANALYTICS_TOKEN and VERCEL_ANALYTICS_PROJECT_ID in Vercel settings." };

  const ask = async (by: string, days: number, limit = 10) => {
    const params = new URLSearchParams({ projectId, since: periodStart(now, days), until: checkedAt, limit: String(limit), filter: "environment eq 'production'" });
    params.append("by", by);
    if (teamId) params.set("teamId", teamId);
    const response = await fetch(`${API}?${params}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new VercelError(response.status);
    return readRows(await response.json());
  };
  const period = async (range: VisitsRange): Promise<VisitsPeriod> => {
    const days = Number(range);
    const [sum, daily, pages, sources] = await Promise.all([ask("environment", days, 1), ask("day", days, 100), ask("requestPath", days, 20), ask("referrerHostname", days, 10)]);
    return { ...totals(sum), daily: dailySeries(daily, now, days), topPages: topPages(pages), topSources: topSources(sources) };
  };

  let value: WebsiteVisits;
  try {
    const [week, month] = await Promise.all(VISITS_RANGES.map(period));
    value = { state: "available", checkedAt, periods: { "7": week, "28": month } };
  } catch (error) {
    const reason = error instanceof VercelError ? failureReason(error.status) : error instanceof Error && error.name === "TimeoutError" ? "Vercel took too long to answer. Try again later." : "Couldn't read the answer from Vercel. Try again later.";
    value = { state: "unavailable", checkedAt, reason };
  }
  saved = { until: Date.now() + (value.state === "available" ? KEEP_MS : KEEP_FAILURE_MS), value };
  return value;
}
