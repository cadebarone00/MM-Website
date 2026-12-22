import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MessageReportsAdmin } from "@/components/admin/MessageReportsAdmin";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Message reports | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Message reports: messages people reported in the app's Messages (supabase/direct_messages.sql). Platform admins only; everyone else gets a 404. */
export default async function MessageReportsAdminPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <main className="mx-auto max-w-[900px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Reports</h1>
    <p className="text-sm text-ink-600">Messages and round comments people reported in the app. Remove it, resolve it, or ban the person.</p>
    <MessageReportsAdmin />
  </main>;
}
