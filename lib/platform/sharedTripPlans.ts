import { itineraryDay, itineraryTime } from "./golfTripItinerary";
import { validTravelItemShape } from "./savedTripTravel";
import { MAX_FLIGHT_LEGS, travelPlanName, type TravelItem, type TravelParticipant, type TripTravel } from "./tripTravel";

/**
 * Shared trip plans (owner 2026-12-06, project_specs.md "Itinerary: real Invite + organizer Save & Assign"). A plan is
 * one or more items (a connecting flight = all its legs) that its owner shared with other trip members:
 * - Invite (anyone): they see it with Accept / Decline and get a notification.
 * - Assign (organizer only): it goes straight onto their itinerary as Going, locked (no Decline, no Edit / Delete).
 * Only the owner edits or deletes it; an edit changes everyone's copy and notifies everyone still on it.
 * Pure rules, safe anywhere: the server (sharedTripPlansServer + routes) and the app use the same functions.
 */

export type ShareMode = "invite" | "assign";
export interface SharedPerson { memberId: string; status: "invited" | "going" | "declined"; assigned: boolean }
/** An item as a shared plan stores it (who made it and the plan id live on the plan). */
export type SharedPlanItem = Pick<TravelItem, "id" | "kind" | "details" | "startsAt" | "endsAt" | "joinPolicy">;
export interface SharedPlan { id: string; ownerMemberId: string; items: SharedPlanItem[]; people: SharedPerson[] }

type Refusal = { ok: false; status: 400 | 403 | 404; error: string };

const PLAN_ID = /^[A-Za-z0-9:_-]{1,100}$/;
export const validPlanId = (id: unknown): id is string => typeof id === "string" && PLAN_ID.test(id);

/** The items a plan may hold: 1 item, or up to MAX_FLIGHT_LEGS flights; each a valid item, ids unique. */
export function cleanPlanItems(value: unknown): SharedPlanItem[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_FLIGHT_LEGS) return null;
  if (value.length > 1 && !value.every((item) => (item as TravelItem)?.kind === "flight")) return null;
  if (!value.every(validTravelItemShape)) return null;
  const items = (value as TravelItem[]).map(({ id, kind, details, startsAt, endsAt, joinPolicy }) => ({ id, kind, details, startsAt, ...(endsAt ? { endsAt } : {}),
    joinPolicy: joinPolicy === "open" || joinPolicy === "none" ? joinPolicy : "invite" as const }));
  return new Set(items.map((item) => item.id)).size === items.length ? items : null;
}

/**
 * Adds people to a plan (Save & Send / Save & Assign). `eligible` = trip members who have joined (with an account).
 * Invite: new or declined people become Invited; anyone already Invited / Going / Assigned is left alone.
 * Assign (organizer only): everyone picked becomes Going + Assigned (an invite or a decline is replaced).
 * Returns who's newly invited / assigned (they get the notification).
 */
export function addPeople(people: SharedPerson[], input: { memberIds: unknown; mode: unknown; ownerMemberId: string; isOrganizer: boolean; eligible: string[] }):
  { ok: true; people: SharedPerson[]; invited: string[]; assigned: string[] } | Refusal {
  if (input.mode !== "invite" && input.mode !== "assign") return { ok: false, status: 400, error: "Pick Invite or Assign." };
  if (input.mode === "assign" && !input.isOrganizer) return { ok: false, status: 403, error: "Only the organizer can assign plans." };
  if (!Array.isArray(input.memberIds) || input.memberIds.length === 0 || input.memberIds.length > 100 || !input.memberIds.every((id) => typeof id === "string")) return { ok: false, status: 400, error: "Pick who to send it to." };
  const picked = [...new Set(input.memberIds as string[])];
  if (picked.some((id) => id === input.ownerMemberId || !input.eligible.includes(id))) return { ok: false, status: 400, error: "Only people on this trip can be added." };
  const next = people.map((p) => ({ ...p }));
  const invited: string[] = [], assigned: string[] = [];
  for (const memberId of picked) {
    const current = next.find((p) => p.memberId === memberId);
    if (input.mode === "assign") {
      if (current?.assigned) continue;
      if (current) Object.assign(current, { status: "going", assigned: true }); else next.push({ memberId, status: "going", assigned: true });
      assigned.push(memberId);
    } else {
      if (current && current.status !== "declined") continue;
      if (current) Object.assign(current, { status: "invited", assigned: false }); else next.push({ memberId, status: "invited", assigned: false });
      invited.push(memberId);
    }
  }
  return { ok: true, people: next, invited, assigned };
}

