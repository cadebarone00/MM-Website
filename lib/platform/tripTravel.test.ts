import assert from "node:assert/strict";
import test from "node:test";
import { GOLF_TRIP_MOCK_TRAVEL } from "./golfTripPreviewFixture";
import { itineraryIcon } from "./golfTripItinerary";
import { addMyItem, checkLegOrder, isFlightDay, checkTravelInput, cleanDetails, connectionLegs, connectionRoute, goingOnly, layoverLabel, inviteToItem, itineraryFor, myItems, removeMyItem, respondToInvite, travelTitle, updateMyItem, type TripTravel } from "./tripTravel";

const empty: TripTravel = { meId: "me", members: [{ id: "me", name: "Me", role: "player" }, { id: "you", name: "You", role: "player" }], items: [], participants: [] };

test("adding my own booking puts it on my itinerary (and only mine)", () => {
  const travel = addMyItem(empty, { id: "f1", kind: "flight", details: { airline: "American Airlines", flightNumber: "AA1234", from: "RDU", to: "DFW" }, startsAt: "2027-04-22T06:10", endsAt: "2027-04-22T08:05", joinPolicy: "none" });
  assert.deepEqual(itineraryFor(travel), [{ id: "f1", kind: "flight", title: "AA1234 · RDU → DFW", detail: "American Airlines · Lands 8:05 AM", startsAt: "2027-04-22T06:10", endsAt: "2027-04-22T08:05" }]);
  assert.deepEqual(itineraryFor(travel, "you"), []);
  assert.equal(myItems(travel)[0].source, "mine");
});

test("lodging and rental cars become two itinerary entries (start and end); everything is in time order", () => {
  let travel = addMyItem(empty, { id: "h", kind: "lodging", details: { name: "The Shorebreak Villas", place: "Scottsdale" }, startsAt: "2027-04-22T15:00", endsAt: "2027-04-25T10:00", joinPolicy: "none" });
  travel = addMyItem(travel, { id: "c", kind: "ride", details: { rideType: "rental", place: "PHX Rental Car Center", seats: 3 }, startsAt: "2027-04-22T10:45", endsAt: "2027-04-25T11:30", joinPolicy: "none" });
  assert.deepEqual(itineraryFor(travel).map((e) => `${e.startsAt} ${e.title} (${e.detail})`), [
    "2027-04-22T10:45 Rental car pickup (PHX Rental Car Center · 3 seats)",
    "2027-04-22T15:00 The Shorebreak Villas (Check-in · Scottsdale)",
    "2027-04-25T10:00 The Shorebreak Villas (Check-out)",
    "2027-04-25T11:30 Rental car return (PHX Rental Car Center)",
  ]);
});

test("edit and delete only touch my own bookings — never organizer items or other people's", () => {
  const mock = GOLF_TRIP_MOCK_TRAVEL;
  const edited = updateMyItem(mock, "tr-hotel", { details: { name: "Desert Ridge Resort" }, startsAt: "2027-04-22T16:00", endsAt: "2027-04-25T11:00", joinPolicy: "none" });
  assert.equal(edited.items.find((i) => i.id === "tr-hotel")?.details.name, "Desert Ridge Resort");
  assert.equal(updateMyItem(mock, "tr-tee-1", { details: { name: "Changed" }, startsAt: "2027-04-23T08:30", joinPolicy: "none" }).items.find((i) => i.id === "tr-tee-1")?.details.name, "Desert Pines GC", "organizer tee time untouched");
  assert.equal(removeMyItem(mock, "tr-parker-flight"), mock, "someone else's flight can't be deleted");
  assert.equal(removeMyItem(mock, "tr-dinner-1"), mock, "organizer dinner can't be deleted from My travel");
  const removed = removeMyItem(mock, "tr-car");
  assert.ok(!removed.items.some((i) => i.id === "tr-car") && !removed.participants.some((p) => p.itemId === "tr-car"));
  assert.ok(!itineraryFor(removed).some((e) => e.id.startsWith("tr-car")), "gone from the itinerary too");
  assert.deepEqual(myItems(mock).map((i) => i.id), ["tr-flight-out-1", "tr-flight-out-2", "tr-car", "tr-hotel", "tr-flight-home"]);
});

