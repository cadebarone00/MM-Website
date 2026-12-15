import type { MetadataRoute } from "next";

/** robots.txt (owner 2026-12-13): search engines may read the public site; private areas stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dev", "/dashboard", "/login", "/auth", "/website"] },
    sitemap: "https://www.balatagolfapp.com/sitemap.xml",
  };
}
