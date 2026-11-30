import { redirect } from "next/navigation";
import { loadWebsiteGolf } from "@/lib/website/playerGolf";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { WebsiteTrips } from "@/components/website/WebsiteEventLists";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Golf trips | The Maroon", robots: { index: false, follow: false } };

/** Dashboard → Golf trips: coming up and played, read-only (the app does the rest). */
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string; tab?: string }> }) {
  const params = await searchParams;
  const sample = params.sample === "1";
  const golf = await loadWebsiteGolf(sample);
  if (golf === "signed-out") redirect("/login/email?next=%2Fdashboard%2Ftrips");
  if (golf === "unfinished") return <WebsiteUnfinished active="trips" />;
  return <WebsiteTrips golf={golf} asked={params.tab} sampleQuery={sample ? "?sample=1" : ""} />;
}
