import type { Metadata, Viewport } from "next";
import { PublicPage } from "@/components/balata-press/PublicPage";
import { balataPressRule } from "@/lib/website/balataPressRule";

// The permanent Balata Press address (owner E4, 2026-12-15): https://www.balatagolfapp.com/balata-press. This URL never changes, and it
// is where all search credit collects (the home page is the same page and points here).
const rule = balataPressRule();

export const metadata: Metadata = {
  title: { absolute: rule.seoTitle },
  description: rule.seoDescription,
  alternates: { canonical: "/balata-press" },
  openGraph: { title: rule.seoTitle, description: rule.seoDescription, url: "/balata-press", siteName: "Balata", type: "article", images: [{ url: "/og-balata.png", width: 1200, height: 630, alt: "Balata Press" }] },
  twitter: { card: "summary_large_image", title: rule.seoTitle, description: rule.seoDescription, images: ["/og-balata.png"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

export default function BalataPressGuide() {
  return <PublicPage />;
}
