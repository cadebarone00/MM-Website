import type { SavedGolfTrip, GolfTripViewer } from "./golfTripCreate";
import type { TravelItem, TripTravel } from "./tripTravel";
export type SavedTravelSnapshot = { travel: TripTravel; revision: number; available: boolean; canAssign?: boolean };
/** My empty travel on a trip: me plus everyone who has joined (with an account), so I can invite / assign them. */
export function privateTripTravel(trip: SavedGolfTrip, viewer: GolfTripViewer): TripTravel {
  const joined = trip.members.filter(member => member.id === viewer.memberId || (member.invitationStatus === "accepted" && member.profileId));
  return { meId: viewer.memberId, members: joined.map(member => ({ id: member.id, name: member.displayName, role: member.role === "organizer" ? "organizer" as const : "player" as const })), items: [], participants: [] };
}
/** One plan item's shape (shared by personal plans and shared plans): id, kind, local times, text-only details. */
export function validTravelItemShape(item: unknown): boolean {
  const i = item as TravelItem | null;
  if (!i || typeof i.id !== "string" || !/^[A-Za-z0-9:_-]{1,100}$/.test(i.id) || !["flight", "ride", "lodging", "dining", "teeTime", "other"].includes(i.kind)) return false;
  if (typeof i.startsAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(i.startsAt) || !Number.isFinite(Date.parse(i.startsAt))) return false;
  if (i.endsAt !== undefined && (typeof i.endsAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(i.endsAt) || i.endsAt < i.startsAt)) return false;
  return !!i.details && typeof i.details === "object" && !Array.isArray(i.details) && Object.values(i.details).every(text => text === undefined || typeof text === "string" && text.length <= 1000);
}

/**
 * What a member's private plans save: only their own items that aren't shared, and only their own Going on those. Shared
 * plans (invited / assigned, `sharedPlanId`) live in their own tables. The plans route applies this before checking, so
 * a screen that sends its whole itinerary (shared plans and other people included) still saves.
 */
export function privateOnly(travel: Pick<TripTravel, "items" | "participants">, memberId: string): Pick<TripTravel, "items" | "participants"> {
  const items = (Array.isArray(travel?.items) ? travel.items : []).filter(item => item && !item.sharedPlanId && item.createdBy === memberId);
  const ids = new Set(items.map(item => item.id));
  const participants = (Array.isArray(travel?.participants) ? travel.participants : []).filter(p => p && ids.has(p.itemId) && p.memberId === memberId).map(p => ({ itemId: p.itemId, memberId: p.memberId, status: "going" as const }));
  return { items: items.map(({ sharedPlanId: _shared, ...item }) => item), participants };
}

/** Personal plans only. Invites and assignments are shared plans (lib/platform/sharedTripPlans.ts). */
export function validPrivateTravel(value: unknown, memberId: string): value is Pick<TripTravel, "items" | "participants"> {
  if (!value || typeof value !== "object" || JSON.stringify(value).length > 100000) return false;
  const travel = value as TripTravel;
  if (!Array.isArray(travel.items) || travel.items.length > 100 || !Array.isArray(travel.participants) || travel.participants.length > 100) return false;
  const ids = new Set<string>();
  for (const item of travel.items) {
    if (!item || typeof item.id !== "string" || item.id.length > 100 || ids.has(item.id) || item.createdBy !== memberId || item.source !== "mine" || !["flight", "ride", "lodging", "dining", "teeTime", "other"].includes(item.kind)) return false;
    ids.add(item.id);
    if (typeof item.startsAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(item.startsAt) || !Number.isFinite(Date.parse(item.startsAt))) return false;
    if (item.endsAt && (!Number.isFinite(Date.parse(item.endsAt)) || item.endsAt < item.startsAt)) return false;
    if (!item.details || typeof item.details !== "object" || Array.isArray(item.details) || !Object.values(item.details).every(text => text === undefined || typeof text === "string" && text.length <= 1000)) return false;
  }
  return travel.participants.every(participant => participant && ids.has(participant.itemId) && participant.memberId === memberId && participant.status === "going");
}
