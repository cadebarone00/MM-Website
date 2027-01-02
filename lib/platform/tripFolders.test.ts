import { test } from "node:test";
import assert from "node:assert/strict";
import { archiveBoxes, archiveEditions, canSetEditionName, frontEdition, groupFolders, tripsPageFolders } from "./tripFolders.ts";
import type { GolfTripSummary } from "./golfTripCreate.ts";

const trip = (id: string, startDate: string, endDate: string, extra: Partial<GolfTripSummary> = {}): GolfTripSummary => ({
  id, name: id, destination: "", startDate, endDate, status: "planning", expectedTravelerCount: null, memberCount: 2, role: "member",
  folderId: "mm", folderName: "The Maroon Masters", editionName: startDate.slice(0, 4), folderOrganizer: false, retiredAt: null, ...extra,
});
const y24 = trip("2024", "2024-03-01", "2024-03-03");
const y26 = trip("2026", "2026-03-01", "2026-03-03");
const y27 = trip("2027", "2027-01-06", "2027-01-09");
const y28 = trip("2028", "2028-01-05", "2028-01-08");
const today = "2027-01-07";

test("front edition: live beats finished", () => assert.equal(frontEdition([y24, y26, y27], today)?.id, "2027"));
test("front edition: live beats upcoming", () => assert.equal(frontEdition([y24, y26, y27, y28], today)?.id, "2027"));
test("front edition: once 2027 is over the next edition takes the front", () => assert.equal(frontEdition([y24, y26, y27, y28], "2027-02-01")?.id, "2028"));
test("front edition: with nothing coming up the latest Final stays in front", () => assert.equal(frontEdition([y24, y26], today)?.id, "2026"));
test("front edition: a retired edition is never in front", () =>
  assert.equal(frontEdition([y26, { ...y27, retiredAt: "2027-01-07T00:00:00Z" }], today)?.id, "2026"));
test("front edition: every edition retired = no front", () =>
  assert.equal(frontEdition([{ ...y26, retiredAt: "x" }], today), null));
test("front edition: two live = the latest start; two upcoming = the soonest", () => {
  const a = trip("a", "2027-01-01", "2027-01-10"), b = trip("b", "2027-01-05", "2027-01-08");
  assert.equal(frontEdition([a, b], today)?.id, "b");
  const c = trip("c", "2027-06-01", "2027-06-02"), d = trip("d", "2027-03-01", "2027-03-02");
  assert.equal(frontEdition([c, d], today)?.id, "d");
});

test("folders: editions group by folder, newest first; the folder carries its name and organizer flag", () => {
  const folders = groupFolders([y24, y27, y26, trip("v", "2025-05-01", "2025-05-02", { folderId: "vegas", folderName: "Vegas", folderOrganizer: true })], today);
  const mm = folders.find((f) => f.folderId === "mm")!;
  assert.deepEqual(mm.editions.map((e) => e.id), ["2027", "2026", "2024"]);
  assert.equal(mm.front?.id, "2027");
  assert.equal(mm.folderName, "The Maroon Masters");
  assert.equal(folders.find((f) => f.folderId === "vegas")!.folderOrganizer, true);
  assert.equal(folders[0].folderId, "mm", "live folders first");
});

test("folders: a trip from an older server (no folderId) is its own folder", () => {
  const old = trip("solo", "2025-01-01", "2025-01-02", { folderId: undefined, folderName: undefined });
  const [f] = groupFolders([old], today);
  assert.equal(f.folderId, "solo");
  assert.equal(f.folderName, "solo");
});

test("folders: the Trips page drops a folder whose editions are all retired", () => {
  const folders = groupFolders([{ ...y26, retiredAt: "x" }, trip("v", "2027-01-01", "2027-01-02", { folderId: "vegas" })], today);
  assert.deepEqual(tripsPageFolders(folders).map((f) => f.folderId), ["vegas"]);
});

test("folders: a trip that finished before trip folders came in stays in the Archive, off the Trips page", () => {
  // Owner 2026-12-23: Maroon Masters 2024 + 2026 and old one-off trips go back to the Archive only.
  const folders = groupFolders([y24, trip("v", "2025-05-01", "2025-05-02", { folderId: "vegas" }), trip("cut", "2026-12-23", "2026-12-23", { folderId: "cut" })], today);
  assert.deepEqual(tripsPageFolders(folders).map((f) => f.folderId), ["cut"], "finished on 2026-12-23 or later stays");
});

test("card: live or upcoming wears the edition; once Final the card is just the folder name", async () => {
  const { cardEditionName } = await import("./tripFolders.ts");
  assert.equal(cardEditionName(y27, today), "2027", "live");
  assert.equal(cardEditionName(y28, today), "2028", "upcoming");
  assert.equal(cardEditionName(y27, "2027-02-01"), null, "2027 is Final: The Maroon Masters");
});

