import assert from "node:assert/strict";
import test from "node:test";
import { privateOnly, validPrivateTravel } from "./savedTripTravel";
import { addPeople, changeSummary, cleanPlanItems, dropSharedPlan, mergeSharedPlan, peopleToTell, planName, respondToPlan, samePlanItems, type SharedPlan } from "./sharedTripPlans";
import { itineraryFor, type TripTravel } from "./tripTravel";

const dinner = { id: "tr-d", kind: "other" as const, details: { name: "Ruth's Chris", place: "Scottsdale" }, startsAt: "2027-04-23T19:00", joinPolicy: "invite" as const };
const base = { ownerMemberId: "org", isOrganizer: true, eligible: ["org", "a", "b", "c"] };

test("invite: new people are Invited; anyone already on it is left alone; a decline can be invited again", () => {
  const first = addPeople([], { ...base, memberIds: ["a", "b"], mode: "invite" });
  assert.ok(first.ok);
  assert.deepEqual(first.people, [{ memberId: "a", status: "invited", assigned: false }, { memberId: "b", status: "invited", assigned: false }]);
  assert.deepEqual(first.invited, ["a", "b"]);
  const people = [{ memberId: "a", status: "going" as const, assigned: false }, { memberId: "b", status: "declined" as const, assigned: false }];
  const again = addPeople(people, { ...base, memberIds: ["a", "b"], mode: "invite" });
  assert.ok(again.ok);
  assert.deepEqual(again.invited, ["b"], "only the decline is invited again (and notified)");
  assert.deepEqual(again.people.map((p) => p.status), ["going", "invited"]);
});

test("assign: organizer only; it's Going + Assigned and replaces an invite or a decline", () => {
  const refused = addPeople([], { ...base, isOrganizer: false, memberIds: ["a"], mode: "assign" });
  assert.deepEqual(refused, { ok: false, status: 403, error: "Only the organizer can assign plans." });
  const people = [{ memberId: "a", status: "invited" as const, assigned: false }, { memberId: "b", status: "declined" as const, assigned: false }];
  const done = addPeople(people, { ...base, memberIds: ["a", "b", "c"], mode: "assign" });
  assert.ok(done.ok);
  assert.ok(done.people.every((p) => p.status === "going" && p.assigned));
  assert.deepEqual(done.assigned, ["a", "b", "c"]);
  const twice = addPeople(done.people, { ...base, memberIds: ["a"], mode: "assign" });
  assert.ok(twice.ok);
  assert.deepEqual(twice.assigned, [], "already assigned: nobody notified again");
});

test("only people on the trip, never the owner, and a mode is required", () => {
  assert.equal(addPeople([], { ...base, memberIds: ["stranger"], mode: "invite" }).ok, false);
  assert.equal(addPeople([], { ...base, memberIds: ["org"], mode: "invite" }).ok, false);
  assert.equal(addPeople([], { ...base, memberIds: [], mode: "invite" }).ok, false);
  assert.equal(addPeople([], { ...base, memberIds: ["a"], mode: "share" }).ok, false);
});

test("respond: Accept / Decline on an invite; an assigned plan can't be declined; strangers can't answer", () => {
  const people = [{ memberId: "a", status: "invited" as const, assigned: false }, { memberId: "b", status: "going" as const, assigned: true }];
  const accepted = respondToPlan(people, "a", "accept");
  assert.ok(accepted.ok && accepted.people[0].status === "going");
  const declined = respondToPlan(people, "a", "decline");
  assert.ok(declined.ok && declined.people[0].status === "declined");
  assert.deepEqual(respondToPlan(people, "b", "decline"), { ok: false, status: 403, error: "The organizer put this on your itinerary, so it can't be declined." });
  assert.equal(respondToPlan(people, "z", "accept").ok, false);
});

test("edits and cancels tell everyone still on it (not declines); the summary says what changed", () => {
  assert.deepEqual(peopleToTell({ people: [{ memberId: "a", status: "going", assigned: true }, { memberId: "b", status: "invited", assigned: false }, { memberId: "c", status: "declined", assigned: false }] }), ["a", "b"]);
  assert.equal(changeSummary([dinner], [{ ...dinner, startsAt: "2027-04-23T19:30" }]), "moved it to Fri, Apr 23 at 7:30 PM");
  assert.equal(changeSummary([dinner], [{ ...dinner, details: { ...dinner.details, name: "Mastro's" } }]), "renamed it Mastro's");
  assert.equal(changeSummary([dinner], [{ ...dinner, details: { ...dinner.details, place: "Old Town" } }]), "changed the place to Old Town");
  assert.equal(changeSummary([dinner], [{ ...dinner, details: { ...dinner.details, note: "x" } }]), "updated the details");
  const leg = { id: "f1", kind: "flight" as const, details: { flightNumber: "AA1", from: "RDU", to: "CLT", connectionId: "cx" }, startsAt: "2027-04-22T06:00", joinPolicy: "invite" as const };
  assert.equal(changeSummary([leg], [leg, { ...leg, id: "f2", details: { ...leg.details, flightNumber: "AA2", from: "CLT", to: "PHX" } }]), "changed the flights");
  assert.equal(samePlanItems([dinner], [{ ...dinner }]), true);
  assert.equal(planName([dinner]), "Ruth's Chris");
  assert.equal(planName([leg, { ...leg, id: "f2", details: { ...leg.details, from: "CLT", to: "PHX" } }]), "RDU → CLT → PHX");
});

