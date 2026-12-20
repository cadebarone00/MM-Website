import { test } from "node:test";
import assert from "node:assert/strict";
import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import { EMPTY_SETUP, parseSetupInput, PIECE_CHOICES, piecesNear, pieceStructure, SetupInputError, tidyLift, tidyRotation, type SetupPiece } from "./tournamentSetup";

const piece = (extra: Record<string, unknown> = {}) => ({ id: "piece-0001", kind: "grandstand", position: [-116.4, 33.8], rotationDeg: 90, lift: 0, ...extra });
const layout = (extra: Record<string, unknown> = {}) => ({ name: "Maroon Masters", theme: "maroonMasters", official: true, show: true, pieces: [piece()], expectedVersion: 0, ...extra });
const refused = (raw: unknown) => assert.throws(() => parseSetupInput(raw), SetupInputError);

test("a good layout is accepted and its numbers are tidied", () => {
  const parsed = parseSetupInput(layout({ name: "  Maroon Masters  ", pieces: [
    piece({ rotationDeg: -90, lift: 9, stand: { type: "pavilion", widthM: 900, rows: 0 } }),
    piece({ id: "piece-0002", kind: "flags", lift: -9.123, lengthM: 500, size: "huge", stand: { type: "suite" } }),
  ] }));
  assert.equal(parsed.name, "Maroon Masters"); assert.equal(parsed.expectedVersion, 0);
  const [stand, flags] = parsed.pieces;
  assert.deepEqual([stand.rotationDeg, stand.lift, stand.stand?.type, stand.stand?.widthM, stand.stand?.rows], [270, 4, "pavilion", 70, 2]);
  assert.deepEqual([flags.lift, flags.lengthM, flags.size, flags.stand], [-4, 60, undefined, undefined]);
});

test("a grandstand sent without settings gets the plain stand", () => {
  assert.equal(parseSetupInput(layout()).pieces[0].stand?.type, "bleacher");
});

test("junk is refused, never stored", () => {
  refused(null); refused([]); refused(layout({ name: "" })); refused(layout({ name: "x".repeat(61) })); refused(layout({ theme: "pga" }));
  refused(layout({ official: "yes" })); refused(layout({ pieces: "none" })); refused(layout({ expectedVersion: -1 })); refused(layout({ expectedVersion: 1.5 }));
  refused(layout({ pieces: [piece({ kind: "rope_line" })] }));
  refused(layout({ pieces: [piece({ position: [NaN, 33.8] })] })); refused(layout({ pieces: [piece({ position: [0, 0] })] })); refused(layout({ pieces: [piece({ position: [-116.4, 133.8] })] }));
  refused(layout({ pieces: [piece({ rotationDeg: "90" })] })); refused(layout({ pieces: [piece({ lift: Infinity })] }));
  refused(layout({ pieces: [piece({ id: "a b" })] })); refused(layout({ pieces: [piece(), piece()] }));
  refused(layout({ pieces: Array.from({ length: 201 }, (_, i) => piece({ id: `piece-${1000 + i}` })) }));
  assert.equal(parseSetupInput(layout({ pieces: Array.from({ length: 200 }, (_, i) => piece({ id: `piece-${1000 + i}` })) })).pieces.length, 200);
});

test("turns stay in 0 to 360 and lifts inside 4 m either way", () => {
  assert.deepEqual([tidyRotation(360), tidyRotation(-15), tidyRotation(725.04), tidyRotation(359.99)], [0, 345, 5, 0]);
  assert.deepEqual([tidyLift(.049), tidyLift(-7), tidyLift(1.234)], [.05, -4, 1.23]);
});

test("only pieces near the hole being looked at are drawn", () => {
  // Hole 1 runs 400 m north. One degree of latitude is about 111,195 m.
  const m = 1 / 111195, at = (north: number, east = 0): SetupPiece => ({ id: `p-${north}-${east}`, kind: "tv_tower", position: [-116.4 + east * m / Math.cos(33.8 * Math.PI / 180), 33.8 + north * m], rotationDeg: 0, lift: 0 });
  const hole = (number: number, features: unknown[]) => ({ number, features });
  const view = { holes: [hole(1, [{ kind: "hole_line", geometry: { type: "LineString", coordinates: [[-116.4, 33.8], [-116.4, 33.8 + 400 * m]] } }]), hole(2, [])] } as unknown as CourseView;
  const pieces = [at(200, 100), at(650), at(900), at(-290), at(200, 310)];
  assert.deepEqual(piecesNear(view, pieces, 1).map((p) => p.id), ["p-200-100", "p-650-0", "p--290-0"]);
  assert.equal(piecesNear(view, pieces, 2).length, 5, "a hole with no line shows everything");
  assert.equal(piecesNear(view, pieces, 9).length, 5);
});

