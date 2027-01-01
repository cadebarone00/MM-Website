import assert from "node:assert/strict";
import test from "node:test";
import { BAG_GROUPS, BAG_LIMIT, bagCount, bagFromSaved, bagToSave, clubFromWords, placeLoose, shotClubs, toggleClub, type GolfBag } from "./golfBag";
import { CLUBS } from "./golfGps/shots/flight";

const empty: GolfBag = { picked: [], loose: [], ball: "" };
const all = BAG_GROUPS.flatMap((g) => g.clubs);

test("the list: every club once, no Chipper, and everything but the putter can be hit in GPS scoring", () => {
  assert.equal(new Set(all).size, all.length);
  assert.ok(!(all as string[]).includes("Chipper"));
  assert.deepEqual(all.filter((c) => !(CLUBS as readonly string[]).includes(c)), ["Putter"]);
  assert.deepEqual(CLUBS.filter((c) => !(all as string[]).includes(c)), ["Hybrid"]);
});

test("up to 14 clubs: a 15th is refused, and taking one out makes room", () => {
  const full = all.slice(0, 14).reduce(toggleClub, empty);
  assert.equal(bagCount(full), BAG_LIMIT);
  assert.equal(toggleClub(full, all[14]), full);
  assert.equal(bagCount(toggleClub(toggleClub(full, all[0]), all[14])), 14);
});

test("saving and opening gives the same bag, always 14 lines", () => {
  const bag = { ...["Putter", "7 Iron", "Driver", "56°"].reduce((b, c) => toggleClub(b, c as (typeof all)[number]), empty), ball: "Pro V1" };
  bag.picked[1].model = "TaylorMade P790";
  const lines = bagToSave(bag);
  assert.equal(lines.length, 14);
  assert.deepEqual(lines.slice(0, 5), ["Driver", "7 Iron: TaylorMade P790", "56°", "Putter", ""]);
  assert.deepEqual(bagFromSaved(lines, "Pro V1"), bag);
});

test("words people typed before the list: matched only when clear", () => {
  const cases: [string, string | null][] = [
    ["Stealth 2 driver", "Driver"], ["TM mini driver", "Mini Driver"], ["3-wood", "3 Wood"], ["Ping G430 3H", "3 Hybrid"], ["Callaway 7i", "7 Iron"],
    ["2 driving iron", "Driving Iron"], ["Vokey SW 56°", "56°"], ["60 degree", "60°"], ["pitching wedge", "PW"], ["Odyssey putter", "Putter"],
    ["5-PW irons", null], ["4 iron and 5 iron", null], ["Scotty Cameron", null], ["hybrid", null], ["55°", null], ["chipper", null],
  ];
  for (const [text, club] of cases) assert.equal(clubFromWords(text), club, text);
});

test("nothing typed is lost: words are kept beside the club, the rest stays to be sorted", () => {
  const bag = bagFromSaved(["Stealth 2 driver", "Scotty Cameron", "driver", "PW", ""], "");
  assert.deepEqual(bag.picked, [{ club: "Driver", model: "Stealth 2 driver" }, { club: "PW", model: "" }]);
  assert.deepEqual(bag.loose, ["Scotty Cameron", "driver"]);
  assert.deepEqual(bagFromSaved(bagToSave(bag)), bag);
  const placed = placeLoose(bag, 0, "Putter");
  assert.deepEqual([placed.loose, placed.picked.at(-1)], [["driver"], { club: "Putter", model: "Scotty Cameron" }]);
});

test("Select Club: my clubs longest to shortest without the putter; nothing picked = the usual list", () => {
  assert.deepEqual(shotClubs(bagFromSaved(["Putter", "56°", "Driver", "7 Iron"])), ["Driver", "7 Iron", "56°"]);
  assert.equal(shotClubs(bagFromSaved(["Putter", "Scotty Cameron"])), null);
  assert.equal(shotClubs(empty), null);
});
