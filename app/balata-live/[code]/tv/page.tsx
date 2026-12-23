import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveTvPage } from "@/components/tap-in/LiveTvPage";
import { isTvShow } from "@/lib/platform/liveTv";
import { tapInPath } from "@/lib/platform/tapIn";
import { liveThemeFor, watchViewName } from "@/lib/platform/liveTheme";
import { loadWatch } from "@/lib/platform/watchServer";
import { KeepMaroon } from "@/components/KeepMaroon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "TV mode | Balata Live", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Balata Live TV mode (/balata-live/<code>/tv, ?show=individual|match|both). Old /tap-in/<code>/tv links redirect here.
 *  ?embed=1: the Balata app's 16:9 TV player (always the big-screen board, no stats slide-out). */
export default async function BalataLiveTvPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ show?: string; embed?: string }> }) {
  const path = tapInPath((await params).code);
  if (!path) notFound();
  const { show, embed } = await searchParams;
  const embedded = embed === "1";
  const code = path.slice(path.lastIndexOf("/") + 1);
  const tv = <LiveTvPage code={code} show={isTvShow(show) ? show : "both"} withStats={!embedded} embed={embedded} />;
  // The Maroon's own events stay maroon (owner 2026-12-12); every other event is Balata green, the site default.
  const load = await loadWatch(code);
  return liveThemeFor(load.status === "ok" ? watchViewName(load.view) : null) === "maroon" ? <KeepMaroon>{tv}</KeepMaroon> : tv;
}
