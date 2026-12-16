import type { ReactNode } from "react";
import type { Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { HqShell } from "@/components/admin/hq/HqShell";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

export default async function HqLayout({ children }: { children: ReactNode }) {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <HqShell>{children}</HqShell>;
}
