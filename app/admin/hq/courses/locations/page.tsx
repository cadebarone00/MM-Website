import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LocationsBoard } from "@/components/admin/hq/locations/LocationsBoard";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Locations | Balata HQ", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** HQ → Courses → Locations (spec "Balata Locations library", Phase 1). */
export default async function HqLocationsPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <LocationsBoard />;
}
