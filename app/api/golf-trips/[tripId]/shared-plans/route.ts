import { sharePlan } from "@/lib/platform/sharedTripPlansRoutes";

/** Save & Send / Save & Assign (project_specs.md "Itinerary: real Invite + organizer Save & Assign"). */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  return sharePlan(request, (await params).tripId);
}
