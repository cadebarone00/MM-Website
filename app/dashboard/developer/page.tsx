import { notFound } from "next/navigation";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { isWebsiteDeveloper } from "@/lib/website/websiteDeveloper";
import { WebsiteDeveloperPage } from "@/components/website/WebsiteAccountPages";

export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
export const dynamic = "force-dynamic";
export const metadata = { title: "Developer | Balata", robots: { index: false, follow: false } };

/** Dashboard → Developer: dev tools, for developer logins only (everyone else gets a plain 404). `?sample=1` previews it locally. */
export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const sample = (await searchParams).sample === "1" && process.env.NODE_ENV === "development";
  if (!sample && !(await isWebsiteDeveloper())) notFound();
  const current = sample ? null : await getCurrentProfile();
  const displayName = current?.status === "ok" ? current.profile.displayName : "Sample Golfer";
  return <WebsiteDeveloperPage displayName={displayName} sampleQuery={sample ? "?sample=1" : ""} />;
}
