import { ModalScrollLock } from "@/components/ModalScrollLock";
import { isPastLeaderboardSwitchover, latestCompleted, nextTournament, pastTournaments } from "@/lib/data";
import type { Metadata, Viewport } from "next";
import { spectral } from "@/lib/fonts/brand";
import "@/lib/fonts/fallbacks.css";
import "@/app/globals.css";
import "@/app/color-schemes.css";
import { SiteChrome } from "@/components/nav/SiteChrome";
import { cookies, headers } from "next/headers";
import { appMode, MODE_COOKIE } from "@/lib/theme/appMode";
import { colorScheme, schemeAttribute, SCHEME_COOKIE } from "@/lib/theme/colorSchemes";
import { ColorSchemeSync } from "@/components/ColorSchemeSync";
import { Analytics } from "@vercel/analytics/next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Balata",
  description: "Golf trips, friendly competition, live scoring, and your golf community.",
  metadataBase: new URL("https://www.balatagolfapp.com"),
  openGraph: { siteName: "Balata", type: "website", images: [{ url: "/og-balata.png", width: 1200, height: 630, alt: "Balata" }] },
  twitter: { card: "summary_large_image", images: ["/og-balata.png"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", maximumScale: 1, userScalable: false };

export default async function PrivateRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const publicEditorial = requestHeaders.get("x-balata-public-editorial") === "1";
  // The old Maroon season site is retired (owner 2026-12-24, docs/supabase-cleanup-plan-2026-12-24.md): the menu gets the
  // built-in season, with no season-table reads or sync_season_calendar on every page view.
  const catalog = { nextTournament, pastTournaments, latestCompleted, scheduled: false, leaderboardOpen: isPastLeaderboardSwitchover() };
  return <html lang="en" className={spectral.variable} data-mode={appMode(cookieStore.get(MODE_COOKIE)?.value) === "light" ? "light" : undefined} data-scheme={schemeAttribute(colorScheme(cookieStore.get(SCHEME_COOKIE)?.value))}>
    <body className="min-h-screen bg-cream-50 font-sans text-ink-900 antialiased">
      <ModalScrollLock />
      <ColorSchemeSync />
        {publicEditorial ? children : <SiteChrome catalog={catalog}>{children}</SiteChrome>}
      <Analytics />
    </body>
  </html>;
}
