import type { MetadataRoute } from "next";
import { GAME_RULES } from "@/lib/website/gameRules";

const SITE = "https://www.balatagolfapp.com";

/** sitemap.xml (owner 2026-12-13): the public pages only, so Google finds the golf games library fast. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/website`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/website/help`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/website/games`, changeFrequency: "weekly", priority: 0.8 },
    ...GAME_RULES.map((g) => ({ url: `${SITE}/website/games/${g.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
