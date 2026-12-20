import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { EmailListSyncButton } from "@/components/admin/EmailListSyncButton";

export const metadata: Metadata = { title: "Launch emails | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Row = { email: string; created_at: string; email_list_opt_in?: boolean; email_list_synced_at?: string | null; unsubscribed_at?: string | null };

/**
 * Emails left in the website's "Notify me" box (supabase/launch_interest.sql), and who said yes to the email list
 * (supabase/launch_interest_marketing.sql, owner 2026-12-17). Platform admins only; everyone else gets a 404.
 */
export default async function LaunchInterestPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  const db = createSupabaseServiceRoleClient();
  let listReady = true;
  let result = await db.from("launch_interest").select("email, created_at, email_list_opt_in, email_list_synced_at, unsubscribed_at").order("created_at", { ascending: false }).limit(5000);
  if (result.error?.code === "42703") // welcome series SQL not run yet: no unsubscribed column
    result = await db.from("launch_interest").select("email, created_at, email_list_opt_in, email_list_synced_at").order("created_at", { ascending: false }).limit(5000) as typeof result;
  if (result.error?.code === "42703") { // list SQL not run yet: still show the waitlist
    listReady = false;
    result = await db.from("launch_interest").select("email, created_at").order("created_at", { ascending: false }).limit(5000) as typeof result;
  }
  const { data, error } = result;
  const rows = (data ?? []) as Row[];
  const yes = rows.filter(row => row.email_list_opt_in);
  const pending = yes.filter(row => !row.email_list_synced_at).length;
  return <main className="mx-auto max-w-[1000px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Launch emails</h1>
    <p className="text-sm text-ink-600">People who asked to hear when Balata is out, newest first.</p>
    {!error && <section className="space-y-3 rounded-2xl border border-ink-200 bg-white p-5">
      <h2 className="font-serif text-xl font-bold text-maroon-900">Email list</h2>
      {listReady ? <>
        <p className="text-sm text-ink-600">{yes.length} said yes to list emails. {yes.length - pending} are in Resend, {pending} waiting to be added. Write and send list emails from Resend → Broadcasts.</p>
        <EmailListSyncButton pending={pending} />
      </> : <p className="text-sm text-maroon-900">Run supabase/launch_interest_marketing.sql in Supabase to turn on the email list.</p>}
    </section>}
    {error ? <p className="text-sm text-maroon-900">Could not load the list. Has supabase/launch_interest.sql been run?</p>
      : rows.length === 0 ? <p className="text-sm text-ink-600">No emails yet.</p>
      : <>
        <p className="text-sm font-semibold text-ink-900">{rows.length} {rows.length === 1 ? "email" : "emails"}</p>
        <ul className="divide-y divide-ink-200 rounded-2xl border border-ink-200 bg-white">
          {rows.map((row) => <li key={row.email} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
            <span className="text-ink-900">{row.email}</span>
            <span className="flex gap-3 text-ink-600">
              {listReady && <span>{row.unsubscribed_at ? "Unsubscribed" : !row.email_list_opt_in ? "Waitlist only" : row.email_list_synced_at ? "On email list" : "Yes, not added yet"}</span>}
              <span>{new Date(row.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Chicago" })}</span>
            </span>
          </li>)}
        </ul>
      </>}
  </main>;
}
