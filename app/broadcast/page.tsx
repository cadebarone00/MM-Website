import { redirect } from "next/navigation";
import { loadWebsitePlayer } from "@/lib/website/playerSession";
import { loadTapInDisplay } from "@/lib/tap-in/display";
import { TapInDisplay } from "@/components/tap-in/TapInDisplay";
import { KeepMaroon } from "@/components/KeepMaroon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Watch Live | The Maroon Live", robots: { index: false, follow: false } };
export default async function BroadcastPage() {
  const player = await loadWebsitePlayer();
  if (!player) redirect("/login/email?next=%2Fbalata-live");
  if (!player.complete) redirect("/profile");
  // The founding Maroon tournament's live display: stays maroon now that Balata green is the default (owner 2026-12-22).
  return <KeepMaroon><TapInDisplay initial={await loadTapInDisplay()} /></KeepMaroon>;
}
