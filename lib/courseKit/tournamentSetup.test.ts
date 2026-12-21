import { test } from "node:test";
import assert from "node:assert/strict";
import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import { holeMarks, markedLine, EMPTY_SETUP, outsideBoundary, parseSetupInput, PIECE_CHOICES, piecesNear, pieceStructure, SetupInputError, suggestView, tidyLift, tidyRotation, viewTargets, type SetupPiece } from "./tournamentSetup";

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
  assert.equal(PIECE_CHOICES.filter((c) => c.make().kind === "grandstand").length, 12);
  const pieces = PIECE_CHOICES.map((c, i) => ({ ...c.make(), id: `choice-${i}`, position: [-116.4, 33.8], rotationDeg: 0, lift: 0 }));
  assert.deepEqual(parseSetupInput(layout({ pieces })).pieces, pieces);
  // Two stands made from one choice never share their settings object.
  assert.notEqual(PIECE_CHOICES[0].make().stand, PIECE_CHOICES[0].make().stand);
  assert.deepEqual([EMPTY_SETUP.version, EMPTY_SETUP.pieces.length], [0, 0]);
});

test("views: a grandstand keeps tidy views, sorted by hole", () => {
  const parsed = parseSetupInput(layout({ pieces: [piece({ views: [{ hole: 3, lookAt: "tee" }, { hole: 2, lookAt: "green" }] })] }), 18);
  assert.deepEqual(parsed.pieces[0].views, [{ hole: 2, lookAt: "green" }, { hole: 3, lookAt: "tee" }]);
});
test("views: a layout saved before views existed still loads, and an empty list is dropped", () => {
  assert.equal(parseSetupInput(layout()).pieces[0].views, undefined);
  assert.equal(parseSetupInput(layout({ pieces: [piece({ views: [] })] })).pieces[0].views, undefined);
});
test("views: bad ones are refused", () => {
  const withViews = (views: unknown) => layout({ pieces: [piece({ views })] });
  refused(withViews("x"));
  refused(withViews([{ hole: 0, lookAt: "tee" }]));
  refused(withViews([{ hole: 2.5, lookAt: "tee" }]));
  refused(withViews([{ hole: 2, lookAt: "pond" }]));
  refused(withViews([{ hole: 2, lookAt: "tee" }, { hole: 2, lookAt: "green" }]));
  assert.throws(() => parseSetupInput(withViews([{ hole: 19, lookAt: "tee" }]), 18), SetupInputError);
  assert.doesNotThrow(() => parseSetupInput(withViews([{ hole: 19, lookAt: "tee" }])));   // no count given: up to 36
  refused(withViews([{ hole: 37, lookAt: "tee" }]));
});
test("views: only grandstands carry them", () => {
  const tent = { id: "piece-0002", kind: "hospitality_tent", position: [-116.4, 33.8], rotationDeg: 0, lift: 0, views: [{ hole: 2, lookAt: "green" }] };
  assert.equal(parseSetupInput(layout({ pieces: [tent] })).pieces[0].views, undefined);
});
test("suggestView picks the nearest tee or green, and nothing when no hole has a line", () => {
  const ends = [{ hole: 2, tee: [-116.40, 33.80] as [number, number], green: [-116.40, 33.803] as [number, number] },
                { hole: 3, tee: [-116.4003, 33.8032] as [number, number], green: [-116.40, 33.806] as [number, number] }];
  assert.deepEqual(suggestView(ends, [-116.4001, 33.8030])?.view, { hole: 2, lookAt: "green" });
  assert.deepEqual(suggestView(ends, [-116.4003, 33.8033])?.view, { hole: 3, lookAt: "tee" });
  assert.equal(suggestView([], [-116.4, 33.8]), null);
});

const line = (coordinates: number[][]) => ({ kind: "hole_line", geometry: { type: "LineString", coordinates } });
const boundary = (coordinates: number[][][]) => ({ id: "b1", kind: "course_boundary", geometry: { type: "Polygon", coordinates } });
const viewOf = (holes: { number: number; features: unknown[] }[]) => ({ holes } as unknown as CourseView);

