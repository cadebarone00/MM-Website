import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Launch emails | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Emails left in the website's "Notify me" box (supabase/launch_interest.sql). Platform admins only; everyone else gets a 404. */
export default async function LaunchInterestPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  const { data, error } = await createSupabaseServiceRoleClient().from("launch_interest").select("email, created_at").order("created_at", { ascending: false }).limit(5000);
  const rows = data ?? [];
  return <main className="mx-auto max-w-[1000px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Launch emails</h1>
    <p className="text-sm text-ink-600">People who asked to hear when Balata is out, newest first.</p>
    {error ? <p className="text-sm text-maroon-900">Could not load the list. Has supabase/launch_interest.sql been run?</p>
      : rows.length === 0 ? <p className="text-sm text-ink-600">No emails yet.</p>
      : <>
        <p className="text-sm font-semibold text-ink-900">{rows.length} {rows.length === 1 ? "email" : "emails"}</p>
        <ul className="divide-y divide-ink-200 rounded-2xl border border-ink-200 bg-white">
          {rows.map((row) => <li key={row.email} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
            <span className="text-ink-900">{row.email}</span>
            <span className="text-ink-600">{new Date(row.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Chicago" })}</span>
          </li>)}
        </ul>
      </>}
  </main>;
}
