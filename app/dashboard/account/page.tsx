import { redirect } from "next/navigation";
import { loadWebsiteAccount } from "@/lib/website/dashboardAccount";
import { WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";
import { WebsiteAccountPage } from "@/components/website/WebsiteAccountPages";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Account settings | Balata", robots: { index: false, follow: false } };

/** Profile drop-down → Account settings: your name, username and email (changes happen in the app). */
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const sample = (await searchParams).sample === "1";
  const data = await loadWebsiteAccount(sample);
  if (data === "signed-out") redirect("/login/email?next=%2Fdashboard%2Faccount");
  if (data === "unfinished") return <WebsiteUnfinished active="account" />;
  return <WebsiteAccountPage data={data} sampleQuery={sample ? "?sample=1" : ""} />;
}
