import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { DashboardShell } from "@/components/website/DashboardShell";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { Discover } from "@/components/website/discover/Discover";

export const dynamic = "force-dynamic";
export const metadata = { title: "Discover | My Clubhouse", robots: { index: false, follow: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const sample = (await searchParams).sample === "1" && process.env.NODE_ENV === "development";
  if (sample) return <DashboardShell active="discover" displayName="Sample Golfer" sampleQuery="?sample=1"><Discover storageKey="sample" /></DashboardShell>;
  const current = await getCurrentProfile();
  if (current.status === "signed-out") redirect("/login/email?next=%2Fdashboard%2Fdiscover");
  if (current.status !== "ok") return <WebsiteUnfinished active="discover" />;
  return <DashboardShell active="discover" displayName={current.profile.displayName}><Discover storageKey={current.profile.profileId} /></DashboardShell>;
}
