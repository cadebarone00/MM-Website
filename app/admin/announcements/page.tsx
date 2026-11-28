import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AnnouncementsAdmin } from "@/components/admin/AnnouncementsAdmin";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Announcements | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Announcements: scheduled full-screen messages in the app (project_specs.md "Feature: Announcements"). Platform admins
 * only; everyone else gets a plain 404. Desktop admin tool (website).
 */
export default async function AnnouncementsAdminPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <main className="mx-auto max-w-[1200px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Announcements</h1>
    <p className="text-sm text-ink-600">Full-screen messages in the app: a holiday, a sale, a new feature. Each person sees it once when they open the app during its window (or again after the days you set). Tick the box to also send a lock-screen push when it starts.</p>
    <AnnouncementsAdmin />
  </main>;
}
