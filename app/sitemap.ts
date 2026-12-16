import type { MetadataRoute } from "next";

const SITE = "https://www.balatagolfapp.com";

/** The public marketing pages only. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE}/balata-press`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE}/about`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
