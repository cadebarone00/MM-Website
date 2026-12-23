import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { tripEditionName, tripFolderGet, tripFolderMove } from "@/lib/platform/tripFoldersServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * Trip History (supabase/trip_folders.sql): GET this trip's folder and my editions in it; POST { tripId } adds an Archive
 * trip; DELETE { tripId } takes one out; PATCH { editionName } names this year.
 */
type Ctx = { params: Promise<{ tripId: string }> };
const notFound = () => Response.json({ ok: false, error: "Trip not found." }, { status: 404 });

export async function GET(request: Request, { params }: Ctx) {
  const { tripId } = await params;
  return isGolfTripId(tripId) ? tripFolderGet(request, tripId) : notFound();
}

async function savePOST(request: Request, { params }: Ctx) {
  const { tripId } = await params;
  return isGolfTripId(tripId) ? tripFolderMove(request, tripId, "in") : notFound();
}
async function saveDELETE(request: Request, { params }: Ctx) {
  const { tripId } = await params;
  return isGolfTripId(tripId) ? tripFolderMove(request, tripId, "out") : notFound();
}
async function savePATCH(request: Request, { params }: Ctx) {
  const { tripId } = await params;
  return isGolfTripId(tripId) ? tripEditionName(request, tripId) : notFound();
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
export const DELETE = signalsTrip("trip", saveDELETE);
export const PATCH = signalsTrip("trip", savePATCH);
