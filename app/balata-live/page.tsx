import type { Viewport } from "next";
import { WebsiteShell } from "@/components/marketing/WebsiteShell";
import { MaroonLiveDirectory } from "@/components/tap-in/MaroonLiveDirectory";
import { WebsiteAccountActions } from "@/components/website/WebsiteAccountActions";
import { loadWebsitePlayer } from "@/lib/website/playerSession";

export const metadata = { title: "Balata Live", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

/** Balata Live directory (owner 2026-12-06: links say balata-live, not tap-in; old /tap-in links redirect here).
 *  2026-12-12: inside the website's top bar (the "Live" tab), in Balata green. */
export default async function BalataLivePage() {
  const player = await loadWebsitePlayer();
  return <WebsiteShell active="Live" accountActions={<WebsiteAccountActions signedIn={player !== null} />}>
    <MaroonLiveDirectory surface="site" />
  </WebsiteShell>;
}
