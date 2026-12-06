import { cancelPlan, editPlan } from "@/lib/platform/sharedTripPlansRoutes";

/** PATCH: the owner edits a shared plan. DELETE: the owner cancels it. */
export async function PATCH(request: Request, { params }: { params: Promise<{ tripId: string; planId: string }> }) {
  const { tripId, planId } = await params;
  return editPlan(request, tripId, planId);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ tripId: string; planId: string }> }) {
  const { tripId, planId } = await params;
  return cancelPlan(tripId, planId);
}
