import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { DashboardShell } from "@/components/website/DashboardShell";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { HoleReplay } from "@/components/website/replay/HoleReplay";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Replay | Balata", robots: { index: false, follow: false } };

/** Dashboard → Replay (design .superpowers/sdd/gps-replay/design.md): watch my latest GPS-scored hole fly on the 3D hole. */
export default async function Page() {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") redirect("/login/email?next=%2Fdashboard%2Freplay");
  if (current.status !== "ok") return <WebsiteUnfinished active="overview" />;
  return <DashboardShell active={null} displayName={current.profile.displayName}>
    <HoleReplay />
  </DashboardShell>;
}
