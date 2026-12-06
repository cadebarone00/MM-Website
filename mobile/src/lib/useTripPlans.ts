import { useCallback, useEffect, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import { privateOnly, type SavedTravelSnapshot } from "@/lib/platform/savedTripTravel";
import { dropSharedPlan, mergeSharedPlan, type SharedPlan, type SharedPlanItem, type ShareMode } from "@/lib/platform/sharedTripPlans";
import { addMyItem, connectionLegs, inviteToItem, removeMyItem, respondToInvite, updateMyItem, type TravelItem, type TripTravel } from "@/lib/platform/tripTravel";
import { apiRaw } from "./api.ts";

export type PlanChange =
  | { type: "add"; item: Omit<TravelItem, "createdBy" | "source" | "optOutAllowed"> }
  | { type: "update"; id: string; changes: Pick<TravelItem, "details" | "startsAt" | "endsAt" | "joinPolicy"> }
  | { type: "remove"; id: string }
  | { type: "invite"; id: string; memberIds: string[] }
  | { type: "respond"; id: string; answer: "accept" | "decline" }
  /** Several changes saved together in one save (connecting flights: every leg added / changed / removed at once). */
  | { type: "batch"; changes: PlanChange[] };

/** One change through the shared tripTravel rules (a batch applies each in order). */
function applyChange(current: TripTravel, next: PlanChange): TripTravel {
  return next.type === "add" ? addMyItem(current, next.item)
    : next.type === "update" ? updateMyItem(current, next.id, next.changes)
    : next.type === "invite" ? inviteToItem(current, next.id, next.memberIds)
    : next.type === "respond" ? respondToInvite(current, next.id, next.answer)
    : next.type === "batch" ? next.changes.reduce(applyChange, current)
    : removeMyItem(current, next.id);
}

/**
 * My plans on a trip in the app (website SavedGolfTripHome savePlans, project_specs.md Golf Trips part 2f): every change goes
 * through the shared tripTravel rules, shows at once, and is saved to /api/golf-trips/<trip>/plans one at a time with the
 * revision it started from. If another device saved in between (409) or the save fails, saving stops and says so (the
 * page reloads to the saved plans), so an older copy never overwrites a newer one. Not installed = read only.
 */
const EMPTY: SavedTravelSnapshot = { travel: { meId: "", members: [], items: [], participants: [] }, revision: 0, available: false };

export function useTripPlans(tripId: string, loaded: SavedTravelSnapshot | null) {
  const snapshot = loaded ?? EMPTY;
  const [travel, setTravel] = useState<TripTravel>(snapshot.travel);
  const [status, setStatus] = useState<{ text: string; failed: boolean } | null>(null);
  const revision = useRef(snapshot.revision);
  const queue = useRef(Promise.resolve());
  const failed = useRef(false);
  const latest = useRef(snapshot.travel);
  const saving = useRef(0);
  // A fresh load of the trip (pull to refresh, closing a room): take the saved plans, unless a save is still on its way.
  useEffect(() => {
    if (!loaded || saving.current) return;
    latest.current = loaded.travel; revision.current = loaded.revision; failed.current = false;
    setTravel(loaded.travel); setStatus(null);
  }, [loaded]);

  /** Saves my private plans (never the shared ones: the server leaves those out too) after whatever is already saving. */
  const queueSave = useCallback(() => {
    const writeId = Crypto.randomUUID();
    saving.current++;
    queue.current = queue.current.then(async () => {
      try { await send(); } finally { saving.current--; }
    });
    const send = async () => {
      if (failed.current) return;
      setStatus({ text: "Saving plan…", failed: false });
      const reply = await apiRaw<{ ok?: boolean; revision?: number; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/plans`,
        { method: "PUT", body: { travel: privateOnly(latest.current, latest.current.meId), revision: revision.current, writeId } });
      if (reply.status === 200 && reply.body?.ok && Number.isInteger(reply.body.revision)) {
        revision.current = reply.body.revision!;
        setStatus({ text: "Plan saved", failed: false });
        return;
      }
      failed.current = true;
      setStatus({ text: reply.status === 0 ? "You're offline. That plan wasn't saved — pull down to reload." : reply.body?.error ?? "Couldn't save that plan. Pull down to reload.", failed: true });
    };
  }, [tripId]);

  const change = useCallback((next: PlanChange) => {
    if (!snapshot.available) { setStatus({ text: "Saving plans isn't switched on yet.", failed: true }); return; }
    if (failed.current) return;
    const updated = applyChange(latest.current, next);
    latest.current = updated;
    setTravel(updated);
    queueSave();
  }, [snapshot.available, queueSave]);

  /**
   * Shared plans (project_specs.md "Itinerary: real Invite + organizer Save & Assign"): each goes straight to its route;
   * the reply's plan shows at once. Sharing a private plan also drops its private copy (the next private save).
   */
  const sendShared = useCallback(async (path: string, method: "POST" | "PATCH" | "DELETE", body: unknown, done: string, privateIds: string[] = []): Promise<boolean> => {
    if (!snapshot.available) { setStatus({ text: "Saving plans isn't switched on yet.", failed: true }); return false; }
    setStatus({ text: "Saving plan…", failed: false });
    const reply = await apiRaw<{ ok?: boolean; plan?: SharedPlan; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/shared-plans${path}`, { method, ...(body ? { body } : {}) });
    if (reply.status !== 200 || !reply.body?.ok) {
      setStatus({ text: reply.status === 0 ? "You're offline. That wasn't saved — try again when you're back online." : reply.body?.error ?? "Couldn't save that plan. Try again.", failed: true });
      return false;
    }
    const before = latest.current;
    const planId = reply.body.plan?.id ?? decodeURIComponent(path.split("/")[1] ?? "");
    const updated = reply.body.plan ? mergeSharedPlan(before, reply.body.plan) : dropSharedPlan(before, planId);
    latest.current = updated;
    setTravel(updated);
    if (privateIds.some((id) => before.items.some((item) => item.id === id && !item.sharedPlanId)) && !failed.current) queueSave();
    setStatus({ text: done, failed: false });
    return true;
  }, [tripId, snapshot.available, queueSave]);

  /** Save & Send / Save & Assign for a plan (every leg of a connecting flight). */
  const sharePlan = useCallback((itemId: string, memberIds: string[], mode: ShareMode) => {
    const item = latest.current.items.find((i) => i.id === itemId);
    if (!item) return Promise.resolve(false);
    const legs = connectionLegs(latest.current, item);
    const planId = item.sharedPlanId ?? legs[0].id;
    return sendShared("", "POST", { planId, items: legs, memberIds, mode }, mode === "assign" ? "Plan assigned" : memberIds.length > 1 ? "Invites sent" : "Invite sent", legs.map((l) => l.id));
  }, [sendShared]);
  /** The owner's edit of a shared plan: its new items (all legs). */
  const editShared = useCallback((planId: string, items: SharedPlanItem[]) =>
    sendShared(`/${encodeURIComponent(planId)}`, "PATCH", { items }, "Plan saved"), [sendShared]);
  /** Delete one of my plans: a shared one is cancelled for everyone, a private one (every leg) just goes. */
  const deletePlan = useCallback((itemId: string) => {
    const item = latest.current.items.find((i) => i.id === itemId);
    if (!item) return;
    if (item.sharedPlanId) { void sendShared(`/${encodeURIComponent(item.sharedPlanId)}`, "DELETE", null, "Plan deleted"); return; }
    const legs = connectionLegs(latest.current, item);
    change(legs.length > 1 ? { type: "batch", changes: legs.map((leg) => ({ type: "remove" as const, id: leg.id })) } : { type: "remove", id: itemId });
  }, [sendShared, change]);
  /** Accept / Decline an invite. */
  const respond = useCallback((itemId: string, answer: "accept" | "decline") => {
    const item = latest.current.items.find((i) => i.id === itemId);
    if (item?.sharedPlanId) void sendShared(`/${encodeURIComponent(item.sharedPlanId)}/respond`, "POST", { answer }, answer === "accept" ? "You're going" : "Declined");
    else change({ type: "respond", id: itemId, answer });
  }, [sendShared, change]);

  /** The organizer can Save & Assign (trip role organizer). */
  const isOrganizer = snapshot.canAssign ?? (travel.members.find((m) => m.id === travel.meId)?.role === "organizer");
  return { travel, change, status, available: snapshot.available, isOrganizer, sharePlan, editShared, deletePlan, respond };
}
