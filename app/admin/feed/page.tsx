import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FeedPostsAdmin } from "@/components/admin/FeedPostsAdmin";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Feed posts | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Feed posts: what's new, shown in the app's Play home Feed (supabase/app_feed_posts.sql). Platform admins only; everyone else gets a 404. */
export default async function FeedPostsAdminPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <main className="mx-auto max-w-[1200px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Feed posts</h1>
    <p className="text-sm text-ink-600">Posts in the app&apos;s Feed on Play home: updates, new features, what&apos;s going on. A post shows for everyone as soon as you post it, newest first. Remove takes it out of the app.</p>
    <FeedPostsAdmin />
  </main>;
}
