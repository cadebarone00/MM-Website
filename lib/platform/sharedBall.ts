import { attestStatus, rowStatus, savedStatus } from "./holeStatus.ts";
import type { RoundCompSettings } from "./roundCompetition.ts";
import { defaultRoundComp } from "./roundCompetition.ts";
import type { SetupBasis } from "./savedTripSetup.ts";
import type { ScoringMode } from "./tripScorekeeping.ts";
import { tripRoundMatches } from "./tripRoundMatches.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import { SHARED_BALL_FORMATS } from "./tripResults/types.ts";

/**
 * One shared score per side on trips (project_specs.md "One shared score per side", owner 2026-12-30): in Alternate Shot,
 * Scramble and Chapman a side plays one ball, so ONE player enters its score and the others only see it.
 *   - A side is one side of the round's matchup (any size). In a Pairs / 3-Ball / 4-Ball trip a player with no matchup
 *     that round plays with their team, so the team is the side.
 *   - `id` = the side's first player. Its score is saved for EVERY player on the side (supabase/golf_trip_shared_ball.sql),
 *     so every board, match page and bet reads the same number whichever partner it looks at.
 * Pure: used by the server (who may enter what) and the app (what the sheet shows).
 */
export interface TripBallSide {
  id: string; groupId: string; players: string[];
  /** The one player who enters this side's score. */ editorId: string;
  /** Attesting: the side this one keeps score for, and the side keeping score for this one (null = nobody). */
  keepsId: string | null; keptById: string | null;
}
export interface TripSharedBall { format: string; mode: ScoringMode; sides: TripBallSide[] }

const TEAM_SIZES = new Set(["Pairs", "3-Ball", "4-Ball"]);
export type SideShape = Pick<TripBallSide, "id" | "groupId" | "players" | "keepsId" | "keptById">;

