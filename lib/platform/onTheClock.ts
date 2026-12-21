import type { Side } from "./matchSelection.ts";

/**
 * Who's on the clock in Match Selection (owner 2026-12-20): Response = the team whose turn it is; Ranks = each team that
 * hasn't locked in. Each comes with a key that's new for every turn (and every restart), so a notification for it goes
 * out once.
 */
export type Clock = { team: Side; key: string };
type Room = { type: string; started: string | null; completed: boolean; turn: { round?: string; match: number; team: Side } | null; locked: [string | null, string | null] };

export function onTheClock(scope: string, room: Room): Clock[] {
  if (!room.started || room.completed) return [];
  const base = `${scope}:${room.started}`;
  if (room.type === "Response") return room.turn ? [{ team: room.turn.team, key: `${base}:${room.turn.round ?? ""}:${room.turn.match}:${room.turn.team}` }] : [];
  if (room.type === "Ranks") return ([0, 1] as const).filter((team) => !room.locked[team]).map((team) => ({ team, key: `${base}:ranks:${team}` }));
  return [];
}

/** Clocks that just started: on the clock now, not before. */
export const newClocks = (before: Clock[], after: Clock[]) => after.filter((clock) => !before.some((old) => old.key === clock.key));
