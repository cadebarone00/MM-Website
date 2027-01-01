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
 *  ?embed=1: the Balata app's 16:9 TV player (always the big-screen board, no stats slide-out).
 *  ?turn=1 (with embed): the app's full screen. The app stays upright, so the page turns its own board a quarter turn
 *  clockwise and fills the upright screen with it; it reads with the phone turned to the left. */
export default async function BalataLiveTvPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ show?: string; embed?: string; turn?: string }> }) {
  const path = tapInPath((await params).code);
  if (!path) notFound();
  const { show, embed, turn } = await searchParams;
  const embedded = embed === "1";
  const code = path.slice(path.lastIndexOf("/") + 1);
  const board = <LiveTvPage code={code} show={isTvShow(show) ? show : "both"} withStats={!embedded} embed={embedded} />;
  // The turned box is as wide as the screen is tall. It is the board's "screen": the board's fixed layers sit inside it
  // (a turned box holds them) and its sizes (cqw / cqh) are measured from it.
  const tv = embedded && turn === "1"
    ? <div style={{ position: "fixed", top: 0, left: "100vw", width: "100vh", height: "100vw", transformOrigin: "top left", transform: "rotate(90deg)", containerType: "size", overflow: "hidden" }}>{board}</div>
    : board;
  // The Maroon's own events stay maroon (owner 2026-12-12); every other event is Balata green, the site default.
  const load = await loadWatch(code);
  return liveThemeFor(load.status === "ok" ? watchViewName(load.view) : null) === "maroon" ? <KeepMaroon>{tv}</KeepMaroon> : tv;
}
