import { importedRound, type ImportRoundInput } from "@/lib/platform/importRound";
import { personalRound, type PersonalRoundSetup, type ScoringCourse } from "@/lib/platform/personalRound";
import type { ScoredCard, ShotResult } from "@/lib/platform/playerRounds";
import { attestCheck, attestPartner, attestProblem } from "@/lib/platform/playAttest";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { attestPairs, tourneyCardRows, tourneyScorekeeperSeat, type CodeTournament } from "@/lib/platform/codeTournaments";
import type { CourseMapFeature, Position } from "@/lib/platform/golfGps/courseMap/features";
import type { GpsScoringCourse } from "@/lib/platform/golfGps/courseMap/gpsScoringCourse";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { HOLE as FIXTURE_HOLE, at, rect } from "@/lib/platform/golfGps/shots/fixtures";
import { defaultMarkerSpots, parseMarkerInput, type HoleMarker } from "@/lib/platform/golfGps/shots/markers";
import type { HoleShots, Shot } from "@/lib/platform/golfGps/shots/model";
import { parseHoleShots } from "@/lib/platform/golfGps/shots/parse";
import { roundShots, shotMap } from "@/lib/platform/shotMapApi";
import { MOCK_PALS, palHole } from "./mockPals.ts";

/**
 * Scoring simulators (project_specs.md "Scoring simulators: Import Round + Play", 2026-12-06): a pretend server INSIDE
 * the app for saving a round. While the Import Round or Play simulator is open, the save calls are answered here with the
 * same rules the real server uses (importedRound / personalRound), so the real final card shows and nothing is saved.
 * "Save = Fails" answers with the real server's error instead. Every other call still goes to the real server.
 *
 * Attesting (Phase 3, owner 2026-12-07): the Play simulator can also run a pretend round with friends (SIM_ROUND_ID),
 * so the REAL live round screen shows two-across scoring, red Card holes and the Submit rule. The pretend partner's own
 * scores are filled in; their copy of mine follows what I enter — exactly, or one hole off (`partnerOffHole`).
 */
type Reply = { status: number; text: string };
type SimShared = { round: SharedRound; me: string; partnerOffHole: number | null };
let sim: { saveFails: boolean; noSignal?: boolean } | null = null;
let shared: SimShared | null = null;

export const SIM_ROUND_ID = "sim-round";
/** `noSignal` (SIM → Save: No signal): a score sent to the pretend round with friends never gets an answer, like a dead zone. */
export function startMockScoring(options: { saveFails: boolean; noSignal?: boolean }): void { sim = { ...options }; }
export function stopMockScoring(): void { sim = null; shared = null; gps = null; tourney = null; }
/** The Play simulator's pretend round with friends (null = none). `me` = my profile id in it. */
export function startMockSharedRound(round: SharedRound | null, me: string, partnerOffHole: number | null): void {
  shared = round ? { round: structuredClone(round), me, partnerOffHole } : null;
}
/** The partner hasn't written my scores down yet (SIM → Partner's copy: Not in yet): every hole of mine stays grey. */
export const PARTNER_NOT_IN = -1;
/** SIM → Partner's copy: Matches (null), one hole off, or PARTNER_NOT_IN. Re-copies what I've entered so far. */
export function setMockPartnerOff(hole: number | null): void {
  if (!shared) return;
  shared.partnerOffHole = hole;
  for (const h of shared.round.holes.filter((x) => x.profileId === shared!.me && x.strokes !== null)) copyMine(h.hole, h.strokes);
}

const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });

/**
 * The Tourney simulator's pretend tournament (owner 2026-12-30, Part 5b): the REAL Tourney scoring screen runs against
 * it. The player who attests me writes down what I enter (exactly, one hole off, or not at all: `partnerOffHole`, as in
 * the Play simulator); the player I keep score for already has their own card in.
 */
