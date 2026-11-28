import { redirect } from "next/navigation";
import { loadWebsiteGolf } from "@/lib/website/playerGolf";
import { WebsiteHistory, WebsiteUnfinished } from "@/components/website/WebsiteGolfPages";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Round history | The Maroon", robots: { index: false, follow: false } };

/** Dashboard → Round history: every saved round with its card, read-only. */
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const sample = (await searchParams).sample === "1";
  const golf = await loadWebsiteGolf(sample);
  if (golf === "signed-out") redirect("/login/email?next=%2Fdashboard%2Fhistory");
  if (golf === "unfinished") return <WebsiteUnfinished active="history" />;
  return <WebsiteHistory golf={golf} sampleQuery={sample ? "?sample=1" : ""} />;
}
