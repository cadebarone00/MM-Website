import { redirect } from "next/navigation";
import { loadWebsiteGolf } from "@/lib/website/playerGolf";
import { STATS_TABS, WebsiteStats, WebsiteUnfinished, type StatsTab } from "@/components/website/WebsiteGolfPages";
import { INSIGHTS_RANGES, type InsightsRange } from "@/lib/insights/stats";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Stats | The Maroon", robots: { index: false, follow: false } };

/** Website → Stats: the full breakdown of the signed-in golfer's rounds (?range=last10|last20|year|all, ?only18=1). */
export default async function StatsPage({ searchParams }: { searchParams: Promise<{ sample?: string; range?: string; only18?: string; tab?: string }> }) {
  const params = await searchParams;
  const sample = params.sample === "1";
  const golf = await loadWebsiteGolf(sample);
  if (golf === "signed-out") redirect("/login/email?next=%2Fdashboard%2Fstats");
  if (golf === "unfinished") return <WebsiteUnfinished active="stats" />;
  const range = INSIGHTS_RANGES.some(([id]) => id === params.range) ? params.range as InsightsRange : "all";
  const tab = STATS_TABS.some(([id]) => id === params.tab) ? params.tab as StatsTab : "overview";
  return <WebsiteStats golf={golf} tab={tab} sampleQuery={sample ? "?sample=1" : ""}
    filter={{ range, only18: params.only18 === "1", today: new Date().toISOString().slice(0, 10) }} />;
}
