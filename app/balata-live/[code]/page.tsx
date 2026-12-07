import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveEventPage } from "@/components/tap-in/LiveEventPage";
import { tapInPath } from "@/lib/platform/tapIn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Balata Live", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** An event's Balata Live page (/balata-live/<code>): public, read only, through the watch code. Old /tap-in/<code> links redirect here. */
export default async function BalataLiveEventPage({ params }: { params: Promise<{ code: string }> }) {
  const path = tapInPath((await params).code);
  if (!path) notFound();
  return <LiveEventPage code={path.slice(path.lastIndexOf("/") + 1)} />;
}
