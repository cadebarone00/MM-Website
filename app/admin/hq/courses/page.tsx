import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CoursesBoard } from "@/components/admin/hq/courses/CoursesBoard";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

export const metadata: Metadata = { title: "Courses | Balata HQ", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** HQ → Courses: the Balata Course Library's coverage board (spec: docs/superpowers/specs/2026-12-17-golf-gps-design.md). */
export default async function HqCoursesPage() {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <CoursesBoard />;
}
