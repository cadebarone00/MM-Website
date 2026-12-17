import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CourseWorkspace } from "@/components/admin/hq/courses/CourseWorkspace";
import { HqLoading } from "@/components/admin/hq/HqUi";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Course | Balata HQ", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** HQ → Courses → one course: hole picker, the layer tabs (Scorecard, Map, GPS preview, Wrapped, …) and the checklist. */
export default async function HqCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  const { id } = await params;
  return <Suspense fallback={<HqLoading />}><CourseWorkspace courseId={id} /></Suspense>;
}
