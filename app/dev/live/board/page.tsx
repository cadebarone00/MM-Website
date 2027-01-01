import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevLiveBoard } from "@/components/dev/DevLiveBoard";
import { BOARD_KINDS, BOARD_STAGES, type BoardKind, type BoardStage } from "@/lib/dev/sampleLiveBoard";

export const metadata: Metadata = { title: "Balata Live, Board samples | Balata", robots: { index: false, follow: false } };

/** DEV ONLY: ?kind=both|indi|team|pairs|pairs-score|counting|strokes &stage=before|live|later|done &maroon=0 (Balata green) &year=2025. */
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string; stage?: string; maroon?: string; year?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { kind, stage, maroon, year } = await searchParams;
  return <DevLiveBoard kind={BOARD_KINDS.includes(kind as BoardKind) ? kind as BoardKind : "both"} stage={stage && stage in BOARD_STAGES ? stage as BoardStage : "live"} maroon={maroon !== "0"} year={Number(year) || undefined} />;
}
