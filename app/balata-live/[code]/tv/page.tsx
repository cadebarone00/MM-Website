import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveTvPage } from "@/components/tap-in/LiveTvPage";
import { isTvShow } from "@/lib/platform/liveTv";
import { tapInPath } from "@/lib/platform/tapIn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "TV mode | Balata Live", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Balata Live TV mode (/balata-live/<code>/tv, ?show=individual|match|both). Old /tap-in/<code>/tv links redirect here. */
export default async function BalataLiveTvPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ show?: string }> }) {
  const path = tapInPath((await params).code);
  if (!path) notFound();
  const { show } = await searchParams;
  return <LiveTvPage code={path.slice(path.lastIndexOf("/") + 1)} show={isTvShow(show) ? show : "both"} withStats />;
}
