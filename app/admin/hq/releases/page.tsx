import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ReleasesBoard } from "@/components/admin/hq/releases/ReleasesBoard";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Releases | Balata HQ", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** HQ → Releases: every app build, saved automatically with its changes (owner 2026-12-21; supabase/app_releases.sql). */
export default async function HqReleasesPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <ReleasesBoard />;
}
