import { answerPlan } from "@/lib/platform/sharedTripPlansRoutes";

/** Accept / Decline an invite to a shared plan. */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string; planId: string }> }) {
  const { tripId, planId } = await params;
  return answerPlan(request, tripId, planId);
}
