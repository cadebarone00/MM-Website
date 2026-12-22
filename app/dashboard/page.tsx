import { redirect } from "next/navigation";
import { loadWebsiteGolf } from "@/lib/website/playerGolf";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { Clubhouse } from "@/components/website/Clubhouse";
import { clubhouseEvents } from "@/lib/website/clubhouse";
import { loadClubhouseExtras, loadClubhouseBoard } from "@/lib/website/clubhouseServer";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "My Clubhouse | Balata", robots: { index: false, follow: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const sample = (await searchParams).sample === "1" && process.env.NODE_ENV === "development";
  const golf = await loadWebsiteGolf(sample);
  if (golf === "signed-out") redirect("/login/email?next=%2Fdashboard");
  if (golf === "unfinished") return <WebsiteUnfinished active="overview" />;
  const extras = await loadClubhouseExtras(sample);
  const query = sample ? "?sample=1" : "";
  const today = new Date().toISOString().slice(0, 10);
  const events = clubhouseEvents(golf, extras.leagues, today, query);
  const board = await loadClubhouseBoard(events[0], sample, today);
  return <Clubhouse golf={golf} extras={extras} events={events} board={board} query={query} today={today} />;
}