test("viewTargets lists each hole's tee and green, leaving out holes with no usable line", () => {
  const view = viewOf([
    { number: 1, features: [line([[-116.4, 33.8], [-116.4, 33.801], [-116.4, 33.802]])] },
    { number: 2, features: [] },
    { number: 3, features: [line([[-116.4, 33.8]])] },
  ]);
  assert.deepEqual(viewTargets(view), [{ hole: 1, tee: [-116.4, 33.8], green: [-116.4, 33.802] }]);
});
test("outsideBoundary is true only when the course has a boundary and the spot is outside all of them", () => {
  const ring = [[-116.41, 33.79], [-116.39, 33.79], [-116.39, 33.81], [-116.41, 33.81], [-116.41, 33.79]];
  const withBoundary = viewOf([{ number: 1, features: [boundary([ring])] }]);
  assert.equal(outsideBoundary(viewOf([{ number: 1, features: [] }]), [-116.2, 33.5]), false);
  assert.equal(outsideBoundary(withBoundary, [-116.4, 33.8]), false);
  assert.equal(outsideBoundary(withBoundary, [-116.3, 33.8]), true);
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

test("walking people: a crowd area and a walkway are saved with their points, tidied, and sit at their middle", () => {
  const area = { id: "area-0001", kind: "crowd_area", position: [0.5, 0.5], rotationDeg: 77, lift: 2, people: 999, path: [[-116.4, 33.8], [-116.399, 33.8], [-116.399, 33.801]] };
  const walk = { id: "walk-0001", kind: "walkway", position: [-116.4, 33.8], rotationDeg: 0, lift: 0, widthM: 99, path: [[-116.4, 33.8], [-116.4, 33.802]] };
  const [a, w] = parseSetupInput(layout({ pieces: [area, walk] })).pieces;
  assert.deepEqual([a.people, a.rotationDeg, a.lift, a.widthM, a.path?.length], [150, 0, 0, undefined, 3]);
  assert.ok(Math.abs(a.position[0] + 116.39933) < 1e-4 && Math.abs(a.position[1] - 33.80033) < 1e-4, "an area sits at the middle of its points");
  assert.deepEqual([w.people, Number(w.widthM?.toFixed(3)), "sponsor" in w], [30, 4.572, false]);
  assert.deepEqual(pieceStructure(w).path, walk.path);
  assert.equal(pieceStructure(a).people, 150);
  refused(layout({ pieces: [{ ...area, path: [[-116.4, 33.8], [-116.399, 33.8]] }] }));   // a shape needs three points
  refused(layout({ pieces: [{ ...walk, path: [[-116.4, 33.8]] }] }));                      // a line needs two
  refused(layout({ pieces: [{ ...walk, path: [[-116.4, 33.8], [999, 33.8]] }] }));
  refused(layout({ pieces: [{ ...walk, path: "x" }] }));
});

test("a grandstand that watches hole 1, 16, 17 or 18 is always full; any other is not", () => {
  const full = parseSetupInput(layout({ pieces: [piece({ views: [{ hole: 3, lookAt: "tee" }, { hole: 17, lookAt: "green" }] })] })).pieces[0];
  const other = parseSetupInput(layout({ pieces: [piece({ views: [{ hole: 9, lookAt: "green" }] })] })).pieces[0];
  assert.equal(pieceStructure(full).fullAlways, true);
  assert.equal(pieceStructure(other).fullAlways, undefined);
  assert.equal(pieceStructure(parseSetupInput(layout()).pieces[0]).fullAlways, undefined);
});

test("a walkway's crossings are saved as tidy part numbers, and only on a walkway", () => {
  const walk = { id: "walk-0002", kind: "walkway", position: [-116.4, 33.8], rotationDeg: 0, lift: 0, crossings: [1, 1, 7, 0], path: [[-116.4, 33.8], [-116.4, 33.801], [-116.4, 33.802]] };
  const w = parseSetupInput(layout({ pieces: [walk] })).pieces[0];
  assert.deepEqual(w.crossings, [0, 1]);
  assert.deepEqual(pieceStructure(w).crossings, [0, 1]);
  assert.equal("crossings" in parseSetupInput(layout({ pieces: [{ ...walk, crossings: [] }] })).pieces[0], false);
});

test("tee and pin spots: one of each a hole (a later one replaces an earlier one), on a real hole, and they bend the hole's line", () => {
  const mark = (id: string, kind: string, hole: unknown, lng: number) => ({ id, kind, hole, position: [lng, 33.8], rotationDeg: 0, lift: 0 });
  const saved = parseSetupInput(layout({ pieces: [mark("tee-000001", "tee_spot", 7, -116.401), mark("pin-000001", "pin_spot", 7, -116.402), mark("pin-000002", "pin_spot", 7, -116.403), mark("pin-000003", "pin_spot", 8, -116.404)] }), 18).pieces;
  assert.deepEqual(saved.map((p) => p.id), ["tee-000001", "pin-000002", "pin-000003"]);
  assert.deepEqual(holeMarks(saved, 7), { tee: [-116.401, 33.8], pin: [-116.403, 33.8] });
  assert.deepEqual(holeMarks(saved, 9), {});
  assert.equal(pieceStructure(saved[1]).hole, 7);
  refused(layout({ pieces: [mark("pin-000004", "pin_spot", 0, -116.4)] }));
  refused(layout({ pieces: [mark("pin-000005", "pin_spot", "7", -116.4)] }));
  assert.throws(() => parseSetupInput(layout({ pieces: [mark("tee-000002", "tee_spot", 19, -116.4)] }), 18), SetupInputError);
  const line: [number, number][] = [[-116.4, 33.8], [-116.4, 33.801], [-116.4, 33.802]];
  assert.deepEqual(markedLine(line, holeMarks(saved, 7)), [[-116.401, 33.8], [-116.4, 33.801], [-116.403, 33.8]]);
  assert.deepEqual(markedLine(line, {}), line);
});
