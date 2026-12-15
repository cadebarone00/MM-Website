import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TestimonialsAdmin } from "@/components/admin/TestimonialsAdmin";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Testimonials | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Testimonials: review what golfers wrote, approve the good ones for the website, and add ones you collected by text
 * (project_specs.md "Feature: Testimonial collector"). Platform admins only; everyone else gets a plain 404.
 */
export default async function TestimonialsAdminPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <main className="mx-auto max-w-[1000px] space-y-6 px-4 py-12 sm:px-7">
    <h1 className="font-serif text-3xl font-bold text-ink-900">Testimonials</h1>
    <p className="text-sm text-ink-600">Nothing shows on the website until you approve it. The website section stays hidden until at least 3 are approved. Reviews written in the app arrive as Pending.</p>
    <TestimonialsAdmin />
  </main>;
}
