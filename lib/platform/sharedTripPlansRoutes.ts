import "server-only";
import { NextResponse } from "next/server";
import { pushPlanCancelled, pushPlanChanged, pushPlanShared } from "@/lib/notifications/planPushes";
import { coOrganizerIds } from "./golfTripCoOrganizersServer";
import { getGolfTrip } from "./golfTripsServer";
import { addPeople, changeSummary, cleanPlanItems, peopleToTell, respondToPlan, samePlanItems, validPlanId, type SharedPlan } from "./sharedTripPlans";
import { deleteSharedPlan, getSharedPlan, saveSharedPlan } from "./sharedTripPlansServer";

/**
 * The shared-plan routes (project_specs.md "Itinerary: real Invite + organizer Save & Assign"), used by the app and the
 * website: POST /api/golf-trips/<trip>/shared-plans (share: invite / assign), PATCH + DELETE …/shared-plans/<plan> (the
 * owner edits / cancels), POST …/shared-plans/<plan>/respond (Accept / Decline). Every reply with a plan sends it back so
 * the screen can show it at once.
 */
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });
const NOT_ON = "Sharing plans isn't switched on yet.";

async function trip(tripId: string) {
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return { refusal: fail(view.status === "signed-out" ? 401 : 404, "Trip not found.") } as const;
  const profileOf = (memberId: string) => view.trip.members.find((m) => m.id === memberId)?.profileId ?? null;
  const eligible = view.trip.members.filter((m) => m.invitationStatus === "accepted" && m.profileId).map((m) => m.id);
  return { view, profileOf, eligible } as const;
}
async function body(request: Request): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (text.length > 40000) return null;
  try { const value = JSON.parse(text); return value && typeof value === "object" && !Array.isArray(value) ? value : null; } catch { return null; }
}
async function existing(tripId: string, planId: string) {
  const plan = await getSharedPlan(tripId, planId);
  if (plan === "not_installed") return { refusal: fail(503, NOT_ON) } as const;
  if (plan === "failed") return { refusal: fail(500, "Couldn't load that plan. Try again.") } as const;
  return { plan } as const;
}

/** Save & Send / Save & Assign: makes the plan shared (or updates it) and adds the people picked. Owner only. */
export async function sharePlan(request: Request, tripId: string) {
  const t = await trip(tripId);
  if ("refusal" in t) return t.refusal;
  const input = await body(request);
  if (!input || !validPlanId(input.planId)) return fail(400, "Invalid plan.");
  const items = cleanPlanItems(input.items);
  if (!items) return fail(400, "Invalid plan.");
  const found = await existing(tripId, input.planId);
  if ("refusal" in found) return found.refusal;
  const me = t.view.viewer.memberId;
  if (found.plan && found.plan.ownerMemberId !== me) return fail(403, "Only the person who made this plan can share it.");
  const coOrganizers = input.mode === "assign" && !t.view.viewer.isOrganizer ? await coOrganizerIds(tripId) : [];
  const added = addPeople(found.plan?.people ?? [], { memberIds: input.memberIds, mode: input.mode, ownerMemberId: me, isOrganizer: t.view.viewer.isOrganizer || !!coOrganizers?.includes(me), eligible: t.eligible });
  if (!added.ok) return fail(added.status, added.error);
  const plan: SharedPlan = { id: input.planId, ownerMemberId: me, items, people: added.people };
  if (!(await saveSharedPlan(tripId, plan, t.view.viewer.profileId, t.profileOf))) return fail(500, "Couldn't share that plan. Try again.");
  pushPlanShared(t.view.trip, plan, added.invited, added.assigned);
  if (found.plan && !samePlanItems(found.plan.items, items)) {
    const told = peopleToTell(found.plan).filter((id) => !added.invited.includes(id) && !added.assigned.includes(id));
    pushPlanChanged(t.view.trip, plan, told, changeSummary(found.plan.items, items));
  }
  return NextResponse.json({ ok: true, plan });
}

/** The owner edits it: everyone's copy changes; everyone still on it hears what changed. */
export async function editPlan(request: Request, tripId: string, planId: string) {
  const t = await trip(tripId);
  if ("refusal" in t) return t.refusal;
  const input = await body(request);
  const items = input && cleanPlanItems(input.items);
  if (!items || !validPlanId(planId)) return fail(400, "Invalid plan.");
  const found = await existing(tripId, planId);
  if ("refusal" in found) return found.refusal;
  if (!found.plan) return fail(404, "That plan was deleted.");
  if (found.plan.ownerMemberId !== t.view.viewer.memberId) return fail(403, "Only the person who made this plan can change it.");
  const plan: SharedPlan = { ...found.plan, items };
  if (!(await saveSharedPlan(tripId, plan, t.view.viewer.profileId, t.profileOf))) return fail(500, "Couldn't save that plan. Try again.");
  if (!samePlanItems(found.plan.items, items)) pushPlanChanged(t.view.trip, plan, peopleToTell(plan), changeSummary(found.plan.items, items));
  return NextResponse.json({ ok: true, plan });
}

/** The owner cancels it: off everyone's itinerary; everyone still on it hears. */
export async function cancelPlan(tripId: string, planId: string) {
  const t = await trip(tripId);
  if ("refusal" in t) return t.refusal;
  if (!validPlanId(planId)) return fail(400, "Invalid plan.");
  const found = await existing(tripId, planId);
  if ("refusal" in found) return found.refusal;
  if (!found.plan) return NextResponse.json({ ok: true });
  if (found.plan.ownerMemberId !== t.view.viewer.memberId) return fail(403, "Only the person who made this plan can delete it.");
  if (!(await deleteSharedPlan(tripId, planId))) return fail(500, "Couldn't delete that plan. Try again.");
  pushPlanCancelled(t.view.trip, found.plan, peopleToTell(found.plan));
  return NextResponse.json({ ok: true });
}

/** Accept / Decline an invite (never an assigned plan). */
export async function answerPlan(request: Request, tripId: string, planId: string) {
  const t = await trip(tripId);
  if ("refusal" in t) return t.refusal;
  const input = await body(request);
  if (!input || !validPlanId(planId)) return fail(400, "Invalid plan.");
  const found = await existing(tripId, planId);
  if ("refusal" in found) return found.refusal;
  if (!found.plan) return fail(404, "That plan was cancelled.");
  const answered = respondToPlan(found.plan.people, t.view.viewer.memberId, input.answer);
  if (!answered.ok) return fail(answered.status, answered.error);
  const plan: SharedPlan = { ...found.plan, people: answered.people };
  const ownerProfile = t.profileOf(plan.ownerMemberId);
  if (!ownerProfile || !(await saveSharedPlan(tripId, plan, ownerProfile, t.profileOf))) return fail(500, "Couldn't save your answer. Try again.");
  return NextResponse.json({ ok: true, plan });
}
