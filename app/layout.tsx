import { ModalScrollLock } from "@/components/ModalScrollLock";
import { getSeasonCatalog } from "@/lib/data/seasonCatalog";
import type { Metadata, Viewport } from "next";
import { spectral, barlow, barlowCondensed } from "@/lib/fonts/brand";
import "@/lib/fonts/fallbacks.css";
import "./globals.css";
import "./color-schemes.css";
import { SiteChrome } from "@/components/nav/SiteChrome";
import { cookies } from "next/headers";
import { appMode, MODE_COOKIE } from "@/lib/theme/appMode";
import { colorScheme, schemeAttribute, SCHEME_COOKIE } from "@/lib/theme/colorSchemes";
import { ColorSchemeSync } from "@/components/ColorSchemeSync";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Balata",
  description: "Golf trips, friendly competition, live scoring, and your golf community.",
  // Link previews (iMessage, texts, socials): our domain + one Balata card, so a shared link never shows a random page photo.
  metadataBase: new URL("https://www.balatagolfapp.com"),
  openGraph: {
    siteName: "Balata",
    type: "website",
    images: [{ url: "/og-balata.png", width: 1200, height: 630, alt: "Balata" }],
  },
  twitter: { card: "summary_large_image", images: ["/og-balata.png"] },
};

// Lock the page to the device's own width and disable pinch-zoom — without
// this, a user zooming out shrinks the layout viewport itself, which throws
// off the scorecard's fixed-to-screen-width swipe pages.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  maximumScale: 1,
  userScalable: false,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [catalog, cookieStore] = await Promise.all([getSeasonCatalog(), cookies()]);
  // Settings → Appearance: Light on this device (dark = none); colour scheme (The Maroon = none), the account's copy is checked by ColorSchemeSync.
  return (
    <html
      lang="en"
      className={`${spectral.variable} ${barlow.variable} ${barlowCondensed.variable}`}
      data-mode={appMode(cookieStore.get(MODE_COOKIE)?.value) === "light" ? "light" : undefined}
      data-scheme={schemeAttribute(colorScheme(cookieStore.get(SCHEME_COOKIE)?.value))}
    >
      <body className="min-h-screen bg-cream-50 font-sans text-ink-900 antialiased">
        <ModalScrollLock />
        <ColorSchemeSync />
        <SiteChrome catalog={catalog}>{children}</SiteChrome>
      </body>
    </html>
  );
}
