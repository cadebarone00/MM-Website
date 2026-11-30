import { redirect } from "next/navigation";
import { loadWebsiteLeagues } from "@/lib/website/dashboardAccount";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { WebsiteLeaguesPage } from "@/components/website/WebsiteAccountPages";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Leagues | Balata", robots: { index: false, follow: false } };

/** Dashboard → Leagues: the leagues you're in (the app's own list), read-only. */
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const sample = (await searchParams).sample === "1";
  const data = await loadWebsiteLeagues(sample);
  if (data === "signed-out") redirect("/login/email?next=%2Fdashboard%2Fleagues");
  if (data === "unfinished") return <WebsiteUnfinished active="leagues" />;
  return <WebsiteLeaguesPage data={data} sampleQuery={sample ? "?sample=1" : ""} />;
}
