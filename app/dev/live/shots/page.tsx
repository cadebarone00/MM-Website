import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevLiveShots, type DevStage } from "@/components/dev/DevLiveShots";

export const metadata: Metadata = { title: "Balata Live, 3D shots | Balata", robots: { index: false, follow: false } };

/** DEV ONLY: Balata Live playing made-up 3D shots on Pete Dye over a real past trip's board. ?hole=8 plays just that hole; ?stage=before / live / after picks the time of day; ?stat=2 starts with the third stat. Nothing is loaded or saved. */
export default async function Page({ searchParams }: { searchParams: Promise<{ hole?: string; stage?: string; stat?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { hole, stage, stat } = await searchParams;
  return <DevLiveShots only={Number(hole) || null} stat={stat === undefined ? undefined : Number(stat) || 0} stage={(["before", "live", "after"] as const).find((s) => s === stage) as DevStage | undefined} />;
}
