import { parseHoleShots } from "./golfGps/shots/parse.ts";
import { sharedShot, type RoundShots, type SharedHole, type ShotMap } from "./golfGps/shots/share.ts";
import { HOLD_SECONDS, SPOILER_MS } from "./liveShots.ts";

/**
 * Tap a hole to see its shots in 3D (project_specs.md, owner 2026-12-31). Who may see a player's shots = who may open
 * that scorecard: the player, anyone on the trip, or whoever may watch their rounds when this one isn't Private. Pure:
 * the routes hand in `deps` (shotMapServer.ts).
 */
export type ShotRound = { scope: "trip" | "play"; roundId: string; /** The course's 3D folder; null = no 3D course. */ folder: string | null };
export type ShotRow = { hole: number; shots: unknown; updatedAt: string };
export interface ShotMapDeps {
  viewerId(): Promise<string | null>;
  onTrip(viewer: string, tripId: string): Promise<boolean>;
  mayWatch(viewer: string, player: string, key: string): Promise<boolean>;
  round(key: RoundKey): Promise<ShotRound | null>;
  rows(round: ShotRound, player: string): Promise<ShotRow[]>;
  /** Everyone playing that round, in order; `group` = plays with `player` (themselves too). */
  players(key: RoundKey, round: ShotRound, player: string): Promise<RoundPlayer[]>;
}
export interface RoundPlayer { id: string; name: string; group: boolean }
type Reply = { status: number; body: unknown };

const ID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const UUID = new RegExp(`^${ID}$`, "i");
export type RoundKey = { kind: "play"; id: string } | { kind: "trip"; id: string; round: number };
/** A round's key ("play:<id>", "trip:<tripId>:<round>"). Other kinds have no GPS scoring: null. */
export function parseRoundKey(key: string): RoundKey | null {
  const play = new RegExp(`^play:(${ID})$`, "i").exec(key), trip = new RegExp(`^trip:(${ID}):(\\d{1,2})$`, "i").exec(key);
  return play ? { kind: "play", id: play[1] } : trip ? { kind: "trip", id: trip[1], round: Number(trip[2]) } : null;
}

/** The TV keeps a new score back this long while its shot waits to play, so watchers get the hole after that. */
export const WATCH_WAIT_MS = SPOILER_MS + HOLD_SECONDS * 1000;

/** Finished holes only, in order. `before` leaves out holes changed after that time. */
export function shotMap(folder: string, rows: ShotRow[], before = Infinity): ShotMap {
  const holes = rows.flatMap((row): SharedHole[] => {
    const hole = parseHoleShots(row.shots);
    if (!hole || hole.hole !== row.hole || !hole.ending || !hole.shots.length) return [];
    if (before !== Infinity && !(Date.parse(row.updatedAt) <= before)) return [];
    return [{ hole: hole.hole, tee: hole.tee, pin: hole.pin, ending: hole.ending, shots: hole.shots.map(sharedShot), ...(hole.manual ? { edited: true as const } : {}) }];
  });
  return { course: folder, holes: holes.sort((a, b) => a.hole - b.hole) };
}

/** Everyone's finished holes on one round, without ids: the player asked for first, then their group, then the rest. */
export function roundShots(folder: string, trip: boolean, player: string, people: (RoundPlayer & { rows: ShotRow[] })[], before = Infinity): RoundShots {
  const rank = (p: RoundPlayer) => (p.id === player ? 0 : p.group ? 1 : 2);
  const players = [...people].sort((a, b) => rank(a) - rank(b))
    .map((p) => ({ name: p.name, group: p.group || p.id === player, holes: shotMap(folder, p.rows, before).holes })).filter((p) => p.holes.length);
  return { course: folder, trip, players };
}

const nothing: Reply = { status: 200, body: { ok: true, data: null } };

/** One player's shots on one round (`everyone` = with the others on it whose card I may open too). "Not allowed" and "no shots" answer the same, so nothing private shows. */
export async function handleShotMapGet(deps: ShotMapDeps, player: string, key: string, everyone = false): Promise<Reply> {
  try {
    const viewer = await deps.viewerId();
    if (!viewer) return { status: 401, body: { ok: false, code: "signed_out", error: "Log in to see this round." } };
    const at = parseRoundKey(key);
    if (!at || !UUID.test(player)) return nothing;
    const onTrip = at.kind === "trip" && await deps.onTrip(viewer, at.id);
    const allowed = async (who: string) => viewer === who || onTrip || await deps.mayWatch(viewer, who, key);
    if (!await allowed(player)) return nothing;
    const round = await deps.round(at);
    if (!round?.folder) return nothing;
    if (everyone) {
      const people = await deps.players(at, round, player);
      const mine = await Promise.all(people.map(async (p) => (await allowed(p.id) ? [{ ...p, rows: await deps.rows(round, p.id) }] : [])));
      const all = roundShots(round.folder, at.kind === "trip", player, mine.flat());
      return all.players.length ? { status: 200, body: { ok: true, data: all } } : nothing;
    }
    const map = shotMap(round.folder, await deps.rows(round, player));
    return map.holes.length ? { status: 200, body: { ok: true, data: map } } : nothing;
  } catch (error) {
    console.error("Shot map failed:", error instanceof Error ? error.message : error);
    return { status: 500, body: { ok: false, error: "Couldn't load the shots. Try again." } };
  }
}
