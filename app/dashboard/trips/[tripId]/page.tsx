import { redirect } from "next/navigation";
import { loadWebsiteTrip } from "@/lib/website/tripDashboard";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { WebsiteTripDashboard, WebsiteTripMessage, type TripTab } from "@/components/website/WebsiteTripDashboard";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Golf trip | Balata", robots: { index: false, follow: false } };

// Kept here, not imported: values exported from a "use client" file aren't real values on the server.
const TABS: readonly TripTab[] = ["schedule", "competition", "players", "organizer"];
const isTab = (value: unknown): value is TripTab => TABS.some((t) => t === value);
/** "<day>-<slot>" (a saved round) or "new" (a brand-new round being added). */
const ROUND = /^\d+-\d+$/;

/** Dashboard → Golf trips → one trip: the app's trip as a desktop dashboard (members only). `?tab=` and `?round=` keep the open view. */
export default async function Page({ params, searchParams }: { params: Promise<{ tripId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { tripId } = await params;
  const query = await searchParams;
  const sample = query.sample === "1";
  const data = await loadWebsiteTrip(tripId, sample);
  if (data === "signed-out") redirect(`/login/email?next=${encodeURIComponent(`/dashboard/trips/${tripId}`)}`);
  if (data === "unfinished") return <WebsiteUnfinished active="trips" />;
  if (data === "not-found") return <WebsiteTripMessage displayName={null} title="Trip not found" copy="This trip doesn't exist, was deleted, or you're not on it." />;
  if (data === "failed") return <WebsiteTripMessage displayName={null} title="We couldn't load this trip" copy="Something went wrong on our side. Refresh the page to try again." />;
  const asked = isTab(query.tab) ? query.tab : "schedule";
  const tab: TripTab = asked === "organizer" && !data.isOrganizer ? "schedule" : asked;
  const round = typeof query.round === "string" && (ROUND.test(query.round) || query.round === "new") ? query.round : null;
  // Links keep ?sample=1 only when the loader really gave the dev sample (never in production, where it loads the real trip).
  return <WebsiteTripDashboard data={data} sampleQuery={sample && data.sample ? "?sample=1" : ""} tab={tab} round={round} />;
}
