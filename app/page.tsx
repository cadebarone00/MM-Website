import type { Metadata, Viewport } from "next";
import { PublicPage } from "@/components/balata-press/PublicPage";
import { BALATA_PRESS } from "@/lib/games/balataPressContent";

// The public home page (owner 2026-12-15): the Balata Press page. It is the same page as /balata-press, so its canonical address
// points there and every bit of search credit collects on that one permanent URL. Everything else on the site (including the old
// marketing home page, still at /website) is behind the sign-in wall (lib/website/siteMode.ts). The Capacitor app build uses page.app.tsx.
export const metadata: Metadata = {
  title: { absolute: BALATA_PRESS.homeTitle },
  description: BALATA_PRESS.homeDescription,
  alternates: { canonical: "/balata-press" },
  openGraph: { title: BALATA_PRESS.homeTitle, description: BALATA_PRESS.homeDescription, url: "/balata-press", siteName: "Balata", type: "website", images: [{ url: "/og-balata.png", width: 1200, height: 630, alt: "Balata Press" }] },
  twitter: { card: "summary_large_image", title: BALATA_PRESS.homeTitle, description: BALATA_PRESS.homeDescription, images: ["/og-balata.png"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

export default function Home() {
  return <PublicPage />;
}
