/** A Mod is assigned to a specific stable Trip ID, never to a trip name or invite code. */
export type TripMod = "maroon-masters";
export type TripModAssignments = Readonly<Record<string, TripMod>>;

/** Populated only with verified real Trip IDs. */
export const TRIP_MOD_ASSIGNMENTS: TripModAssignments = { "6538AE5A": "maroon-masters" };

/** Missing or malformed codes get the normal app palette. Knowledge of a code grants no access. */
export function tripModForCode(code: string | null | undefined, assignments: TripModAssignments = TRIP_MOD_ASSIGNMENTS): TripMod | null {
  const normalized = code?.trim().toUpperCase();
  if (!normalized || !/^[A-F0-9]{8}$/.test(normalized)) return null;
  return Object.hasOwn(assignments, normalized) ? assignments[normalized] : null;
}

/** A trip folder's Mod (owner 2026-12-24): every edition in a folder looks like the assigned trip it holds. */
export function tripModForCodes(codes: (string | null | undefined)[], assignments: TripModAssignments = TRIP_MOD_ASSIGNMENTS): TripMod | null {
  for (const code of codes) { const mod = tripModForCode(code, assignments); if (mod) return mod; }
  return null;
}
