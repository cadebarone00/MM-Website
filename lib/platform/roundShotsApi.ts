import { parseHoleShots } from "./golfGps/shots/parse";
import { gpsStrokes, type HoleShots } from "./golfGps/shots/model";
import type { PlayerRoundHole } from "./playerRounds";

/**
 * A golfer's dropped GPS shots on a Play round (GPS scoring plan 3): what the shots route answers. Pure: the route hands
 * in `deps` (who is signed in, whether they can see the round, the two database calls), so tests need no server.
 * Only the signed-in golfer's own shots: nothing in the body chooses whose shots are saved.
 */
export interface RoundShotsDeps {
  /** null = signed out. */
  profileId(): Promise<string | null>;
  /** false = the round does not exist or the golfer may not see it. */
  roundVisible(): Promise<boolean>;
  list(profileId: string): Promise<HoleShots[] | "not_set_up">;
  save(profileId: string, hole: HoleShots): Promise<"saved" | "forbidden" | "not_found" | "bad_input" | "not_set_up">;
}

type Reply = { status: number; body: unknown };
const fail = (status: number, error: string): Reply => ({ status, body: { ok: false, error } });
const SIGN_IN = () => fail(401, "Sign in first.");
const NO_ROUND = () => fail(404, "We couldn't find that round.");
const BAD_SHOTS = () => fail(400, "Those shots don't look right.");
const NOT_SCORING = () => fail(403, "You're not scoring this round.");
const NOT_SET_UP = () => fail(503, "GPS scoring isn't switched on yet.");

/** Signed in and the round visible: the profile id. Otherwise the reply to send. */
async function gate(deps: RoundShotsDeps): Promise<string | Reply> {
  const profileId = await deps.profileId();
  if (!profileId) return SIGN_IN();
  if (!(await deps.roundVisible())) return NO_ROUND();
  return profileId;
}

/** Any dep that throws (a database or loader failure) answers JSON 500, never Next's plain-text one. */
async function guarded(what: "load" | "save", run: () => Promise<Reply>): Promise<Reply> {
  try { return await run(); } catch (error) {
    console.error(`Round shots ${what} failed:`, error instanceof Error ? error.message : error);
    return fail(500, what === "load" ? "Couldn't load your shots. Try again." : "Couldn't save your shots. Try again.");
  }
}

export const handleShotsGet = (deps: RoundShotsDeps): Promise<Reply> => guarded("load", () => getShots(deps));
export const handleShotsPut = (deps: RoundShotsDeps, raw: unknown): Promise<Reply> => guarded("save", () => putShots(deps, raw));

async function getShots(deps: RoundShotsDeps): Promise<Reply> {
  const gated = await gate(deps);
  if (typeof gated !== "string") return gated;
  const holes = await deps.list(gated);
  if (holes === "not_set_up") return NOT_SET_UP();
  return { status: 200, body: { ok: true, holes } };
}

/** PUT { hole: HoleShots }. */
async function putShots(deps: RoundShotsDeps, raw: unknown): Promise<Reply> {
  const gated = await gate(deps);
  if (typeof gated !== "string") return gated;
  const hole = parseHoleShots(typeof raw === "object" && raw !== null ? (raw as { hole?: unknown }).hole : null);
  if (!hole) return BAD_SHOTS();
  switch (await deps.save(gated, hole)) {
    case "saved": return { status: 200, body: { ok: true } };
    case "forbidden": return NOT_SCORING();
    case "not_found": return NO_ROUND();
    case "bad_input": return BAD_SHOTS();
    case "not_set_up": return NOT_SET_UP();
  }
}

/**
 * The finished card with my saved shots on each hole that has them. Holes without shots, and shots for holes not on the
 * card, are left alone. A hole is never saved with dots that don't add up to its score: shots for an unfinished hole, or
 * whose strokes differ from the card's (a late or lost save), are attached as manual (the dots kept, the score typed).
 */
export function attachShots(holes: PlayerRoundHole[], shots: HoleShots[]): PlayerRoundHole[] {
  return holes.map((hole) => {
    const saved = shots.find((s) => s.hole === hole.number);
    if (!saved) return hole;
    const agrees = saved.ending !== null && gpsStrokes(saved) === hole.strokes;
    return { ...hole, shots: agrees || saved.manual ? saved : { ...saved, manual: true } };
  });
}
