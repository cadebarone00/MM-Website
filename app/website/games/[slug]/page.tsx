import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameRulePage } from "@/components/marketing/GameRules";
import { WebsiteAccountActions } from "@/components/website/WebsiteAccountActions";
import { GAME_RULES, getGameRule } from "@/lib/website/gameRules";
import { loadWebsitePlayer } from "@/lib/website/playerSession";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return GAME_RULES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = getGameRule((await params).slug);
  if (!game) return { title: "Golf games | Balata" };
  const path = `/website/games/${game.slug}`;
  return {
    title: game.seoTitle,
    description: game.seoDescription,
    alternates: { canonical: path },
    openGraph: { title: game.seoTitle, description: game.seoDescription, url: path, type: "article" },
  };
}

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

export default async function Page({ params }: Props) {
  const game = getGameRule((await params).slug);
  if (!game) notFound();
  const player = await loadWebsitePlayer();
  return <GameRulePage game={game} accountActions={<WebsiteAccountActions signedIn={player !== null} />} />;
}
