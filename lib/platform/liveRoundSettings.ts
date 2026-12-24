/**
 * My own round's two switches while it's live (project_specs.md "Round settings gear on my own LIVE round", owner
 * 2026-12-08): Private round + Comments & reactions. Pure rules here; the database side is liveRoundSettingsServer.ts.
 */
export type RoundSettings = { private: boolean; engagementOn: boolean;
  /** Live rounds only (round alerts, 2026-12-24): followers may get a "rough start" heads-up. Missing = not offered. */ strugglingOn?: boolean };
export type RoundSettingsChange = { private?: boolean; engagement?: boolean; deleteAll?: boolean; struggling?: boolean };
type Stored = { round_private?: boolean | null; engagement_off?: boolean | null } | null;

/**
 * What the switches are: the saved round wins (its page's switches), then the live choice, then the defaults (not
 * private; comments on unless the Play setup / Golf Settings say off).
 */
export function effectiveRoundSettings(saved: Stored, live: Stored, defaultEngagementOn: boolean): RoundSettings {
  const from = saved ?? live;
  if (!from) return { private: false, engagementOn: defaultEngagementOn };
  return { private: !!from.round_private, engagementOn: !from.engagement_off };
}

/** A body from the app → a change, or null when it isn't one. `deleteAll` only goes with turning comments off. */
export function parseSettingsChange(body: unknown): RoundSettingsChange | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const change: RoundSettingsChange = {};
  if (typeof b.private === "boolean") change.private = b.private;
  if (typeof b.engagement === "boolean") change.engagement = b.engagement;
  if (typeof b.struggling === "boolean") change.struggling = b.struggling;
  if (b.deleteAll === true) {
    if (change.engagement !== false) return null;
    change.deleteAll = true;
  }
  return change.private === undefined && change.engagement === undefined && change.struggling === undefined ? null : change;
}

/** The columns to save for a change on top of what's there now. */
export function settingsRow(current: RoundSettings, change: RoundSettingsChange): { round_private: boolean; engagement_off: boolean } {
  return { round_private: change.private ?? current.private, engagement_off: !(change.engagement ?? current.engagementOn) };
}

/** A Private round is hidden from everyone but its golfer. */
export const hiddenFrom = (isPrivate: boolean, viewerId: string, playerId: string) => isPrivate && viewerId !== playerId;