export const SIM_TOURNEY_ID = "sim-tourney";
let tourney: { t: CodeTournament; me: string; partnerOffHole: number | null } | null = null;
export function startMockTourney(t: CodeTournament | null, me: string, partnerOffHole: number | null): void {
  tourney = t ? { t: structuredClone(t), me, partnerOffHole } : null;
}
/** The pretend tournament as it stands (what a reload gives the screen). */
export const mockTourney = (): CodeTournament | null => (tourney ? structuredClone(tourney.t) : null);
/** SIM → Partner's copy. Re-copies what I've entered so far. */
export function setMockTourneyPartnerOff(hole: number | null): void {
  if (!tourney) return;
  tourney.partnerOffHole = hole;
  for (const h of tourney.t.holes.filter((x) => x.profileId === tourney!.me)) tourneyCopyMine(h.round, h.hole, h.strokes);
}
function tourneyCopyMine(round: number, hole: number, strokes: number | null) {
  if (!tourney) return;
  const attester = attestPairs(tourney.t, round).attesterOf(tourney.me);
  if (!attester) return;
  const list = (tourney.t.attests ??= []).filter((a) => !(a.attester === attester && a.player === tourney!.me && a.round === round && a.hole === hole));
  if (strokes !== null && tourney.partnerOffHole !== PARTNER_NOT_IN) list.push({ attester, player: tourney.me, round, hole, strokes: strokes + (hole === tourney.partnerOffHole ? 1 : 0) });
  tourney.t.attests = list;
}
function tourneyReply(method: string, body: unknown): Reply {
  const s = tourney!;
  if (method === "GET") return json(200, { ok: true, tournament: s.t });
  const b = (body ?? {}) as { action?: string; round?: number; hole?: number; strokes?: number | null; player?: string };
  const round = b.round ?? 1, hole = b.hole ?? 0;
  if (s.t.cards.some((c) => c.profileId === s.me && c.round === round) && b.action === "strokes") return json(400, { ok: false, code: "refused", message: "Your card is submitted." });
  switch (b.action) {
    case "strokes":
      s.t.holes = s.t.holes.filter((h) => !(h.profileId === s.me && h.round === round && h.hole === hole));
      if (b.strokes != null) s.t.holes.push({ profileId: s.me, round, hole, strokes: b.strokes });
      tourneyCopyMine(round, hole, b.strokes ?? null);
      break;
    case "attest":
      s.t.attests = (s.t.attests ?? []).filter((a) => !(a.attester === s.me && a.player === b.player && a.round === round && a.hole === hole));
      if (b.strokes != null && b.player) s.t.attests.push({ attester: s.me, player: b.player, round, hole, strokes: b.strokes });
      break;
    // Scorekeeper round: the scorekeeper writes anyone in their group and submits for everyone.
    case "keeperStrokes": {
      if (!tourneyScorekeeperSeat(s.t, s.me, round)?.iKeep || !b.player) return json(400, { ok: false, code: "refused", message: "Only your group's scorekeeper can enter scores." });
      s.t.holes = s.t.holes.filter((h) => !(h.profileId === b.player && h.round === round && h.hole === hole));
      if (b.strokes != null) s.t.holes.push({ profileId: b.player, round, hole, strokes: b.strokes });
      break;
    }
    case "submitGroup": {
      const seat = tourneyScorekeeperSeat(s.t, s.me, round);
      if (!seat?.iKeep) return json(400, { ok: false, code: "refused", message: "Only your group's scorekeeper can submit the round." });
      const count = s.t.rounds.find((r) => r.number === round)?.setup.course.par.length ?? 18;
      const missing = seat.players.flatMap((id) => {
        const holes = Array.from({ length: count }, (_, i) => i + 1).filter((h) => !s.t.holes.some((x) => x.profileId === id && x.round === round && x.hole === h));
        return holes.length ? [{ profileId: id, holes }] : [];
      });
      if (missing.length) return json(200, { ok: true, result: { status: "rejected", reason: "incomplete", missing } });
      for (const id of seat.players) if (!s.t.cards.some((c) => c.profileId === id && c.round === round)) s.t.cards.push({ profileId: id, round, submittedAt: new Date().toISOString() });
      return json(200, { ok: true, result: { status: "submitted", players: seat.players.length } });
    }
    case "submit":
      if (!tourneyCardRows(s.t, s.me, round).own.done) return json(400, { ok: false, code: "refused", message: "Your attester's scores don't match yours yet." });
      s.t.cards.push({ profileId: s.me, round, submittedAt: new Date().toISOString() });
      break;
    default: return json(400, { ok: false, code: "bad_request" });
  }
  return json(200, { ok: true });
}
const SIM_ME = "simulator-me";

