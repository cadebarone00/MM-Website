import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { SponsorshipStudio } from "./studio";

export const metadata: Metadata = { title: "Sponsorships & UI | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SponsorshipsPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <SponsorshipStudio />;
}
