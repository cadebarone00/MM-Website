import type { Viewport } from "next";
import { MaroonLiveDirectory } from "@/components/tap-in/MaroonLiveDirectory";

export const metadata = { title: "Balata Live", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

/** Balata Live directory (owner 2026-12-06: links say balata-live, not tap-in; old /tap-in links redirect here). */
export default function BalataLivePage() {
  return <MaroonLiveDirectory />;
}
