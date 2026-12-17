import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LocationPage } from "@/components/admin/hq/locations/LocationPage";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Location | Balata HQ", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** HQ → Courses → Locations → one place: Overview, Photos, Courses (spec "Balata Locations library", Phase 1). */
export default async function HqLocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) notFound();
  return <LocationPage slug={slug} />;
}