/** The pretend partner writes down my score (or one more on the "off" hole). */
function copyMine(hole: number, strokes: number | null) {
  if (!shared) return;
  const partner = attestPartner(shared.round.setup, shared.me);
  if (!partner) return;
  const list = shared.round.attestHoles ??= [];
  const value = strokes === null || shared.partnerOffHole === PARTNER_NOT_IN ? null : strokes + (hole === shared.partnerOffHole ? 1 : 0);
  const at = list.findIndex((a) => a.attesterId === partner && a.playerId === shared!.me && a.hole === hole);
  if (at >= 0) list[at] = { ...list[at], strokes: value }; else list.push({ attesterId: partner, playerId: shared.me, hole, strokes: value });
}

function sharedReply(method: string, body: unknown): Reply {
  const s = shared!;
  if (method === "GET") return json(200, { ok: true, round: s.round, me: s.me, inviteCode: null, photos: {} });
  const b = (body ?? {}) as { action?: string; player?: string; hole?: number; strokes?: number | null; putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null };
  const hole = typeof b.hole === "number" ? b.hole : 0;
  const upsert = (part: Partial<SharedRound["holes"][number]>) => {
    const at = s.round.holes.findIndex((h) => h.profileId === s.me && h.hole === hole);
    if (at >= 0) s.round.holes[at] = { ...s.round.holes[at], ...part }; else s.round.holes.push({ profileId: s.me, hole, strokes: null, ...part });
  };
  switch (b.action) {
    case "strokes": upsert({ strokes: b.strokes ?? null }); copyMine(hole, b.strokes ?? null); break;
    case "stats": upsert({ putts: b.putts ?? null, fairway: b.fairway ?? null, green: b.green ?? null }); break;
    case "attest": {
      const list = s.round.attestHoles ??= [];
      const at = list.findIndex((a) => a.attesterId === s.me && a.playerId === b.player && a.hole === hole);
      if (at >= 0) list[at] = { ...list[at], strokes: b.strokes ?? null }; else list.push({ attesterId: s.me, playerId: b.player ?? "", hole, strokes: b.strokes ?? null });
      break;
    }
    case "end": case "finish": s.round.status = "ended"; break;
    default: break; // picks, invites, setup changes…: accepted, nothing to keep
  }
  return json(200, { ok: true });
}

// ---- GPS Scoring simulator (GPS scoring plan 3, Task 9) ----
// A pretend GPS-ready course and the round's tees, pins and shots, answered with the real routes' JSON shapes
// (app/api/courses/[ref]/gps-scoring, lib/platform/roundMarkersApi.ts, lib/platform/roundShotsApi.ts).
type SimGps = { roundId: string; course: GpsScoringCourse; me: string; signal: boolean; courseReady: boolean; markers: HoleMarker[]; holes: HoleShots[]; /** The course's 3D folder (null = none). */ folder: string | null };
let gps: SimGps | null = null;

/** Yards east between one sample hole and the next (the fixture hole is about 120 yards wide with its extra shapes). */
const HOLE_SPACING_YARDS = 200;
/** How far sample hole `hole` sits from the fixture hole, in degrees. */
function holeShift(hole: number): { lat: number; lng: number } {
  const moved = at(0, (hole - 1) * HOLE_SPACING_YARDS), origin = at(0, 0);
  return { lat: moved.lat - origin.lat, lng: moved.lng - origin.lng };
}
/** The point `north` yards north and `east` yards east of sample hole `hole`'s tee (the fixture's `at`, moved over). */
export function sampleGpsPoint(hole: number, north: number, east: number): GolfCoordinate {
  const p = at(north, east), d = holeShift(hole);
  return { lat: p.lat + d.lat, lng: p.lng + d.lng };
}
type Coords = Position | Coords[];
const shiftCoords = (c: Coords, d: { lat: number; lng: number }): Coords =>
  typeof c[0] === "number" ? [(c as Position)[0] + d.lng, (c as Position)[1] + d.lat] : (c as Coords[]).map((x) => shiftCoords(x, d));

/** The fixture hole plus a red penalty area (left, in the trees) and an out-of-bounds strip (right, past the water). */
const SAMPLE_HOLE: CourseMapFeature[] = [
  ...FIXTURE_HOLE,
  { ...rect("penalty_area", 250, 270, -45, -25), penaltyColor: "red" },
  rect("out_of_bounds", -20, 380, 60, 80),
];

