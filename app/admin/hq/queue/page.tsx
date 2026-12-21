import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { QueueBoard } from "@/components/admin/hq/csuite/QueueBoard";
import { requireCsuiteOwner } from "@/lib/csuite/requireCsuiteOwner";

export const metadata: Metadata = { title: "Approvals | Balata HQ", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** HQ → Approvals: the AI C-suite queue (docs/superpowers/specs/2026-12-21-ai-csuite-design.md). Cade and Cam only. */
export default async function HqQueuePage() {
  const check = await requireCsuiteOwner();
  if (check.status === "signed-out") redirect("/login");
  if (check.status === "forbidden") notFound();
  return <QueueBoard />;
}
