import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { HqOverviewDashboard } from "@/components/admin/hq/HqOverviewDashboard";
import { AgentStatusBox } from "@/components/admin/hq/csuite/AgentStatusBox";
import { loadHqOverview } from "./data";
import { loadWebsiteVisits } from "@/lib/hq/websiteVisitsServer";

export const metadata: Metadata = { title: "Balata HQ | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function HqOverviewPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  const [overview, visits] = await Promise.all([loadHqOverview(), loadWebsiteVisits()]);
  return <><AgentStatusBox /><HqOverviewDashboard overview={overview} visits={visits} /></>;
}