/** The GPS Scoring simulator's course: 18 holes, each the fixture hole moved further east, with the round's pars. */
export function sampleGpsCourse(ref: string, par: number[]): GpsScoringCourse {
  const holes = Array.from({ length: 18 }, (_, i) => {
    const number = i + 1, d = holeShift(number);
    const features = SAMPLE_HOLE.map((f): CourseMapFeature => ({
      ...f, id: `${f.id}-${number}`, holes: [number],
      geometry: { ...f.geometry, coordinates: shiftCoords(f.geometry.coordinates as Coords, d) } as CourseMapFeature["geometry"],
    }));
    return { number, par: par[i] ?? 4, features };
  });
  return { ref, name: "Simulator GPS Links", version: "sim-1", holes };
}

/** My own tee and pin on every hole, at the middle of its tee box and of its green (SIM → Tee and pin saved). */
export function sampleGpsMarkers(course: GpsScoringCourse, me: string): HoleMarker[] {
  return course.holes.flatMap((hole) => {
    const spots = defaultMarkerSpots(hole.features);
    return (["tee", "pin"] as const).flatMap((kind) => {
      const point = spots[kind];
      return point ? [{ id: `sim-${hole.number}-${kind}`, hole: hole.number, kind, point, shared: false, setBy: { profileId: me, name: "You" }, setAt: "2026-12-19T15:00:00.000Z", revision: 1 }] : [];
    });
  });
}

export type SampleGpsDraft = "on_green" | "penalty" | "rundown" | "picked_up";
/**
 * A hole being played, as the phone keeps it (gpsScoringStore drafts), that opens straight into a SIM state:
 * on the green (putting), one shot short of a Penalty Area (the next drag into the water asks it; the Penalty button
 * asks Penalty about the fairway shot already there), the rundown of a
 * holed 4, or picked up (the rundown asks for a score).
 */
export function sampleGpsDraft(hole: number, state: SampleGpsDraft): HoleShots {
  const p = (north: number, east: number) => sampleGpsPoint(hole, north, east);
  const pin = p(350, 0);
  const drive: Shot = { end: p(230, 0), lie: "fairway" };
  const onGreen: Shot = { end: p(348, 4), lie: "green" };
  const base = { hole, tee: p(0, 0), pin };
  switch (state) {
    case "on_green": return { ...base, shots: [drive, onGreen], ending: null };
    case "penalty": return { ...base, shots: [{ end: p(170, 0), lie: "fairway" }], ending: null };
    case "rundown": return { ...base, shots: [drive, onGreen, { end: p(352, -3), lie: "green" }, { end: pin, lie: "green", holed: true }], ending: "holed" };
    case "picked_up": return { ...base, shots: [drive, { end: p(320, 30), lie: "rough" }], ending: "picked_up" };
  }
}

/**
 * SIM → Course = a real course (owner 2026-12-19): the real server's GPS course download, used only when it is a
 * 200 { ok: true, course } for that ref with holes that each have a number, a par and shapes. null = couldn't load it.
 */
export function downloadedGpsCourse(ref: string, reply: { status: number; body: unknown }): GpsScoringCourse | null {
  if (reply.status !== 200 || typeof reply.body !== "object" || reply.body === null) return null;
  const { ok, course } = reply.body as { ok?: unknown; course?: unknown };
  if (ok !== true || typeof course !== "object" || course === null) return null;
  const c = course as Partial<GpsScoringCourse>;
  if (c.ref !== ref || typeof c.name !== "string" || typeof c.version !== "string" || !Array.isArray(c.holes) || c.holes.length === 0) return null;
  const holeOk = (h: unknown) => typeof h === "object" && h !== null && Number.isInteger((h as { number?: unknown }).number)
    && typeof (h as { par?: unknown }).par === "number" && Array.isArray((h as { features?: unknown }).features);
  return c.holes.every(holeOk) ? (course as GpsScoringCourse) : null;
}

/**
 * The pretend round's course for a real GPS course: its ref, name and each hole's par (in hole order, so the card and
 * the map agree; a 9-hole course gives 9). The tees' rating and slope stay the sample's; no made-up yardages or stroke index.
 */
export function simScoringCourse(base: ScoringCourse, gps: GpsScoringCourse): ScoringCourse {
  const par = [...gps.holes].sort((a, b) => a.number - b.number).map((h) => h.par);
  const tees = base.tees.map((t) => ({ name: t.name, rating: t.rating, slope: t.slope, ...(t.yards !== undefined && { yards: t.yards }) }));
  return { ref: gps.ref, name: gps.name, place: base.place, par, tees };
}

