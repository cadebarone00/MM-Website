import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SponsorsBoard } from "@/components/admin/hq/sponsors/SponsorsBoard";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Sponsors | Balata HQ", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** HQ → Sponsors: the sponsor list for the 3D course kit's sponsor spots (spec: docs/superpowers/specs/2026-12-20-kit-sponsor-spots-design.md). */
export default async function HqSponsorsPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <SponsorsBoard />;
}
