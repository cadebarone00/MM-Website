import type { ReactNode } from "react";
import { spectral, barlow, barlowCondensed } from "@/lib/fonts/brand";
import "@/lib/fonts/fallbacks.css";
import "@/app/globals.css";
import "@/app/color-schemes.css";
import { ModalScrollLock } from "@/components/ModalScrollLock";

/** Small root for public marketing pages; no app chrome or Supabase-backed season catalog. */
export function PublicRootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${spectral.variable} ${barlow.variable} ${barlowCondensed.variable}`}>
    <body className="min-h-screen bg-cream-50 font-sans text-ink-900 antialiased">
      <ModalScrollLock />
      {children}
    </body>
  </html>;
}
