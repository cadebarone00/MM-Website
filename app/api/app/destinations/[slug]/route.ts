import { destinationPage } from "@/lib/platform/destinationsServer";
import { json, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** GET: one golf destination's page (photo + credit + Top 10; spec "Destination snapshots", owner 2026-12-17). Unknown = null. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!await signedInProfile(request)) return signedOut();
  const { slug } = await params;
  const destination = /^[a-z0-9-]{1,60}$/.test(slug) ? await destinationPage(slug) : null;
  return json({ ok: true, destination });
}
