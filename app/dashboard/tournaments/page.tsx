import { redirect } from "next/navigation";
import { loadWebsiteGolf } from "@/lib/website/playerGolf";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { WebsiteTournaments } from "@/components/website/WebsiteEventLists";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Tournaments | The Maroon", robots: { index: false, follow: false } };

/** Dashboard → Tournaments: every tournament played, with the team, read-only. */
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string; tab?: string }> }) {
  const params = await searchParams;
  const sample = params.sample === "1";
  const golf = await loadWebsiteGolf(sample);
  if (golf === "signed-out") redirect("/login/email?next=%2Fdashboard%2Ftournaments");
  if (golf === "unfinished") return <WebsiteUnfinished active="tournaments" />;
  return <WebsiteTournaments golf={golf} asked={params.tab} sampleQuery={sample ? "?sample=1" : ""} />;
}
