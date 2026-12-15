import type { MetadataRoute } from "next";

const SITE = "https://www.balatagolfapp.com";

/** sitemap.xml: ONLY the one public page, at its permanent address (owner 2026-12-15). Everything else is behind the sign-in wall and must not be listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE}/balata-press`, changeFrequency: "monthly", priority: 1 }];
}
