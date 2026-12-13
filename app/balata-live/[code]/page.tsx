import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveEventPage } from "@/components/tap-in/LiveEventPage";
import { tapInPath } from "@/lib/platform/tapIn";
import { liveThemeFor, watchViewName } from "@/lib/platform/liveTheme";
import { loadWatch } from "@/lib/platform/watchServer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Balata Live", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** An event's Balata Live page (/balata-live/<code>): public, read only, through the watch code. Old /tap-in/<code> links redirect here.
 *  Balata green, except The Maroon's own events, which stay maroon (owner 2026-12-12). */
export default async function BalataLiveEventPage({ params }: { params: Promise<{ code: string }> }) {
  const path = tapInPath((await params).code);
  if (!path) notFound();
  const code = path.slice(path.lastIndexOf("/") + 1);
  const load = await loadWatch(code);
  return <LiveEventPage code={code} theme={liveThemeFor(load.status === "ok" ? watchViewName(load.view) : null)} />;
}
