import { MarketingWebsite } from "@/components/marketing/MarketingWebsite";
import { WebsiteAccountActions } from "@/components/website/WebsiteAccountActions";
import { enoughToShow } from "@/lib/testimonials/testimonials";
import { approvedForWebsite } from "@/lib/testimonials/testimonialsServer";
import { loadWebsitePlayer } from "@/lib/website/playerSession";

export const metadata = { title: "Balata | Golf is better together" };
export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

export default async function Home() {
  const [player, approved] = await Promise.all([loadWebsitePlayer(), approvedForWebsite()]);
  // Owner 2026-12-14: no testimonials section until at least 3 real, approved ones exist.
  return <MarketingWebsite accountActions={<WebsiteAccountActions signedIn={player !== null} />} testimonials={enoughToShow(approved) ? approved : []} />;
}