test("mock: my itinerary includes the organizer's dinners and tee times, not other players' own plans", () => {
  const ids = itineraryFor(GOLF_TRIP_MOCK_TRAVEL).map((e) => e.id);
  assert.ok(ids.includes("tr-tee-1") && ids.includes("tr-dinner-2"));
  assert.ok(!ids.includes("tr-parker-flight") && !ids.some((id) => id.startsWith("tr-chen")));
  assert.deepEqual(itineraryFor(GOLF_TRIP_MOCK_TRAVEL, "member-jordan").map((e) => e.id).slice(0, 2), ["tr-parker-flight", "tr-dinner-1"]);
});

test("form checks: flight codes, times in order, required names, seats", () => {
  assert.deepEqual(checkTravelInput("flight", { flightNumber: "aa 1234", from: "rdu", to: "phx" }, "2027-04-22T06:10", "2027-04-22T08:05"), {});
  assert.deepEqual(Object.keys(checkTravelInput("flight", { flightNumber: "flight", from: "Raleigh", to: "" }, "", undefined)).sort(), ["flightNumber", "from", "startsAt", "to"]);
  assert.equal(checkTravelInput("lodging", { name: "Villas" }, "2027-04-22T15:00", "2027-04-22T14:00").endsAt, "Must be after the start.");
  assert.equal(checkTravelInput("lodging", { name: "  " }, "2027-04-22T15:00").name, "Where are you staying?");
  assert.equal(checkTravelInput("ride", { rideType: "driving", from: "", seats: 40 }, "2027-04-22T11:00").seats, "0 to 12 open seats.");
  assert.equal(checkTravelInput("ride", { rideType: "driving", from: "" }, "2027-04-22T11:00").from, "Where are you driving from?");
  assert.deepEqual(cleanDetails("flight", { airline: " American ", flightNumber: "aa 1234", from: "rdu", to: "phx" }), { airline: "American", flightNumber: "AA1234", from: "RDU", to: "PHX" });
  assert.equal(travelTitle({ ...GOLF_TRIP_MOCK_TRAVEL.items.find((i) => i.id === "tr-chen-drive")! }), "Driving from Tucson");
});

test("Save & Invite: invited members see it marked as an invite; only my own bookings, never me or people already on it", () => {
  const three: TripTravel = { ...empty, members: [...empty.members, { id: "them", name: "Them", role: "player" }] };
  const mine = addMyItem(three, { id: "h", kind: "lodging", details: { name: "Villas" }, startsAt: "2027-04-22T15:00", endsAt: "2027-04-25T10:00", joinPolicy: "none" });
  const invited = inviteToItem(mine, "h", ["you", "me", "you", "nobody"]);
  assert.deepEqual(invited.participants.filter((p) => p.itemId === "h").map((p) => `${p.memberId}:${p.status}`), ["me:going", "you:invited"]);
  assert.equal(inviteToItem(invited, "h", ["you"]), invited, "already invited → no change");
  assert.deepEqual(itineraryFor(invited, "you").map((e) => [e.id, e.invite]), [
    ["h:in", { itemId: "h", from: "Me", status: "invited" }], ["h:out", { itemId: "h", from: "Me", status: "invited" }]]);
  assert.equal(itineraryFor(invited)[0].invite, undefined, "my own booking isn't an invite to me");
  assert.deepEqual(itineraryFor(invited, "them"), [], "not invited → not on their itinerary");
  assert.equal(inviteToItem(GOLF_TRIP_MOCK_TRAVEL, "tr-dinner-1", ["member-jordan"]), GOLF_TRIP_MOCK_TRAVEL, "organizer items can't be invited to");
  assert.equal(inviteToItem(GOLF_TRIP_MOCK_TRAVEL, "tr-parker-flight", ["member-riley"]), GOLF_TRIP_MOCK_TRAVEL, "someone else's booking can't be invited to");
});

