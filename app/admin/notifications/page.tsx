import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminNotificationTests } from "@/components/admin/AdminNotificationTests";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Notification tests | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Admin → Notification tests: the app's Building blocks → Notifications tester, on the website (admins only). */
export default async function AdminNotificationsPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <main className="mx-auto max-w-[900px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Notification tests</h1>
    <p className="text-sm text-ink-600">Send yourself a test of any notification type. It goes to every phone signed in to your account with notifications on, with one of its wordings at random.</p>
    <AdminNotificationTests />
  </main>;
}
