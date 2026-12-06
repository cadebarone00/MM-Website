import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { cleanPlanItems, type SharedPerson, type SharedPlan } from "./sharedTripPlans";

/**
 * Shared trip plans in the database (supabase/golf_trip_shared_plans.sql; project_specs.md "Itinerary: real Invite +
 * organizer Save & Assign"). Service role only: every route checks who's asking (lib/platform/sharedTripPlans.ts rules)
 * before calling these. Before the SQL is run, loading returns "not_installed" and the routes say sharing isn't on yet.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205"]);
type PlanRow = { id: string; owner_member_id: string; owner_profile_id: string; items: unknown };
type PersonRow = { plan_id: string; member_id: string; status: SharedPerson["status"]; assigned: boolean };

function toPlans(plans: PlanRow[], people: PersonRow[]): SharedPlan[] {
  return plans.flatMap((row) => {
    const items = cleanPlanItems(row.items);
    if (!items) return [];
    return [{ id: row.id, ownerMemberId: row.owner_member_id, items,
      people: people.filter((p) => p.plan_id === row.id).map((p) => ({ memberId: p.member_id, status: p.status, assigned: p.assigned })) }];
  });
}

/** Every shared plan I made or I'm on, for one trip. */
export async function loadSharedPlans(tripId: string, memberId: string): Promise<SharedPlan[] | "not_installed" | "failed"> {
  const [mine, onIt] = await Promise.all([
    db().from("golf_trip_shared_plans").select("id, owner_member_id, owner_profile_id, items").eq("golf_trip_id", tripId).eq("owner_member_id", memberId),
    db().from("golf_trip_shared_plan_people").select("plan_id").eq("golf_trip_id", tripId).eq("member_id", memberId),
  ]);
  const error = mine.error ?? onIt.error;
  if (error) return MISSING.has(error.code ?? "") ? "not_installed" : "failed";
  const ownIds = new Set(((mine.data ?? []) as PlanRow[]).map((p) => p.id));
  const otherIds = [...new Set(((onIt.data ?? []) as { plan_id: string }[]).map((p) => p.plan_id))].filter((id) => !ownIds.has(id));
  const others = otherIds.length ? await db().from("golf_trip_shared_plans").select("id, owner_member_id, owner_profile_id, items").eq("golf_trip_id", tripId).in("id", otherIds) : { data: [], error: null };
  if (others.error) return "failed";
  const plans = [...((mine.data ?? []) as PlanRow[]), ...((others.data ?? []) as PlanRow[])];
  if (!plans.length) return [];
  const people = await db().from("golf_trip_shared_plan_people").select("plan_id, member_id, status, assigned").eq("golf_trip_id", tripId).in("plan_id", plans.map((p) => p.id));
  if (people.error) return "failed";
  return toPlans(plans, (people.data ?? []) as PersonRow[]);
}

/** One plan (null = no such plan on this trip). */
export async function getSharedPlan(tripId: string, planId: string): Promise<SharedPlan | null | "not_installed" | "failed"> {
  const plan = await db().from("golf_trip_shared_plans").select("id, owner_member_id, owner_profile_id, items").eq("golf_trip_id", tripId).eq("id", planId).maybeSingle();
  if (plan.error) return MISSING.has(plan.error.code ?? "") ? "not_installed" : "failed";
  if (!plan.data) return null;
  const people = await db().from("golf_trip_shared_plan_people").select("plan_id, member_id, status, assigned").eq("golf_trip_id", tripId).eq("plan_id", planId);
  if (people.error) return "failed";
  return toPlans([plan.data as PlanRow], (people.data ?? []) as PersonRow[])[0] ?? null;
}

/** Saves the plan and everyone on it. `profileOf`: a trip member's account (every person on a plan has one). */
export async function saveSharedPlan(tripId: string, plan: SharedPlan, ownerProfileId: string, profileOf: (memberId: string) => string | null): Promise<boolean> {
  const now = new Date().toISOString();
  const saved = await db().from("golf_trip_shared_plans").upsert({ golf_trip_id: tripId, id: plan.id, owner_member_id: plan.ownerMemberId, owner_profile_id: ownerProfileId, items: plan.items, updated_at: now });
  if (saved.error) return false;
  const rows = plan.people.flatMap((p) => { const profile = profileOf(p.memberId); return profile ? [{ golf_trip_id: tripId, plan_id: plan.id, member_id: p.memberId, profile_id: profile, status: p.status, assigned: p.assigned, updated_at: now }] : []; });
  if (!rows.length) return true;
  const people = await db().from("golf_trip_shared_plan_people").upsert(rows);
  return !people.error;
}

/** Deletes the plan (everyone on it goes with it). */
export async function deleteSharedPlan(tripId: string, planId: string): Promise<boolean> {
  const { error } = await db().from("golf_trip_shared_plans").delete().eq("golf_trip_id", tripId).eq("id", planId);
  return !error;
}