test("archive: finished and retired editions, newest first; never a live one", () => {
  const retiredUpcoming = { ...y28, retiredAt: "x" };
  assert.deepEqual(archiveEditions([y24, y26, y27, retiredUpcoming], today).map((e) => e.id), ["2028", "2026", "2024"]);
});

test("card title: the edition follows the folder name, unless the name already says it", async () => {
  const { folderCardTitle } = await import("./tripFolders.ts");
  assert.equal(folderCardTitle("The Maroon Masters", "2027"), "The Maroon Masters 2027");
  assert.equal(folderCardTitle("Maroon Masters 2027", "2027"), "Maroon Masters 2027");
  assert.equal(folderCardTitle("Vegas", null), "Vegas");
  assert.equal(folderCardTitle("Vegas", "   "), "Vegas");
});

test("records: series follow folders, not names; only started editions; most editions first", async () => {
  const { recordSeries } = await import("./tripFolders.ts");
  const bama = trip("bama", "2025-03-01", "2025-03-03", { name: "Bama Boys", folderId: "f1", folderName: "The Boys" });
  const myrtle = trip("myrtle", "2026-03-01", "2026-03-03", { name: "Myrtle Run", folderId: "f1", folderName: "The Boys" });
  const vegasA = trip("va", "2024-01-01", "2024-01-02", { name: "Vegas", folderId: "f2", folderName: "Vegas" });
  const vegasB = trip("vb", "2026-01-01", "2026-01-02", { name: "Vegas", folderId: "f3", folderName: "Vegas" });
  const later = trip("later", "2099-01-01", "2099-01-02", { folderId: "f1", folderName: "The Boys" });
  const series = recordSeries([bama, myrtle, vegasA, vegasB, later], today);
  assert.deepEqual(series.map((s) => s.key), ["f1", "f3", "f2"]);
  assert.equal(series[0].name, "The Boys");
  assert.deepEqual(series[0].trips.map((t) => t.id), ["myrtle", "bama"], "an edition that hasn't started is left out");
});

test("add a past trip: only my finished or retired trips that are not already in this folder", async () => {
  const { canAddList } = await import("./tripFolders.ts");
  const mine = [
    trip("in", "2024-03-01", "2024-03-03", { folderId: "mm" }),
    trip("done", "2025-03-01", "2025-03-03", { folderId: "x" }),
    trip("gone", "2028-01-01", "2028-01-02", { folderId: "y", retiredAt: "x" }),
    trip("soon", "2028-05-01", "2028-05-02", { folderId: "z" }),
    trip("now", "2027-01-06", "2027-01-09", { folderId: "w" }),
  ];
  assert.deepEqual(canAddList(mine, "mm", today).map((t) => t.id), ["gone", "done"]);
});

test("archive boxes: newest first, Current on the front edition, Deleted on a retired one", () => {
  const boxes = archiveBoxes([y24, y27, { ...y26, retiredAt: "x" }], today);
  assert.deepEqual(boxes.map((b) => b.id), ["2027", "2026", "2024"]);
  assert.deepEqual(boxes.map((b) => b.current), [true, false, false]);
  assert.deepEqual(boxes.map((b) => b.deleted), [false, true, false]);
});
test("archive boxes: title = edition name, else the start year; place and dates for the small lines", () => {
  const [box] = archiveBoxes([{ ...y27, editionName: null, destination: "Palm Springs, CA" }], today);
  assert.equal(box.title, "2027");
  assert.equal(box.place, "Palm Springs, CA");
  assert.equal(box.dates, "Jan 6 – 9, 2027");
  assert.equal(archiveBoxes([{ ...y27, editionName: "  Year Three " }], today)[0].title, "Year Three");
  assert.equal(archiveBoxes([y27], today)[0].place, "");
});
test("archive boxes: a brand-new trip is one box, and it is Current", () => {
  const boxes = archiveBoxes([y28], today);
  assert.equal(boxes.length, 1);
  assert.equal(boxes[0].current, true);
});
test("edition name: only the trip's own organizer may set it (set_trip_edition_name), not a co-organizer", () => {
  assert.equal(canSetEditionName({ isOrganizer: true, isOwner: true }), true);
  assert.equal(canSetEditionName({ isOrganizer: true, isOwner: false }), true, "a co-organizer too (owner 2027-01-02)");
  assert.equal(canSetEditionName({ isOrganizer: false, isOwner: false }), false);
  assert.equal(canSetEditionName({ isOrganizer: true }), true);
});
