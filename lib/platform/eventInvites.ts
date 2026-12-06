/**
 * Invite friends to a Trip, Tourney or League (project_specs.md, approved 2026-12-01; supabase/event_friend_invites.sql).
 * Plain TypeScript shared by the /api/app/invites routes and the Expo app: the shapes the routes send, and the checks on
 * what the app sends them.
 */

export const EVENT_KINDS = ["trip", "tourney", "league"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export type FriendInviteStatus = "none" | "invited" | "joined";
/** retryAt: when I can send to them again (max 5 sends per friend in 30 minutes; spec "Invites cleanup" 2026-12-06). null / missing = now. */
export type InviteFriend = { id: string; name: string; username: string | null; photoUrl: string | null; status: FriendInviteStatus; retryAt?: string | null };
/** Whole minutes until `retryAt` (at least 1), or 0 when I can send now. */
export function minutesUntilRetry(retryAt: string | null | undefined, now: number): number {
  const at = retryAt ? Date.parse(retryAt) : NaN;
  return Number.isFinite(at) && at > now ? Math.max(1, Math.ceil((at - now) / 60_000)) : 0;
}
/** The picker: my friends and whether I may invite (organizer, or players allowed). */
export type FriendInviteList = { canInvite: boolean; playersCanInvite: boolean; isOrganizer: boolean; friends: InviteFriend[] };
/** One waiting invite on the Invites page. */
export type EventInvite = {
  kind: EventKind; inviteId: string; eventId: string; name: string; inviterName: string;
  scoring: "Gross" | "Net" | null; needsHandicap: boolean; createdAt: string;
};

export const EVENT_KIND_LABEL: Record<EventKind, string> = { trip: "Trip", tourney: "Tourney", league: "League" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isEventKind = (value: unknown): value is EventKind => typeof value === "string" && (EVENT_KINDS as readonly string[]).includes(value);
export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
const record = (body: unknown): Record<string, unknown> | null => body && typeof body === "object" ? body as Record<string, unknown> : null;

/** A handicap index from -10 to 54, or null when left empty. undefined = not a valid handicap. */
export function handicapFrom(value: unknown): number | null | undefined {
  if (value === null || value === undefined) return null;
  return typeof value === "number" && Number.isFinite(value) && value >= -10 && value <= 54 ? value : undefined;
}

/** POST /api/app/invites/<kind>/<id>: { accept, handicap? }. */
export function answerFromBody(body: unknown): { accept: boolean; handicap: number | null } | null {
  const b = record(body);
  if (!b || typeof b.accept !== "boolean") return null;
  const handicap = handicapFrom(b.handicap);
  return handicap === undefined ? null : { accept: b.accept, handicap };
}

/** POST /api/app/invites/friends: { kind, id, friend }. */
export function inviteFromBody(body: unknown): { kind: EventKind; id: string; friend: string } | null {
  const b = record(body);
  return b && isEventKind(b.kind) && isId(b.id) && isId(b.friend) ? { kind: b.kind, id: b.id, friend: b.friend } : null;
}

/** POST /api/app/invites/setting: { kind, id, on }. */
export function settingFromBody(body: unknown): { kind: EventKind; id: string; on: boolean } | null {
  const b = record(body);
  return b && isEventKind(b.kind) && isId(b.id) && typeof b.on === "boolean" ? { kind: b.kind, id: b.id, on: b.on } : null;
}