test("Accept / Decline: declined stays on my itinerary (marked) and I can change my mind; Home only gets what I'm going on", () => {
  const mock = GOLF_TRIP_MOCK_TRAVEL;
  assert.deepEqual(itineraryFor(mock).find((e) => e.id === "tr-topgolf")?.invite, { itemId: "tr-topgolf", from: "Riley Diaz", status: "invited" });
  assert.ok(!goingOnly(itineraryFor(mock)).some((e) => e.id === "tr-topgolf"), "not on Home until accepted");
  const declined = respondToInvite(mock, "tr-topgolf", "decline");
  assert.equal(itineraryFor(declined).find((e) => e.id === "tr-topgolf")?.invite?.status, "declined");
  const accepted = respondToInvite(declined, "tr-topgolf", "accept");
  assert.equal(itineraryFor(accepted).find((e) => e.id === "tr-topgolf")?.invite?.status, "going");
  assert.ok(goingOnly(itineraryFor(accepted)).some((e) => e.id === "tr-topgolf"));
  assert.equal(respondToInvite(mock, "tr-dinner-1", "decline"), mock, "organizer items aren't invites");
  assert.equal(respondToInvite(mock, "tr-diaz-flight", "accept"), mock, "can't accept something I wasn't invited to");
  // The inviter re-invites someone who declined.
  const asRiley = { ...declined, meId: "member-riley" };
  assert.equal(inviteToItem(asRiley, "tr-topgolf", ["member-alex"]).participants.find((p) => p.itemId === "tr-topgolf" && p.memberId === "member-alex")?.status, "invited");
});

test("a plan made from Venue keeps its place link through cleaning; junk ids are dropped", async () => {
  const { cleanDetails } = await import("./tripTravel.ts");
  const id = "0b5c2f4e-1a2b-4c3d-8e9f-0123456789ab";
  assert.deepEqual(cleanDetails("other", { name: " Goldwater ", placeId: id }), { name: "Goldwater", place: undefined, note: undefined, placeId: id });
  assert.equal(cleanDetails("other", { name: "x", placeId: "not-a-place" }).placeId, undefined);
  assert.equal(cleanDetails("flight", { airline: "AA", placeId: id }).placeId, undefined, "only plans at a place carry it");
});

// ---------- Connecting flights (owner 2026-12-06) ----------

const leg = (id: string, flightNumber: string, from: string, to: string, startsAt: string, endsAt?: string, connectionId = "c1") =>
  ({ id, kind: "flight" as const, details: { airline: "American Airlines", flightNumber, from, to, connectionId }, startsAt, ...(endsAt ? { endsAt } : {}), joinPolicy: "none" as const });

test("connecting flights: legs sharing a connectionId are one itinerary box (route, flight numbers, last landing)", () => {
  let travel = addMyItem(empty, leg("b", "AA567", "CLT", "PHX", "2027-04-22T10:30", "2027-04-22T12:10"));
  travel = addMyItem(travel, leg("a", "AA1234", "RDU", "CLT", "2027-04-22T06:10", "2027-04-22T07:20"));
  assert.deepEqual(itineraryFor(travel), [{ id: "a", kind: "flight", title: "RDU → CLT → PHX", detail: "AA1234 · AA567 · Lands 12:10 PM", startsAt: "2027-04-22T06:10", endsAt: "2027-04-22T12:10" }]);
});

