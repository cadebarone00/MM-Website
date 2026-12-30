import type { DmRoundCard } from "./roundSend.ts";
/**
 * Messages (project_specs.md "Feature: Messages", approved 2026-12-01; supabase/direct_messages.sql). Plain TypeScript
 * shared by the /api/app/messages routes and the Expo app: the shapes the routes send, and checks on what the app sends.
 * A chat is always addressed by the other person's profile id.
 */

export type DmBox = "inbox" | "request";
export type DmPerson = { id: string; name: string; username: string | null; photoUrl: string | null };
export type DmSummary = { other: DmPerson; box: DmBox; lastText: string; lastAt: string; lastFromMe: boolean; unread: boolean };
export type DmInviteCard = {
  kind: "trip" | "tourney" | "league" | "appeal"; inviteId: string; eventId: string | null; name: string;
  /** kind "appeal" (owner 2026-12-14): a score appeal on an imported trip, answered by the importer. */
  /** `scored` = a round a scorekeeper submitted, not an imported one (supabase/scored_round_appeals.sql). */
  appeal?: { round: number; course: string; date: string; imported: number; requested: number; scored?: boolean };
  /** resent = sent again later in this chat; only the newest card can be answered (supabase/invites_cleanup.sql). */
  status: "waiting" | "accepted" | "declined" | "closed" | "resent"; needsHandicap: boolean; scoring: "Gross" | "Net" | null;
};
export type DmMessage = { id: string; fromMe: boolean; text: string | null; invite: DmInviteCard | null; createdAt: string;
  /** A round sent from the round sheet's paper plane (supabase/send_round_in_app.sql). Missing before that file is run. */
  round?: DmRoundCard | null };
export type DmThread = {
  other: DmPerson; myBox: DmBox | null; canReply: boolean; seen: boolean;
  blocked: "none" | "byMe" | "byThem"; messages: DmMessage[]; hasMore: boolean;
};
export type DmCounts = { unread: number; requests: number };
export type DmAction = "read" | "accept" | "delete" | "block" | "unblock";

export const DM_MAX_LENGTH = 2000;
const ACTIONS: readonly DmAction[] = ["read", "accept", "delete", "block", "unblock"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const record = (body: unknown): Record<string, unknown> | null => body && typeof body === "object" ? body as Record<string, unknown> : null;
export const isProfileId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** POST /api/app/messages/<profileId>: { body } → the trimmed text, 1 to 2,000 characters. */
export function messageFromBody(body: unknown): string | null {
  const text = record(body)?.body;
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  return trimmed.length >= 1 && trimmed.length <= DM_MAX_LENGTH ? trimmed : null;
}

export const boxFrom = (value: unknown): DmBox | null => value === "inbox" || value === "request" ? value : null;

export function actionFromBody(body: unknown): DmAction | null {
  const action = record(body)?.action;
  return typeof action === "string" && (ACTIONS as readonly string[]).includes(action) ? action as DmAction : null;
}

/** POST …/action { action: "read", upto }: the newest message time the app showed (null = now). */
export function uptoFromBody(body: unknown): string | null {
  const upto = record(body)?.upto;
  return typeof upto === "string" && upto.length <= 40 && !Number.isNaN(Date.parse(upto)) ? upto : null;
}

/** POST /api/app/messages/report: { messageId, reason? } (reason up to 500 characters). */
export function reportFromBody(body: unknown): { messageId: string; reason: string | null } | null {
  const b = record(body);
  if (!b || !isProfileId(b.messageId)) return null;
  if (b.reason === undefined || b.reason === null) return { messageId: b.messageId, reason: null };
  if (typeof b.reason !== "string") return null;
  const reason = b.reason.trim();
  return reason.length <= 500 ? { messageId: b.messageId, reason: reason || null } : null;
}

/** A phone notification's body: the message, cut to 120 characters. */
export function previewText(text: string): string {
  return text.length <= 120 ? text : `${text.slice(0, 119)}…`;
}