/** The GPS Scoring simulator's pretend course and round (markers = the ones already saved). */
/**
 * SIM → Send to the 3D course (owner 2026-12-20): told every hole the pretend server saves, so the simulator can also
 * send it to the real server's simulator round (never a real round). Null = off. It outlives stopMockScoring: the
 * simulator screen sets it and takes it away.
 */
let holeForward: ((hole: HoleShots) => void) | null = null;
export function setMockGpsForward(forward: ((hole: HoleShots) => void) | null): void { holeForward = forward; }

export function startMockGps(roundId: string, course: GpsScoringCourse, me: string, markers: HoleMarker[] = []): void {
  gps = { roundId, course: structuredClone(course), me, signal: true, courseReady: true, markers: structuredClone(markers), holes: [], folder: null };
}
/** The course's 3D folder, so tapping a hole on the pretend round's card opens its shots like a real round. */
export function setMockGpsFolder(folder: string | null): void { if (gps) gps.folder = folder; }
/** SIM → No signal: tee, pin and shot saves fail like a phone with no connection (no HTTP status). */
export function setMockGpsSignal(on: boolean): void { if (gps) gps.signal = on; }
/** SIM → Course not ready: the course and its round routes answer 409, as for a course that isn't GPS-ready. */
export function setMockGpsCourseReady(ready: boolean): void { if (gps) gps.courseReady = ready; }

const NOT_GPS_READY = () => json(409, { ok: false, error: "GPS scoring isn't available on this course yet." });
const noSignal = () => { throw new TypeError("Network request failed"); };

function gpsReply(g: SimGps, route: string, method: string, body: unknown, everyone: boolean): Reply | null {
  if (route === `/api/courses/${encodeURIComponent(g.course.ref)}/gps-scoring`) {
    if (method !== "GET") return null;
    return g.courseReady ? json(200, { ok: true, course: g.course }) : NOT_GPS_READY();
  }
  if (method === "GET" && route === `/api/app/live-rounds/${encodeURIComponent(g.me)}/shots`) {
    if (everyone) { // with seven pretend players, as if on a trip, so the Player / Group / Trip toggle can be tried
      const rows = (holes: HoleShots[]) => holes.map((h) => ({ hole: h.hole, shots: h, updatedAt: "" })), done = g.holes.filter((h) => h.ending && h.shots.length);
      const people = [{ id: g.me, name: "You", group: true, rows: rows(done) }, ...MOCK_PALS.map((p, i) => ({ ...p, rows: rows(done.map((h) => palHole(h, i + 1))) }))];
      return json(200, { ok: true, data: g.folder && done.length ? roundShots(g.folder, true, g.me, people) : null });
    }
    const map = g.folder ? shotMap(g.folder, g.holes.map((h) => ({ hole: h.hole, shots: h, updatedAt: "" }))) : null;
    return json(200, { ok: true, data: map?.holes.length ? map : null });
  }
  const base = `/api/rounds/shared/${encodeURIComponent(g.roundId)}`;
  if (route === `${base}/shots`) {
    if (method === "GET") return json(200, { ok: true, holes: g.holes });
    if (method !== "PUT") return null;
    if (!g.signal) noSignal();
    const hole = parseHoleShots((body as { hole?: unknown } | null)?.hole ?? null);
    if (!hole) return json(400, { ok: false, error: "Those shots don't look right." });
    g.holes = [...g.holes.filter((h) => h.hole !== hole.hole), hole].sort((a, b) => a.hole - b.hole);
    try { holeForward?.(hole); } catch { /* sending a copy on must never break the pretend save */ }
    return json(200, { ok: true });
  }
  if (route === `${base}/markers`) {
    if (!g.courseReady) return NOT_GPS_READY();
    if (method === "GET") return json(200, { ok: true, markers: g.markers });
    if (method !== "POST") return null;
    if (!g.signal) noSignal();
    const input = parseMarkerInput(body);
    if (!input || typeof (body as { shared?: unknown }).shared !== "boolean") return json(400, { ok: false, error: "That spot isn't on this course." });
    const existing = g.markers.find((m) => m.hole === input.hole && m.kind === input.kind && !m.shared);
    if (existing) return json(200, { ok: true, status: "already_set", marker: existing });
    const marker: HoleMarker = { id: `sim-${input.hole}-${input.kind}-${Date.now()}`, hole: input.hole, kind: input.kind, point: input.point, shared: false,
      setBy: { profileId: g.me, name: "You" }, setAt: new Date().toISOString(), revision: 1 };
    g.markers = [...g.markers, marker];
    return json(200, { ok: true, status: "saved", marker });
  }
  if (route.startsWith(`${base}/markers/`)) {
    if (method !== "PUT") return null;
    if (!g.courseReady) return NOT_GPS_READY();
    if (!g.signal) noSignal();
    const id = decodeURIComponent(route.slice(`${base}/markers/`.length));
    const fields = (body ?? {}) as { lat?: unknown; lng?: unknown; expectedRevision?: unknown };
    const spot = parseMarkerInput({ hole: 1, kind: "tee", lat: fields.lat, lng: fields.lng });
    if (!spot || typeof fields.expectedRevision !== "number") return json(400, { ok: false, error: "That spot isn't on this course." });
    const current = g.markers.find((m) => m.id === id);
    if (!current) return json(404, { ok: false, error: "We couldn't find that round." });
    if (current.revision !== fields.expectedRevision) return json(200, { ok: true, status: "stale", marker: current });
    const marker = { ...current, point: spot.point, revision: current.revision + 1, setAt: new Date().toISOString() };
    g.markers = g.markers.map((m) => (m.id === id ? marker : m));
    return json(200, { ok: true, status: "changed", marker });
  }
  return null;
}