test("connecting flights: three legs; a single flight and a different journey stay separate", () => {
  let travel = addMyItem(empty, leg("a", "AA1", "RDU", "CLT", "2027-04-22T06:00", "2027-04-22T07:00"));
  travel = addMyItem(travel, leg("b", "AA2", "CLT", "DFW", "2027-04-22T08:00", "2027-04-22T09:30"));
  travel = addMyItem(travel, leg("c", "AA3", "DFW", "PHX", "2027-04-22T11:00"));
  travel = addMyItem(travel, leg("home", "AA9", "PHX", "RDU", "2027-04-25T13:00", undefined, ""));
  const boxes = itineraryFor(travel);
  assert.deepEqual(boxes.map((b) => `${b.id} ${b.title} (${b.detail})`), ["a RDU → CLT → DFW → PHX (AA1 · AA2 · AA3)", "home AA9 · PHX → RDU (American Airlines)"]);
  assert.equal(boxes[0].endsAt, undefined, "last leg has no landing time");
});

test("connecting flights: connectionLegs is in time order and only the same person's legs", () => {
  let travel = addMyItem(empty, leg("b", "AA2", "CLT", "PHX", "2027-04-22T10:00"));
  travel = addMyItem(travel, leg("a", "AA1", "RDU", "CLT", "2027-04-22T06:00"));
  travel = { ...travel, items: [...travel.items, { ...leg("x", "AA5", "RDU", "CLT", "2027-04-22T05:00"), createdBy: "you", source: "mine", optOutAllowed: true }] };
  assert.deepEqual(connectionLegs(travel, travel.items[0]).map((l) => l.id), ["a", "b"]);
  const single = addMyItem(empty, leg("s", "AA9", "PHX", "RDU", "2027-04-25T13:00", undefined, ""));
  assert.deepEqual(connectionLegs(single, single.items[0]).map((l) => l.id), ["s"]);
});

test("connecting flights: route keeps a stop that doesn't line up; layover labels", () => {
  assert.equal(connectionRoute([{ details: { from: "RDU", to: "CLT" } }, { details: { from: "CLT", to: "PHX" } }]), "RDU → CLT → PHX");
  assert.equal(connectionRoute([{ details: { from: "RDU", to: "CLT" } }, { details: { from: "DCA", to: "PHX" } }]), "RDU → CLT → DCA → PHX");
  assert.equal(layoverLabel({ details: { to: "CLT" }, endsAt: "2027-04-22T07:20" }, { startsAt: "2027-04-22T08:40" }), "Layover 1h 20m in CLT");
  assert.equal(layoverLabel({ details: { to: "CLT" }, endsAt: "2027-04-22T07:20" }, { startsAt: "2027-04-22T08:20" }), "Layover 1h in CLT");
  assert.equal(layoverLabel({ details: { to: "CLT" }, endsAt: "2027-04-22T07:20" }, { startsAt: "2027-04-22T08:05" }), "Layover 45m in CLT");
  assert.equal(layoverLabel({ details: { to: "CLT" }, endsAt: "2027-04-22T23:30" }, { startsAt: "2027-04-23T06:00" }), "Layover 6h 30m in CLT", "overnight");
  assert.equal(layoverLabel({ details: { to: "CLT" } }, { startsAt: "2027-04-22T08:05" }), undefined, "no landing time");
});

test("connecting flights: each leg must leave after the last one lands (or leaves, without a landing time)", () => {
  assert.deepEqual(checkLegOrder([{ startsAt: "2027-04-22T06:00", endsAt: "2027-04-22T07:20" }, { startsAt: "2027-04-22T08:00" }]), [undefined, undefined]);
  assert.deepEqual(checkLegOrder([{ startsAt: "2027-04-22T06:00", endsAt: "2027-04-22T07:20" }, { startsAt: "2027-04-22T07:00" }]), [undefined, "Departs before your last flight lands."]);
  assert.deepEqual(checkLegOrder([{ startsAt: "2027-04-22T06:00" }, { startsAt: "2027-04-22T05:00" }]), [undefined, "Departs before your last flight leaves."]);
  assert.deepEqual(checkLegOrder([{ startsAt: "2027-04-22T06:00" }, { startsAt: "" }]), [undefined, undefined], "missing time is checkTravelInput's job");
});

