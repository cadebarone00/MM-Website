import type { MetadataRoute } from "next";

/** robots.txt (owner 2026-12-13): search engines may read the public site; private areas stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/balata-press", "/about"], disallow: ["/api/", "/admin", "/dev", "/dashboard", "/login", "/auth", "/website", "/profile", "/golf-trips", "/tournaments", "/portal", "/play", "/settings", "/contact", "/privacy", "/balata-live", "/tap-in", "/watch"] },
    sitemap: "https://www.balatagolfapp.com/sitemap.xml",
  };
}
