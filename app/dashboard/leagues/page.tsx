import { redirect } from "next/navigation";
import { loadWebsiteLeagues } from "@/lib/website/dashboardAccount";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { WebsiteLeaguesPage } from "@/components/website/WebsiteEventLists";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Leagues | Balata", robots: { index: false, follow: false } };

/** Dashboard → Leagues: the leagues you're in (the app's own list), read-only. */
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string; tab?: string }> }) {
  const params = await searchParams;
  const sample = params.sample === "1";
  const data = await loadWebsiteLeagues(sample);
  if (data === "signed-out") redirect("/login/email?next=%2Fdashboard%2Fleagues");
  if (data === "unfinished") return <WebsiteUnfinished active="leagues" />;
  return <WebsiteLeaguesPage data={data} asked={params.tab} sampleQuery={sample ? "?sample=1" : ""} />;
}
