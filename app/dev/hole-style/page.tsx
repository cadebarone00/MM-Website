import type { Metadata } from "next";
import { PebbleStyle } from "@/components/dev/pebble-style/PebbleStyle";

export const metadata: Metadata = { title: "Pebble 18 · Coastal study", robots: { index: false, follow: false } };

export default function Page() {
  return <PebbleStyle />;
}
