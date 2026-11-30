/**
 * Trip Settings → Scorecards: the organizer changes one hole of a player's card (project_specs.md "Trip Settings —
 * General · Competition · Scorecards, and organizer score edits", supabase/golf_trip_organizer_score_edits.sql).
 * Checks the request; the database decides who may (only the organizer). Pure; tested.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SPOTS = ["up", "left", "center", "right", "down"] as const;
export type Spot = (typeof SPOTS)[number];

export type OrganizerHoleEdit = {
  groupId: string; golferProfileId: string; hole: number;
  strokes: number | null; putts: number | null; fairway: Spot | null; green: Spot | null; penaltyFairway: boolean; penaltyGreen: boolean;
};

/** One logged change, as the trip page shows it ("Changed by the organizer"). */
export type OrganizerEdit = { golferProfileId: string; hole: number; editedAt: string; editedBy: string;
  before: Partial<Omit<OrganizerHoleEdit, "groupId" | "golferProfileId" | "hole">> | null; after: Omit<OrganizerHoleEdit, "groupId" | "golferProfileId" | "hole"> };

const intIn = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const spot = (v: unknown): v is Spot | null => v === null || (typeof v === "string" && (SPOTS as readonly string[]).includes(v));

export function organizerHoleEditFromBody(body: unknown): { ok: true; edit: OrganizerHoleEdit } | { ok: false; error: string } {
  const b = body as Record<string, unknown> | null;
  if (!b || typeof b !== "object" || typeof b.groupId !== "string" || !UUID.test(b.groupId) || typeof b.golferProfileId !== "string" || !UUID.test(b.golferProfileId))
    return { ok: false, error: "Invalid request." };
  if (!intIn(b.hole, 1, 18)) return { ok: false, error: "Pick a hole from 1 to 18." };
  const strokes = b.strokes ?? null, putts = b.putts ?? null, fairway = b.fairway ?? null, green = b.green ?? null;
  if (strokes !== null && !intIn(strokes, 1, 20)) return { ok: false, error: "Strokes must be 1 to 20." };
  if (putts !== null && !intIn(putts, 0, 10)) return { ok: false, error: "Putts must be 0 to 10." };
  if (!spot(fairway) || !spot(green)) return { ok: false, error: "Invalid request." };
  return { ok: true, edit: { groupId: b.groupId, golferProfileId: b.golferProfileId, hole: b.hole, strokes, putts, fairway, green,
    penaltyFairway: b.penaltyFairway === true, penaltyGreen: b.penaltyGreen === true } };
}

/** The database's list → the edits, dropping anything malformed. */
export function organizerEditsFromJson(value: unknown): OrganizerEdit[] {
  if (!Array.isArray(value)) return [];
  return value.filter((e): e is OrganizerEdit => !!e && typeof e === "object" && typeof (e as OrganizerEdit).golferProfileId === "string"
    && intIn((e as OrganizerEdit).hole, 1, 18) && typeof (e as OrganizerEdit).editedAt === "string" && !!(e as OrganizerEdit).after);
}
