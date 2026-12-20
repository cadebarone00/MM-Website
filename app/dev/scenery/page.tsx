import type { Metadata } from "next";
import { Scenery } from "@/components/dev/scenery/Scenery";

export const metadata: Metadata = { title: "Scenery demo", robots: { index: false, follow: false } };

export default function Page() {
  return <Scenery />;
}
