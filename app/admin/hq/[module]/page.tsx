import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { HQ_MODULES } from "@/lib/hq/navigation";
import type { ModuleSlug } from "@/lib/hq/demo";
import { HqModulePreview } from "@/components/admin/hq/HqModulePreview";
import { HqObjectives } from "@/components/admin/hq/HqObjectives";

export const metadata: Metadata = { title: "Balata HQ | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function HqModulePage({ params }: { params: Promise<{ module: string }> }) {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  const { module } = await params;
  const item = HQ_MODULES.find(entry => entry.slug === module);
  if (!item || item.slug === "overview") notFound();
  return module === "objectives" ? <HqObjectives /> : <HqModulePreview key={module} module={module as ModuleSlug} />;
}