test("connecting flights: cleanDetails keeps a valid connectionId and drops a bad one", () => {
  assert.equal(cleanDetails("flight", { flightNumber: "aa 1", from: "rdu", to: "clt", connectionId: "cx-abc123" }).connectionId, "cx-abc123");
  assert.equal("connectionId" in cleanDetails("flight", { flightNumber: "AA1", from: "RDU", to: "CLT", connectionId: "bad id!" }), false);
  assert.equal("connectionId" in cleanDetails("flight", { flightNumber: "AA1", from: "RDU", to: "CLT" }), false, "single flight saves exactly as before");
});

test("flight number is only tappable on the travel day (departure day, or landing day for an overnight flight)", () => {
  assert.equal(isFlightDay("2027-04-22T06:10", "2027-04-22T08:05", "2027-04-22T00:01"), true);
  assert.equal(isFlightDay("2027-04-22T06:10", "2027-04-22T08:05", "2027-04-21T23:59"), false, "the day before");
  assert.equal(isFlightDay("2027-04-22T06:10", "2027-04-22T08:05", "2027-04-23T09:00"), false, "the day after");
  assert.equal(isFlightDay("2027-04-22T22:30", "2027-04-23T06:15", "2027-04-23T05:00"), true, "red-eye: landing day too");
  assert.equal(isFlightDay("2027-04-22T06:10", undefined, "2027-04-22T12:00"), true);
});

test("itinerary icons: each kind of box gets its icon; Venue plans match their Venue category", () => {
  let travel = addMyItem(empty, { id: "f", kind: "flight", details: { flightNumber: "AA1", from: "RDU", to: "PHX" }, startsAt: "2027-04-22T06:00", joinPolicy: "none" });
  travel = addMyItem(travel, { id: "c", kind: "ride", details: { rideType: "rental", place: "PHX" }, startsAt: "2027-04-22T10:00", endsAt: "2027-04-25T10:00", joinPolicy: "none" });
  travel = addMyItem(travel, { id: "h", kind: "lodging", details: { name: "Villas" }, startsAt: "2027-04-22T15:00", joinPolicy: "none" });
  travel = addMyItem(travel, { id: "bar", kind: "other", details: cleanDetails("other", { name: "Tap House", placeCategory: "bars" }), startsAt: "2027-04-22T20:00", joinPolicy: "none" });
  travel = addMyItem(travel, { id: "old", kind: "other", details: { name: "Spa" }, startsAt: "2027-04-22T21:00", joinPolicy: "none" });
  assert.deepEqual(itineraryFor(travel).map((e) => `${e.id} ${itineraryIcon(e)}`), ["f flight", "c:start car", "h:in lodging", "bar bars", "old other", "c:end car"]);
  assert.equal(itineraryIcon({ kind: "teeTime" }), "golf");
  assert.equal(itineraryIcon({ kind: "other", round: 2 }), "golf", "a round without a tee time yet");
  assert.equal(itineraryIcon({ kind: "dining" }), "dining");
  assert.equal(itineraryIcon({ kind: "other", placeCategory: "golf" }), "golfPlace");
  assert.equal(itineraryIcon({ kind: "other", placeCategory: "coffee" }), "coffee");
  assert.equal(itineraryIcon({ kind: "other", placeCategory: "todo" }), "todo");
  assert.equal(itineraryIcon({ kind: "other", placeCategory: "food" }), "food");
});

test("cleanDetails keeps a real Venue category and drops anything else", () => {
  assert.equal(cleanDetails("other", { name: "Tap House", placeCategory: "bars" }).placeCategory, "bars");
  assert.equal("placeCategory" in cleanDetails("other", { name: "X", placeCategory: "casino" }), false);
  assert.equal("placeCategory" in cleanDetails("other", { name: "X" }), false, "plans without one save as before");
});
