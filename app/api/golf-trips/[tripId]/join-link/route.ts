import { privateJson } from "@/lib/account/selfServiceRequest";
import { getGolfTripJoinLink, resetGolfTripJoinLink } from "@/lib/platform/golfTripsServer";

/**
 * The Trip link (spec "Invites cleanup" 2026-12-06): one link per trip, Trip ID + a hidden key, never expires.
 * GET = the organizer, or an accepted member while player invitations are enabled, reads it (made the first time).
 * POST remains organizer-only and resets the key.
 */
const NOT_ON = "The trip link isn't switched on yet.";

export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  try {
    const result = await getGolfTripJoinLink(tripId, new URL(request.url).origin);
    if (result.status === "ok") return privateJson(result.link);
    if (result.status === "signed-out") return privateJson({ error: "Log in to see the trip link." }, 401);
    if (result.status === "forbidden") return privateJson({ error: "The trip link isn't available for this account." }, 403);
    if (result.status === "unavailable") return privateJson({ error: NOT_ON }, 503);
    return privateJson({ error: "Trip not found." }, 404);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return privateJson({ error: "Couldn't get the trip link. Try again." }, 500);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  try {
    const result = await resetGolfTripJoinLink(tripId, new URL(request.url).origin);
    if (result.status === "ok") return privateJson(result.link);
    if (result.status === "signed-out") return privateJson({ error: "Log in to reset the trip link." }, 401);
    if (result.status === "forbidden") return privateJson({ error: "Only the organizer can reset the trip link." }, 403);
    if (result.status === "unavailable") return privateJson({ error: NOT_ON }, 503);
    return privateJson({ error: "Trip not found." }, 404);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return privateJson({ error: "Couldn't reset the trip link. Try again." }, 500);
  }
}
