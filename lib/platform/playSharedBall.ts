import type { GameId } from "./roundGames.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";
import { guestStrokes, playerStrokes } from "./sharedRoundCards.ts";

/**
 * One shared score per side in Play (project_specs.md "One shared score per side", owner 2026-12-30): in Scramble,
 * Alternate Shot and Chapman a side plays one ball, so ONE player enters its score. The server saves it for every player
 * on the side, so every board, recap and saved card reads the same number. Pure: the server and the app share these rules.
 */
const BALL_GAMES: ReadonlySet<GameId> = new Set<GameId>(["scramble", "alternate", "chapman"]);
export interface PlaySide {
  /** The side's first player with the app (else its first guest). Attesting pairs are made of these. */ id: string;
  players: { id: string; name: string; guest: boolean; joined: boolean; submitted: boolean }[];
  /** The one player who enters this side's score. */ editorId: string;
  /** Whose row the editor's score is written to first and read from: their own when they're on the side. */ rowId: string;
}
type Round = Pick<SharedRound, "host" | "players" | "setup">;

/** Keys in the round's playing order: the host's chosen order first, then as they came. */
export function orderKeys(keys: string[], playerOrder: string[] | undefined): string[] {
  const at = (key: string) => { const i = playerOrder?.indexOf(key) ?? -1; return i < 0 ? 100 + keys.indexOf(key) : i; };
  return [...keys].sort((a, b) => at(a) - at(b));
}

/** The round's two sides (or one, when everyone is on the same team), or null when everyone plays their own ball. A round that also played an own ball game keeps a card each. */
export function playBallSides({ host, players, setup }: Round): PlaySide[] | null {
  const { game } = setup;
  if (!game || !BALL_GAMES.has(game.id) || (setup.gameSegments ?? []).some((s) => !BALL_GAMES.has(s.game.id))) return null;
  const active = players.filter((p) => p.status === "invited" || p.status === "joined").sort((a, b) => a.position - b.position);
  const everyone: PlaySide["players"] = [
    ...active.map((p) => ({ id: p.profileId, name: p.name, guest: false, joined: p.status === "joined", submitted: !!p.submittedAt })),
    ...(setup.guests ?? []).map((g) => ({ id: g.id, name: g.name, guest: true, joined: true, submitted: false })),
  ];
  const ordered = orderKeys(everyone.map((p) => p.id), setup.playerOrder).map((id) => everyone.find((p) => p.id === id)!);
  const teams = game.teams?.length === ordered.length ? game.teams : ordered.map((_, i) => (i < ordered.length / 2 ? 0 : 1));
  const sides = [0, 1].map((t) => ordered.filter((_, i) => teams[i] === t)).filter((side) => side.length > 0);
  return sides.map((side) => {
    const able = side.filter((p) => !p.guest && p.joined);
    const id = (side.find((p) => !p.guest) ?? side[0]).id;
    // Scorekeeper: the host, always. Individual: the one picked with Hand Over, else the side's first player here (all guests: the host).
    const picked = able.find((p) => p.id === setup.sideEditors?.[id]);
    const editorId = setup.scoring === "everyone" ? (picked ?? able[0])?.id ?? host : host;
    return { id, players: side, editorId, rowId: side.some((p) => p.id === editorId) ? editorId : id };
  });
}

/** A side's score by hole: the editor's row first, then any partner's (they're saved together, so they agree). */
export function sideStrokes(side: PlaySide, rowOf: (playerId: string) => (number | null)[]): (number | null)[] {
  const rows = [side.rowId, ...side.players.map((p) => p.id).filter((id) => id !== side.rowId)].map(rowOf);
  return Array.from({ length: 18 }, (_, h) => rows.map((r) => r[h]).find((s) => s != null) ?? null);
}
/** The same from the round as the server has it. */
export const savedSideStrokes = (round: Pick<SharedRound, "holes" | "guestHoles">, side: PlaySide) =>
  sideStrokes(side, (id) => (side.players.find((p) => p.id === id)?.guest ? guestStrokes(round, id) : playerStrokes(round, id)));

/** The round with each side's score under the side's id, for the attest check (a first player who joined late has no row of their own yet). */
export const withSideHoles = <T extends Pick<SharedRound, "holes" | "guestHoles">>(round: T, sides: PlaySide[]): T => ({ ...round,
  holes: [...round.holes.filter((h) => !sides.some((s) => s.id === h.profileId)),
    ...sides.flatMap((side) => savedSideStrokes(round, side).flatMap((strokes, h) => (strokes == null ? [] : [{ profileId: side.id, hole: h + 1, strokes }])))] });

/** Attesting in a shared-ball round is side against side: the pair is each side's first player with the app. None when a side is all guests. */
export function ballAttestPairs(sides: PlaySide[], pairs: [string, string][] | undefined): [string, string][] | undefined {
  if (!pairs?.length) return pairs;
  const ids = sides.map((s) => (s.players.some((p) => !p.guest) ? s.id : null));
  return ids.length === 2 && ids[0] && ids[1] ? [[ids[0], ids[1]]] : [];
}
