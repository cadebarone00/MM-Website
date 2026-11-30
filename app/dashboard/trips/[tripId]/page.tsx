import { redirect } from "next/navigation";
import { loadWebsiteTrip } from "@/lib/website/tripDashboard";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { WebsiteTripDashboard, WebsiteTripMessage } from "@/components/website/WebsiteTripDashboard";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Golf trip | Balata", robots: { index: false, follow: false } };

/** Dashboard → Golf trips → one trip: the app's trip as a read-only desktop dashboard (members only). */
export default async function Page({ params, searchParams }: { params: Promise<{ tripId: string }>; searchParams: Promise<{ sample?: string }> }) {
  const { tripId } = await params;
  const sample = (await searchParams).sample === "1";
  const data = await loadWebsiteTrip(tripId, sample);
  if (data === "signed-out") redirect(`/login/email?next=${encodeURIComponent(`/dashboard/trips/${tripId}`)}`);
  if (data === "unfinished") return <WebsiteUnfinished active="trips" />;
  if (data === "not-found") return <WebsiteTripMessage displayName={null} title="Trip not found" copy="This trip doesn't exist, was deleted, or you're not on it." />;
  if (data === "failed") return <WebsiteTripMessage displayName={null} title="We couldn't load this trip" copy="Something went wrong on our side. Refresh the page to try again." />;
  return <WebsiteTripDashboard data={data} sampleQuery={sample ? "?sample=1" : ""} />;
}
