import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevPastLive } from "@/components/dev/DevPastLive";

export const metadata: Metadata = { title: "Balata Live, past trips | Balata", robots: { index: false, follow: false } };

/** DEV ONLY: Balata Live's TV board playing back a real past trip (?year=2026&day=1&minute=610). Nothing is loaded or saved. */
export default async function Page({ searchParams }: { searchParams: Promise<{ year?: string; day?: string; minute?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { year, day, minute } = await searchParams;
  return <DevPastLive year={Number(year) || 2026} day={day === undefined ? 1 : Number(day) || 0} minute={Number(minute) || 610} />;
}