/** The pretend server's answer for this call, or null when it isn't one it handles (or no simulator is open). */
export function mockScoringReply(path: string, method: string, body: unknown): Reply | null {
  if (!sim) return null;
  const route = path.split("?")[0];
  const gpsAnswer = gps ? gpsReply(gps, route, method, body, path.includes("with=round")) : null;
  if (gpsAnswer) return gpsAnswer;
  if (tourney && route === `/api/app/code-tournaments/${encodeURIComponent(tourney.t.id)}`) {
    if (sim.noSignal && method === "POST") throw new Error("Simulator: no signal");
    if (sim.saveFails && method === "POST") return json(400, { ok: false, code: "refused", message: "Couldn't save that score. (Simulator: Save = Fails)" });
    return tourneyReply(method, body);
  }
  if (shared && route === `/api/rounds/shared/${encodeURIComponent(shared.round.id)}`) {
    // No signal: the request never comes back (the app's request layer reads a throw as "no connection").
    if (sim.noSignal && method === "POST") throw new Error("Simulator: no signal");
    return sharedReply(method, body);
  }
  if (method !== "POST") return null;
  if (route !== "/api/rounds/import" && route !== "/api/rounds/personal") return null;
  if (sim.saveFails) return json(500, { ok: false, code: "failed", error: "Couldn't save the round. Try again. (Simulator: Save = Fails)" });
  const today = new Date().toLocaleDateString("en-CA");
  try {
    if (route === "/api/rounds/import") {
      const round = importedRound(SIM_ME, body as ImportRoundInput, today);
      return json(201, { ok: true, round: { ...round, id: `sim-import-${Date.now()}` } });
    }
    const { setup, card, startedAt } = body as { setup: PersonalRoundSetup; card: ScoredCard; startedAt: string };
    // The pretend round with friends: the same attest rule as the real server (lib/platform/playAttest.ts).
    if (shared && startedAt === shared.round.id) {
      const check = attestCheck(shared.round, shared.me, card.strokes);
      const partnerName = shared.round.players.find((p) => p.profileId === check?.partner)?.name ?? "your partner";
      const problem = attestProblem(check, partnerName);
      if (problem) return json(409, { ok: false, code: "attest_mismatch", error: problem, message: problem });
      shared.round.players = shared.round.players.map((p) => (p.profileId === shared!.me ? { ...p, submittedAt: new Date().toISOString() } : p));
    }
    const round = personalRound(SIM_ME, setup, card, startedAt);
    return json(200, { ok: true, round: { ...round, id: `sim-play-${Date.now()}` }, members: [] });
  } catch (error) {
    return json(400, { ok: false, code: "bad_round", error: error instanceof Error ? error.message : "Bad round." });
  }
}