test("a saved piece goes to the renderer as hand-placed", () => {
  const stand = parseSetupInput(layout({ pieces: [piece({ lift: -1.5 })] })).pieces[0], drawn = pieceStructure(stand);
  assert.deepEqual([drawn.id, drawn.type, drawn.placed, drawn.lift, drawn.rotationDeg], ["piece-0001", "grandstand", true, -1.5, 90]);
  assert.equal(drawn.stand, stand.stand);
  assert.equal(pieceStructure({ id: "board-1", kind: "leaderboard", position: [-116.4, 33.8], rotationDeg: 0, lift: 0 }).rows?.length, 3);
});

test("every piece on offer is a valid piece with its own key", () => {
  assert.equal(new Set(PIECE_CHOICES.map((c) => c.key)).size, PIECE_CHOICES.length);
  assert.equal(PIECE_CHOICES.filter((c) => c.make().kind === "grandstand").length, 8);
  const pieces = PIECE_CHOICES.map((c, i) => ({ ...c.make(), id: `choice-${i}`, position: [-116.4, 33.8], rotationDeg: 0, lift: 0 }));
  assert.deepEqual(parseSetupInput(layout({ pieces })).pieces, pieces);
  // Two stands made from one choice never share their settings object.
  assert.notEqual(PIECE_CHOICES[0].make().stand, PIECE_CHOICES[0].make().stand);
  assert.deepEqual([EMPTY_SETUP.version, EMPTY_SETUP.pieces.length], [0, 0]);
});

const SPONSOR_ID = "5b1d7a52-1c7e-4b0a-9f3e-0a1b2c3d4e5f";

test("every new piece starts plain", () => {
  for (const choice of PIECE_CHOICES) assert.equal(choice.make().sponsor, "none", choice.key);
});

test("a piece's sponsor is kept when it is one, and quietly dropped when it isn't", () => {
  const sent = [piece({ sponsor: "both" }), piece({ id: "piece-0002", kind: "leaderboard", sponsor: SPONSOR_ID.toUpperCase() }), piece({ id: "piece-0003", kind: "leaderboard", sponsor: "both" }),
    piece({ id: "piece-0004", kind: "hospitality_tent", sponsor: "Michelob" }), piece({ id: "piece-0005", kind: "tv_tower", sponsor: 7 }), piece({ id: "piece-0006", kind: "tee_backdrop" }),
    piece({ id: "piece-0007", kind: "tee_backdrop", sponsor: "none" })];
  const pieces = parseSetupInput(layout({ pieces: sent })).pieces;
  assert.deepEqual(pieces.map((p) => p.sponsor), ["both", SPONSOR_ID, undefined, undefined, undefined, undefined, "none"]);
  assert.deepEqual(pieces.map((p) => "sponsor" in p), [true, true, false, false, false, false, true]);
});

test("a layout saved before sponsor spots looks the same: old stands keep their logos, simple pieces the layout's name", () => {
  const old = parseSetupInput(layout({ pieces: [piece({ stand: { brand: "balata" } }), piece({ id: "piece-0002", stand: {} }), piece({ id: "piece-0003", kind: "leaderboard" }),
    piece({ id: "piece-0004", kind: "hospitality_tent" }), piece({ id: "piece-0005", kind: "tv_tower" }), piece({ id: "piece-0006", kind: "flags" })] })).pieces;
  assert.deepEqual(old.map((p) => pieceStructure(p, "maroonMasters").sponsor), ["balata", "both", "maroonMasters", "maroonMasters", "none", "none"]);
  assert.deepEqual(old.map((p) => pieceStructure(p, "balata").sponsor), ["balata", "both", "balata", "balata", "none", "none"]);
  // A new plain piece and a sponsored one say so whatever the look.
  assert.equal(pieceStructure({ ...old[2], sponsor: "none" }, "balata").sponsor, "none");
  assert.equal(pieceStructure({ ...old[0], sponsor: SPONSOR_ID }, "balata").sponsor, SPONSOR_ID);
});
