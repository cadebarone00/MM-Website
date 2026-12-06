/**
 * The Trip link (supabase/invites_cleanup.sql, spec "Invites cleanup" 2026-12-06): /golf-trips/join/<TRIPID>-<key>.
 * One per trip; only the organizer can copy it or Reset it (new key, same Trip ID). It doesn't expire. Anyone who
 * opens it can sign up and join. (It replaced the 30-minute link and the 6-character trip code.) Safe on the client.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isJoinCode = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{24,64}$/.test(value);
const TRIP_LINK = /^([A-Fa-f0-9]{8})-([A-Za-z0-9_-]{24,64})$/;
/** What the trip's join page takes: "<TRIPID>-<key>" (the Trip ID part in any case). Anything else → null. */
export function tripJoinValue(value: string | null | undefined): string | null {
  const match = value ? TRIP_LINK.exec(value.trim()) : null;
  return match ? `${match[1].toUpperCase()}-${match[2]}` : null;
}
/** A Trip link pasted into Join a Trip: the whole URL or just its last part. */
export function tripJoinValueFromText(text: string): string | null {
  const last = text.trim().split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() ?? "";
  return tripJoinValue(last);
}

/** 24 random bytes as base64url: 32 characters. Made on the server; the database only checks the format. */
export function newJoinCode(): string {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const golfTripJoinPath = (code: string) => `/golf-trips/join/${code}`;

export type JoinPreview = {
  tripId: string; tripName: string; destination: string; startDate: string; endDate: string;
  organizerName: string | null; status: "member" | "open" | "expired";
};
/** expiresAt null = never (the Trip link). */
export type JoinLink = { code: string; url: string; expiresAt: string | null };
export type JoinResult = { status: "joined" | "already_member"; tripId: string } | { status: "expired" | "not_found" };

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const str = (value: unknown): value is string => typeof value === "string";

export function joinPreviewFromJson(value: unknown): JoinPreview | null {
  const r = record(value);
  if (!r || !str(r.tripId) || !UUID.test(r.tripId) || !str(r.tripName) || !str(r.destination) || !str(r.startDate) || !str(r.endDate)) return null;
  if (!(r.organizerName === null || r.organizerName === undefined || str(r.organizerName))) return null;
  if (r.status !== "member" && r.status !== "open" && r.status !== "expired") return null;
  return { tripId: r.tripId, tripName: r.tripName, destination: r.destination, startDate: r.startDate, endDate: r.endDate,
    organizerName: (r.organizerName as string | null | undefined) ?? null, status: r.status };
}

export function joinResultFromJson(value: unknown): JoinResult {
  const r = record(value);
  if ((r?.status === "joined" || r?.status === "already_member") && str(r.tripId) && UUID.test(r.tripId)) return { status: r.status, tripId: r.tripId };
  if (r?.status === "expired") return { status: "expired" };
  return { status: "not_found" };
}

/** The RPC's { tripCode, key, link } plus the absolute link for `origin` (e.g. https://maroon.app). */
export function joinLinkFromJson(value: unknown, origin: string): JoinLink | null {
  const r = record(value);
  const code = r && str(r.link) ? tripJoinValue(r.link) : null;
  if (!code) return null;
  return { code, url: `${origin}${golfTripJoinPath(code)}`, expiresAt: null };
}

/** True when there's no link to show, or a timed link has 5 minutes or less left. The Trip link never needs it. */
export function linkNeedsRefresh(link: JoinLink | null, now: number): boolean {
  if (link && link.expiresAt === null) return false;
  const expires = link?.expiresAt ? Date.parse(link.expiresAt) : NaN;
  return !Number.isFinite(expires) || expires - now <= 5 * 60_000;
}
