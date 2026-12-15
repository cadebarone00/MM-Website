import { redirect } from "next/navigation";

/**
 * "Open Balata" link (owner 2026-12-15, used by the testimonial ask email). On a phone with the app installed, iOS and
 * Android open the app instead of this page (the iOS association file and the Android intent filter list /website/open).
 * Anywhere else (no app, a computer) this page just sends people to the Balata website, which has the download links.
 */
export const metadata = { title: "Open Balata", robots: { index: false, follow: false } };

export default function OpenBalata() {
  redirect("/website");
}
