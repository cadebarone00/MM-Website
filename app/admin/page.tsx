import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Admin | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * The admin dashboard home (owner 2026-11-28; docs/architecture/app-first.md "The website's three jobs"): one card per
 * behind-the-scenes tool. Signed-in accounts with platform_role = 'admin' only; everyone else gets a plain 404.
 */
const TOOLS = [
  { href: "/admin/hq", title: "Balata HQ", text: "Executive overview and internal business operations." },
  { href: "/admin/sponsorships", title: "Sponsorships & UI", text: "Design scoreboard side panels and plan daily rotations." },
  { href: "/admin/announcements", title: "Announcements", text: "Full-screen messages in the app: holidays, sales, new features. Schedule them, with an optional lock-screen push." },
  { href: "/admin/message-reports", title: "Message reports", text: "Messages people reported: read them and mark them resolved." },
  { href: "/admin/feed", title: "Feed posts", text: "Build, preview, draft and schedule posts for the app's Play feed." },
  { href: "/admin/testimonials", title: "Testimonials", text: "Reviews golfers wrote: approve the good ones for the website, fix typos, or add one you collected by text." },
  { href: "/admin/highlights", title: "Highlights", text: "The highlight wording from the Google Sheet. Upload and publish a change without a code update." },
  { href: "/admin/notifications", title: "Notification tests", text: "Send yourself a test of any notification type, with one of its wordings at random." },
  { href: "/admin/tournament-access", title: "Tournament access", text: "Review requests from people who want to create tournaments." },
  { href: "/admin/launch-interest", title: "Launch emails", text: "Emails people left on the website to hear when the app is out." },
  { href: "/settings/content-team", title: "Content team", text: "Who can publish content on the Play page." },
];

export default async function AdminHome() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <main className="mx-auto max-w-[1000px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Admin</h1>
    <p className="text-sm text-ink-600">Behind-the-scenes tools for Balata. Only admin accounts can see this page.</p>
    <ul className="grid gap-4 sm:grid-cols-2">
      {TOOLS.map((tool) => <li key={tool.href}>
        <Link href={tool.href} className="block h-full rounded-2xl border border-ink-200 bg-white p-5 transition hover:border-maroon-700 hover:shadow">
          <p className="font-serif text-xl font-bold text-maroon-900">{tool.title} →</p>
          <p className="mt-2 text-sm text-ink-600">{tool.text}</p>
        </Link>
      </li>)}
    </ul>
  </main>;
}