test("plan items: 1 item or up to 4 flights, valid shapes, unique ids", () => {
  assert.equal(cleanPlanItems([dinner])?.length, 1);
  assert.equal(cleanPlanItems([]), null);
  assert.equal(cleanPlanItems([dinner, { ...dinner, id: "x" }]), null, "only flights can be several items");
  assert.equal(cleanPlanItems([{ ...dinner, startsAt: "soon" }]), null);
  const leg = { id: "f1", kind: "flight", details: { flightNumber: "AA1" }, startsAt: "2027-04-22T06:00", joinPolicy: "invite" };
  assert.equal(cleanPlanItems([leg, { ...leg }]), null, "duplicate ids");
  assert.equal(cleanPlanItems([leg, { ...leg, id: "f2" }, { ...leg, id: "f3" }, { ...leg, id: "f4" }, { ...leg, id: "f5" }]), null, "max 4 legs");
});

const trip: TripTravel = { meId: "a", members: [{ id: "org", name: "Cade", role: "organizer" }, { id: "a", name: "Cam", role: "player" }, { id: "b", name: "Max", role: "player" }], items: [], participants: [] };

test("on the itinerary: an invite shows Accept / Decline; an assignment is locked (assigned) and Going", () => {
  const invited: SharedPlan = { id: "tr-d", ownerMemberId: "org", items: [dinner], people: [{ memberId: "a", status: "invited", assigned: false }] };
  assert.deepEqual(itineraryFor(mergeSharedPlan(trip, invited))[0].invite, { itemId: "tr-d", from: "Cade", status: "invited" });
  const assigned: SharedPlan = { ...invited, people: [{ memberId: "a", status: "going", assigned: true }] };
  assert.deepEqual(itineraryFor(mergeSharedPlan(trip, assigned))[0].invite, { itemId: "tr-d", from: "Cade", status: "going", assigned: true });
  assert.equal(itineraryFor(mergeSharedPlan(trip, assigned), "org")[0].invite, undefined, "the owner's own plan isn't an invite");
  assert.deepEqual(itineraryFor(mergeSharedPlan(trip, assigned), "b"), [], "not on it = not on their itinerary");
});

test("merge replaces the private copy and older versions; drop removes it; private saves never include shared plans", () => {
  const mine: TripTravel = { ...trip, meId: "org", items: [{ ...dinner, createdBy: "org", source: "mine", optOutAllowed: true }], participants: [{ itemId: "tr-d", memberId: "org", status: "going" }] };
  const plan: SharedPlan = { id: "tr-d", ownerMemberId: "org", items: [dinner], people: [{ memberId: "a", status: "invited", assigned: false }] };
  const merged = mergeSharedPlan(mergeSharedPlan(mine, plan), { ...plan, items: [{ ...dinner, startsAt: "2027-04-23T20:00" }] });
  assert.equal(merged.items.length, 1);
  assert.equal(merged.items[0].sharedPlanId, "tr-d");
  assert.equal(merged.items[0].startsAt, "2027-04-23T20:00");
  assert.equal(merged.participants.length, 2);
  assert.deepEqual(privateOnly(merged, "org"), { items: [], participants: [] }, "shared plan left out of the private save");
  assert.ok(validPrivateTravel(privateOnly(merged, "org"), "org"));
  assert.deepEqual(dropSharedPlan(merged, "tr-d").items, []);
});

test("privateOnly keeps my own private plans, drops other people's and their invites, and passes the save check", () => {
  const travel: TripTravel = { ...trip, meId: "org", items: [
    { ...dinner, createdBy: "org", source: "mine", optOutAllowed: true },
    { ...dinner, id: "theirs", createdBy: "a", source: "mine", optOutAllowed: true },
  ], participants: [{ itemId: "tr-d", memberId: "org", status: "going" }, { itemId: "tr-d", memberId: "a", status: "invited" }, { itemId: "theirs", memberId: "org", status: "invited" }] };
  const saved = privateOnly(travel, "org");
  assert.deepEqual(saved.items.map((i) => i.id), ["tr-d"]);
  assert.deepEqual(saved.participants, [{ itemId: "tr-d", memberId: "org", status: "going" }]);
  assert.ok(validPrivateTravel(saved, "org"));
});