/** The round's one-ball format ("Alternate Shot" …), or null when everyone plays their own ball. */
export function tripBallFormat(values: Record<string, unknown>, basis: SetupBasis, roundNumber: number): string | null {
  const slot = tripSchedule(values, basis).slots.find((s) => s.number === roundNumber);
  if (!slot) return null;
  const comp = (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[slot.key] ?? defaultRoundComp(0);
  return SHARED_BALL_FORMATS.has(comp.format) ? comp.format : null;
}

/** The round's sides, split by playing group. Players with no matchup and no team of 2, 3 or 4 aren't on a side. */
export function tripBallSides(values: Record<string, unknown>, basis: SetupBasis, roundNumber: number, placeIds: (string | null)[],
  groups: { id: string; players: { profileId: string }[] }[]): SideShape[] {
  const matches = tripRoundMatches(values, basis, roundNumber, placeIds, true);
  const matched = new Set(matches.flatMap((m) => [...m.a, ...m.b]));
  const kind = (values.localCompetitionType as { team?: string | null } | undefined)?.team ?? "";
  const teams = TEAM_SIZES.has(kind) && Array.isArray(values.submittedTeams)
    ? (values.submittedTeams as unknown[]).map((team) => (Array.isArray(team) ? team : []).flatMap((p) => { const id = placeIds[p as number]; return id && !matched.has(id) ? [id] : []; })) : [];
  return groups.flatMap((group) => {
    const here = new Set(group.players.map((p) => p.profileId));
    const side = (ids: string[]): SideShape | null => { const players = ids.filter((id) => here.has(id)); return players.length ? { id: players[0], groupId: group.id, players, keepsId: null, keptById: null } : null; };
    const out: SideShape[] = [];
    /** Each side keeps the next one's score (two sides: each other's). One side alone keeps nobody's. */
    const ring = (sides: SideShape[]) => { if (sides.length > 1) sides.forEach((s, i) => { s.keepsId = sides[(i + 1) % sides.length].id; s.keptById = sides[(i + sides.length - 1) % sides.length].id; }); out.push(...sides); };
    for (const m of matches) ring([side(m.a), side(m.b)].filter((s): s is SideShape => !!s));
    ring(teams.map(side).filter((s): s is SideShape => !!s));
    return out;
  });
}

/** Who enters each side's score: the group's scorekeeper in a Scorekeeper round, else the player picked with Hand Over, else the side's first player. */
export function withEditors(sides: SideShape[], mode: ScoringMode, keeperOf: (groupId: string) => string | null, picked: { groupId: string; sideId: string; editorId: string }[]): TripBallSide[] {
  return sides.map((s) => {
    const chosen = picked.find((p) => p.groupId === s.groupId && p.sideId === s.id)?.editorId;
    const keeper = mode === "scorekeeper" ? keeperOf(s.groupId) : null;
    return { ...s, editorId: keeper ?? (chosen && s.players.includes(chosen) ? chosen : s.players[0]), ...(mode === "attesting" ? {} : { keepsId: null, keptById: null }) };
  });
}

/** The server's answer, checked; null for anything unexpected (then the round is scored the ordinary way). */
export function sharedBallFromJson(value: unknown): TripSharedBall | null {
  if (!value || typeof value !== "object") return null;
  const v = value as { format?: unknown; mode?: unknown; sides?: unknown };
  if (typeof v.format !== "string" || !["scorekeeper", "individual", "attesting"].includes(String(v.mode)) || !Array.isArray(v.sides)) return null;
  const idOrNull = (x: unknown) => x === null || typeof x === "string";
  const ok = (s: Record<string, unknown> | null) => !!s && typeof s.id === "string" && typeof s.groupId === "string" && typeof s.editorId === "string"
    && Array.isArray(s.players) && s.players.length > 0 && s.players.every((p) => typeof p === "string") && idOrNull(s.keepsId) && idOrNull(s.keptById);
  return v.sides.every((s) => ok(s as Record<string, unknown> | null)) ? value as TripSharedBall : null;
}

/** "Cam / Drew" */
export const sideName = (names: string[]) => names.map((n) => n.trim().split(/\s+/)[0] || n).join(" / ");

export type BallSubmit = { status: "submitted" | "already-submitted" } | { status: "rejected"; reason: "incomplete" | "mismatch" | "attest-mismatch"; holes: number[] };
/** submit_trip_ball_side's answer, checked; null for anything unexpected (never read as a success). */
export function ballSubmitFromJson(value: unknown): BallSubmit | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (v.status === "submitted" || v.status === "already-submitted") return { status: v.status };
  if (v.status !== "rejected" || !["incomplete", "mismatch", "attest-mismatch"].includes(String(v.reason)) || !Array.isArray(v.holes) || !v.holes.every((h) => Number.isInteger(h))) return null;
  return { status: "rejected", reason: v.reason as "incomplete", holes: v.holes as number[] };
}
/** Why the side's card didn't go in, in plain words. */
export function ballRefusal(result: Extract<BallSubmit, { status: "rejected" }>, otherSide: string): string {
  const holes = result.holes.length === 1 ? `hole ${result.holes[0]}` : `holes ${result.holes.slice(0, -1).join(", ")} and ${result.holes[result.holes.length - 1]}`;
  if (result.reason === "incomplete") return `Every hole needs a score. Missing: ${holes}.`;
  return result.reason === "mismatch" ? `Your score and what ${otherSide} have for you don't match on ${holes}.` : `Your score for ${otherSide} doesn't match theirs on ${holes}.`;
}

/**
 * One side's row on the sheet: its saved score with anything still on this phone (`ops`, kind "ball") on top, the version
 * each hole is based on, and its colours. `mine` = a side I enter; otherwise it is my copy of a side I keep (Attesting).
 */
export function ballRow(entries: { scoredProfileId: string; enteredByProfileId: string; hole: number; strokes: number | null; version: number }[], side: SideShape, ops: { kind: string; scoredProfileId: string; status: string; entry: { hole: number; strokes?: number | null } }[],
  connected: boolean, attest: { by: string; against: string } | null) {
  const read = (by: string) => { const row = Array.from({ length: 18 }, () => null as number | null); for (const e of entries) if (e.scoredProfileId === side.id && e.enteredByProfileId === by) row[e.hole - 1] = e.strokes; return row; };
  const strokes = read(attest?.by ?? side.id), other = attest ? read(attest.against) : null;
  const waiting = new Set<number>();
  for (const op of ops) if (op.kind === "ball" && op.scoredProfileId === side.id && op.status !== "rejected") { strokes[op.entry.hole - 1] = op.entry.strokes ?? null; waiting.add(op.entry.hole); }
  const status = rowStatus(strokes.map((s, h) => (other ? attestStatus(s, other[h], connected && !waiting.has(h + 1)) : savedStatus(s, connected && !waiting.has(h + 1)))), [0, 18]);
  return { strokes, status };
}
