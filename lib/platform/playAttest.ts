import { attestStatus, rowStatus, type RowStatus } from "./holeStatus.ts";
import { holeRange, type PersonalRoundSetup } from "./personalRound.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";

/**
 * Attesting in Play rounds (project_specs.md "Round Setup flow" Phase 3, owner 2026-12-07; supabase/shared_round_attest.sql).
 * An attest pair = two people in the round who attest each other: each enters their own score AND their copy of the
 * partner's. A card can only be submitted when every hole played matches both ways. Pure rules, shared by the website
 * (the save check) and the Expo app (red holes on the Card, Submit & Save on / off).
 */
export type AttestPair = [string, string];

/**
 * The pairs from a setup, checked against who's in the round: both people are app players in the round (never a guest),
 * nobody is in two pairs, nobody pairs with themselves. Throws a short message for the player when a pair breaks a rule.
 */
export function validAttestPairs(pairs: unknown, members: string[]): AttestPair[] {
  if (pairs === undefined || pairs === null) return [];
  if (!Array.isArray(pairs)) throw new Error("Attest pairs aren't readable.");
  const seen = new Set<string>();
  return pairs.map((pair): AttestPair => {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some((id) => typeof id !== "string")) throw new Error("Attest pairs aren't readable.");
    const [a, b] = pair as [string, string];
    if (a === b) throw new Error("Pick two different people to attest each other.");
    if (!members.includes(a) || !members.includes(b)) throw new Error("Only players in the round with the app can attest.");
    if (seen.has(a) || seen.has(b)) throw new Error("Each person can attest with one partner.");
    seen.add(a); seen.add(b);
    return [a, b];
  });
}

/** My attest partner in this setup, or null when I'm not in a pair. */
export function attestPartner(setup: Pick<PersonalRoundSetup, "attestPairs">, me: string): string | null {
  for (const [a, b] of setup.attestPairs ?? []) {
    if (a === me) return b;
    if (b === me) return a;
  }
  return null;
}

export type AttestCheck = {
  partner: string;
  /** Hole numbers (1–18) where something's still missing: my score, my copy of theirs, their score or their copy of mine. */
  missing: number[];
  /** Hole numbers where the two copies disagree (my score vs their copy of it, or their score vs my copy of it). */
  mismatched: number[];
};

type AttestRound = Pick<SharedRound, "setup" | "holes" | "attestHoles">;

/**
 * Where my card stands against my partner's for every hole played. `myStrokes` = my own score by hole index (0–17), from
 * the card being submitted (or the round). null when I'm not in a pair.
 */
export function attestCheck(round: AttestRound, me: string, myStrokes: (number | null)[]): AttestCheck | null {
  const partner = attestPartner(round.setup, me);
  if (!partner) return null;
  const copy = (attester: string, player: string, hole: number) =>
    round.attestHoles?.find((a) => a.attesterId === attester && a.playerId === player && a.hole === hole)?.strokes ?? null;
  const own = (player: string, hole: number) => round.holes.find((h) => h.profileId === player && h.hole === hole)?.strokes ?? null;
  const [start, end] = holeRange(round.setup.holes);
  const missing: number[] = [], mismatched: number[] = [];
  for (let i = start; i < end; i++) {
    const hole = i + 1;
    const mine = myStrokes[i] ?? null, theirCopyOfMe = copy(partner, me, hole);
    const theirs = own(partner, hole), myCopyOfThem = copy(me, partner, hole);
    if (mine === null || theirCopyOfMe === null || theirs === null || myCopyOfThem === null) missing.push(hole);
    else if (mine !== theirCopyOfMe || theirs !== myCopyOfThem) mismatched.push(hole);
  }
  return { partner, missing, mismatched };
}

/**
 * The same check as two rows of hole statuses for the round sheet (owner 2026-12-30, lib/platform/holeStatus.ts): `own` =
 * my score against my partner's copy of it, `attest` = my copy of my partner's score against their own. `myStrokes` as in
 * attestCheck. `unsent` = hole numbers (1 to 18) of mine, per row, that haven't reached the server yet: grey, never green.
 * null when I'm not in a pair.
 */
export function attestRows(round: AttestRound, me: string, myStrokes: (number | null)[], unsent: { own?: number[]; attest?: number[] } = {}): { partner: string; own: RowStatus; attest: RowStatus } | null {
  const partner = attestPartner(round.setup, me);
  if (!partner) return null;
  const copy = (attester: string, player: string, hole: number) =>
    round.attestHoles?.find((a) => a.attesterId === attester && a.playerId === player && a.hole === hole)?.strokes ?? null;
  const own = (player: string, hole: number) => round.holes.find((h) => h.profileId === player && h.hole === hole)?.strokes ?? null;
  const range = holeRange(round.setup.holes);
  const all = Array.from({ length: 18 }, (_, h) => h);
  return {
    partner,
    own: rowStatus(all.map((h) => attestStatus(myStrokes[h] ?? null, copy(partner, me, h + 1), !unsent.own?.includes(h + 1))), range),
    attest: rowStatus(all.map((h) => attestStatus(copy(me, partner, h + 1), own(partner, h + 1), !unsent.attest?.includes(h + 1))), range),
  };
}

/** "hole 4" / "holes 4 and 7" / "holes 2, 4 and 7". */
export const holesWords = (holes: number[]) =>
  holes.length === 1 ? `hole ${holes[0]}` : `holes ${holes.slice(0, -1).join(", ")} and ${holes[holes.length - 1]}`;

/** Why a card can't be submitted yet, in words for the player, or null when it's all matched. */
export function attestProblem(check: AttestCheck | null, partnerName: string): string | null {
  if (!check) return null;
  if (check.mismatched.length) return `Your card and ${partnerName}'s don't match on ${holesWords(check.mismatched)}.`;
  if (check.missing.length) return `You and ${partnerName} both need every score in (${holesWords(check.missing)}).`;
  return null;
}
