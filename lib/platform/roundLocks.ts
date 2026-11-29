import { groupStarted, type TripRoundScoring } from "./tripScoring.ts";

/**
 * Start round (project_specs.md "Start round: a group starts its round, and that locks it", Cade 2026-11-29): what the
 * organizer can still change for one round in Trip Settings. Replaces "locked once its day has come".
 * - Before its day: nothing locked.
 * - On its day: a group's tee time locks when that group starts; the round's shared settings (course, format,
 *   competition, skins) lock when its first group starts.
 * - After its day: locked.
 * - "Unlock to edit" (setup `unlockedRounds[slot]`): nothing locked until "Lock again".
 */
export type RoundLocks = {
  /** Course, format, competition, skins, and adding / removing tee times. */
  round: boolean;
  /** Tee time group `index` (0 = the first) can't be changed. */
  tee: (index: number) => boolean;
  /** Why, for the line under the round; null = nothing locked. */
  reason: string | null;
  /** The organizer has unlocked it (shows "Lock again"). */
  unlocked: boolean;
  /** Something here is or would be locked, so the organizer sees "Unlock to edit" / "Lock again". */
  lockable: boolean;
};

export function roundLocks(slot: { key: string; number: number; date: string }, today: string, scoring: TripRoundScoring | null,
  unlocked: Record<string, boolean> | undefined): RoundLocks {
  const started = slot.date === today && scoring?.roundNumber === slot.number ? scoring.groups.filter(groupStarted) : [];
  const past = slot.date < today;
  const lockable = past || started.length > 0;
  if (unlocked?.[slot.key]) return { round: false, tee: () => false, reason: null, unlocked: true, lockable };
  if (past) return { round: true, tee: () => true, reason: "This round has been played, so it's locked.", unlocked: false, lockable };
  if (!started.length) return { round: false, tee: () => false, reason: null, unlocked: false, lockable };
  const startedTees = new Set(started.map((g) => g.teeIndex).filter((i): i is number => typeof i === "number"));
  const names = started.map((g) => `Group ${(g.teeIndex ?? g.groupNumber - 1) + 1}`);
  return { round: true, tee: (index) => startedTees.has(index), reason: `Locked: ${names.join(", ")} ${names.length === 1 ? "has" : "have"} started.`, unlocked: false, lockable };
}