/** Accept / Decline on an invite. Not on the plan = not found; an assigned plan can't be declined. */
export function respondToPlan(people: SharedPerson[], memberId: string, answer: unknown): { ok: true; people: SharedPerson[] } | Refusal {
  if (answer !== "accept" && answer !== "decline") return { ok: false, status: 400, error: "Pick Accept or Decline." };
  const me = people.find((p) => p.memberId === memberId);
  if (!me) return { ok: false, status: 404, error: "You weren't invited to this plan." };
  if (me.assigned) return { ok: false, status: 403, error: "The organizer put this on your itinerary, so it can't be declined." };
  return { ok: true, people: people.map((p) => p.memberId === memberId ? { ...p, status: answer === "accept" ? "going" as const : "declined" as const } : p) };
}

/** Who hears about an edit or a cancel: everyone on the plan except people who declined (never the owner). */
export const peopleToTell = (plan: Pick<SharedPlan, "people">): string[] => plan.people.filter((p) => p.status !== "declined").map((p) => p.memberId);

/** The plan's name in notifications. */
export const planName = (items: SharedPlanItem[]): string => travelPlanName(items);

/**
 * What changed, for "Cade {Change}": "moved it to Fri, Apr 23 · 7:30 PM", "renamed it Ruth's Chris", "changed the place
 * to Old Town", "changed the flights", or "updated the details". The first difference wins.
 */
export function changeSummary(before: SharedPlanItem[], after: SharedPlanItem[]): string {
  const a = before[0], b = after[0];
  if (!a || !b) return "updated the details";
  if (a.kind === "flight" && (before.length !== after.length || before.some((leg, i) => leg.details.flightNumber !== after[i]?.details.flightNumber))) return "changed the flights";
  if (a.startsAt !== b.startsAt) return `moved it to ${itineraryDay(b.startsAt)} at ${itineraryTime(b.startsAt)}`;
  if ((a.details.name ?? "") !== (b.details.name ?? "") && b.details.name) return `renamed it ${b.details.name}`;
  if ((a.details.place ?? "") !== (b.details.place ?? "") && b.details.place) return `changed the place to ${b.details.place}`;
  return "updated the details";
}

/** True when nothing anyone would see changed (no notification for a Save with no edits). */
export const samePlanItems = (before: SharedPlanItem[], after: SharedPlanItem[]): boolean => JSON.stringify(before) === JSON.stringify(after);

// ---------- Into a trip's travel (what the itinerary reads) ----------

/** A plan's items as travel items + who's on each (the owner Going, then everyone added). */
function planTravel(plan: SharedPlan): { items: TravelItem[]; participants: TravelParticipant[] } {
  const items = plan.items.map((item) => ({ ...item, createdBy: plan.ownerMemberId, source: "mine" as const, optOutAllowed: false, sharedPlanId: plan.id }));
  const participants = items.flatMap((item) => [
    { itemId: item.id, memberId: plan.ownerMemberId, status: "going" as const },
    ...plan.people.map((p) => ({ itemId: item.id, memberId: p.memberId, status: p.status, ...(p.assigned ? { assigned: true } : {}) })),
  ]);
  return { items, participants };
}

/** Puts a shared plan into the travel (replacing any copy of it, or a private item with the same id). */
export function mergeSharedPlan(travel: TripTravel, plan: SharedPlan): TripTravel {
  const ids = new Set(plan.items.map((item) => item.id));
  const base = dropSharedPlan(travel, plan.id);
  const kept = base.items.filter((item) => !ids.has(item.id));
  const { items, participants } = planTravel(plan);
  return { ...base, items: [...kept, ...items], participants: [...base.participants.filter((p) => !ids.has(p.itemId)), ...participants] };
}

/** Takes a shared plan out of the travel (deleted, or about to be replaced). */
export function dropSharedPlan(travel: TripTravel, planId: string): TripTravel {
  const gone = new Set(travel.items.filter((item) => item.sharedPlanId === planId).map((item) => item.id));
  if (!gone.size) return travel;
  return { ...travel, items: travel.items.filter((item) => !gone.has(item.id)), participants: travel.participants.filter((p) => !gone.has(p.itemId)) };
}
