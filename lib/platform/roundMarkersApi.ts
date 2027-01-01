import type { GolfCoordinate } from "./golfGps/domain";
import { markerTooFar, parseMarkerInput, type HoleMarker, type MarkerInput } from "./golfGps/shots/markers";

/**
 * Tees and pins on a round (GPS scoring plan 2): what the three marker routes answer. Pure: the routes hand in `deps`
 * (who is signed in, the round's course, the database calls, the quiet signal and the push), so tests need no server.
 */
export type MarkerSaveResult =
  | { status: "saved" | "already_set" | "changed" | "stale"; marker: HoleMarker }
  | { status: "forbidden" | "not_found" | "bad_input" | "not_set_up" };

export interface RoundMarkersDeps {
  /** null = signed out. */
  profileId(): Promise<string | null>;
  /** The round's course: whether GPS scoring is on for it, and where it is. null = the round does not exist or the viewer may not see it. */
  course(): Promise<{ gpsScoringReady: boolean; location: GolfCoordinate | null } | null>;
  list(profileId: string): Promise<HoleMarker[] | "not_set_up">;
  set(profileId: string, input: MarkerInput, shared: boolean): Promise<MarkerSaveResult>;
  change(profileId: string, markerId: string, expectedRevision: number, point: GolfCoordinate): Promise<MarkerSaveResult>;
  /** Called after a shared marker is saved or changed. Must never throw. */
  signal(): void;
  /** Called after a shared marker is first saved. Must never throw. */
  pushSet(marker: HoleMarker): void;
  /** Called after a shared marker is moved. Must never throw. */
  pushChanged?(marker: HoleMarker): void;
}

type Reply = { status: number; body: unknown };
const fail = (status: number, error: string): Reply => ({ status, body: { ok: false, error } });
const SIGN_IN = () => fail(401, "Sign in first.");
const NO_ROUND = () => fail(404, "We couldn't find that round.");
const NOT_READY = () => fail(409, "GPS scoring isn't available on this course yet.");
const BAD_SPOT = () => fail(400, "That spot isn't on this course.");
const NOT_SETTER = () => fail(403, "Only a pin setter can set this.");
const NOT_SET_UP = () => fail(503, "Tees and pins aren't switched on yet.");

/** Signed in, round visible, GPS scoring on. Otherwise the reply to send. */
async function gate(deps: RoundMarkersDeps): Promise<{ profileId: string; location: GolfCoordinate | null } | Reply> {
  const profileId = await deps.profileId();
  if (!profileId) return SIGN_IN();
  const course = await deps.course();
  if (!course) return NO_ROUND();
  if (!course.gpsScoringReady) return NOT_READY();
  return { profileId, location: course.location };
}
const isReply = (value: object): value is Reply => "status" in value && "body" in value;

/** A signal or push failing never fails the save (the real ones log their own failures). */
function quietly(run: () => void): void {
  try { run(); } catch { /* never fails the save */ }
}

function answer(deps: RoundMarkersDeps, result: MarkerSaveResult): Reply {
  switch (result.status) {
    case "forbidden": return NOT_SETTER();
    case "not_found": return NO_ROUND();
    case "bad_input": return BAD_SPOT();
    case "not_set_up": return NOT_SET_UP();
  }
  if (result.marker.shared && (result.status === "saved" || result.status === "changed")) quietly(() => deps.signal());
  if (result.marker.shared && result.status === "saved") { const marker = result.marker; quietly(() => deps.pushSet(marker)); }
  if (result.marker.shared && result.status === "changed") { const marker = result.marker; quietly(() => deps.pushChanged?.(marker)); }
  return { status: 200, body: { ok: true, status: result.status, marker: result.marker } };
}

/** Any dep that throws (a database or loader failure) answers JSON 500, never Next's plain-text one. */
async function guarded(what: "load" | "save", run: () => Promise<Reply>): Promise<Reply> {
  try { return await run(); } catch (error) {
    console.error(`Round markers ${what} failed:`, error instanceof Error ? error.message : error);
    return fail(500, what === "load" ? "Couldn't load tees and pins. Try again." : "Couldn't save that. Try again.");
  }
}

export const handleMarkersGet = (deps: RoundMarkersDeps): Promise<Reply> => guarded("load", () => getMarkers(deps));
export const handleMarkerSet = (deps: RoundMarkersDeps, raw: unknown): Promise<Reply> => guarded("save", () => setMarker(deps, raw));
export const handleMarkerChange = (deps: RoundMarkersDeps, markerId: string, raw: unknown): Promise<Reply> => guarded("save", () => changeMarker(deps, markerId, raw));

async function getMarkers(deps: RoundMarkersDeps): Promise<Reply> {
  const gated = await gate(deps);
  if (isReply(gated)) return gated;
  const markers = await deps.list(gated.profileId);
  if (markers === "not_set_up") return NOT_SET_UP();
  return { status: 200, body: { ok: true, markers } };
}

/** POST { hole, kind, lat, lng, shared }. */
async function setMarker(deps: RoundMarkersDeps, raw: unknown): Promise<Reply> {
  const gated = await gate(deps);
  if (isReply(gated)) return gated;
  const input = parseMarkerInput(raw);
  const shared = (raw as { shared?: unknown } | null)?.shared;
  if (!input || typeof shared !== "boolean" || markerTooFar(input.point, gated.location)) return BAD_SPOT();
  return answer(deps, await deps.set(gated.profileId, input, shared));
}

/** PUT { lat, lng, expectedRevision }. */
async function changeMarker(deps: RoundMarkersDeps, markerId: string, raw: unknown): Promise<Reply> {
  const gated = await gate(deps);
  if (isReply(gated)) return gated;
  const fields = typeof raw === "object" && raw !== null ? raw as { lat?: unknown; lng?: unknown; expectedRevision?: unknown } : {};
  // The hole and kind only borrow parseMarkerInput's check of the spot.
  const spot = parseMarkerInput({ hole: 1, kind: "tee", lat: fields.lat, lng: fields.lng });
  const revision = fields.expectedRevision;
  if (!spot || typeof revision !== "number" || !Number.isInteger(revision) || revision < 1 || markerTooFar(spot.point, gated.location)) return BAD_SPOT();
  return answer(deps, await deps.change(gated.profileId, markerId, revision, spot.point));
}
