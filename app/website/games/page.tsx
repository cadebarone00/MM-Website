import type { Metadata } from "next";
import { GameRulesLibrary } from "@/components/marketing/GameRules";
import { WebsiteAccountActions } from "@/components/website/WebsiteAccountActions";
import { GAMES_LIBRARY } from "@/lib/website/gameRules";
import { loadWebsitePlayer } from "@/lib/website/playerSession";

/** Golf rules library (owner 2026-12-13; this address used to redirect to the home page's Compete list). */
export const metadata: Metadata = {
  title: GAMES_LIBRARY.seoTitle,
  description: GAMES_LIBRARY.seoDescription,
  alternates: { canonical: "/website/games" },
};
export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

export default async function Page() {
  const player = await loadWebsitePlayer();
  return <GameRulesLibrary accountActions={<WebsiteAccountActions signedIn={player !== null} />} />;
}
