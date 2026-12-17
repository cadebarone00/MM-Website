/**
 * What a Story sticker says (spec "Integrations pack", Part 1). Pure: no React Native here, so it's tested with node.
 * The pictures are drawn by components/share/StorySticker.tsx (matches, standings) and RoundShareCard.tsx (rounds).
 */
import type { PlayerRoundHole } from "@/lib/platform/playerRounds";

/** `color`: the team's lettering on the dark card (paint.onDark). `base`: its filled color (paint.base), used for Instagram's fade. */
export type StickerTeam = { name: string; color: string; base: string };

export type StickerData =
  /**
   * A finished round (Play, trip, league): the Scorecard card (Part 1b), sent as the whole story background. Course,
   * date, total and to par, the OUT / IN scorecard, plus the match line when there is one.
   */
  | { kind: "round"; eyebrow: string | null; course: string; date: string; format: string | null; total: number; toPar: string; match: { label: string; result: "won" | "lost" | "halved" } | null; holes: PlayerRoundHole[] }
  /** A finished trip match: each side's players, the result ("4&2", "1 UP", "AS") and who won. */
  | { kind: "match"; eyebrow: string; course: string | null; teams: [StickerTeam, StickerTeam]; players: [string[], string[]]; result: string; winner: 0 | 1 | null }
  /** The trip's final team score. */
  | { kind: "standings"; eyebrow: string; teams: [StickerTeam, StickerTeam]; scores: [string, string]; winner: 0 | 1 | null };

/** Instagram wants "#RRGGBB". Turns "#abc" / "#aabbccdd" / "aabbcc" into that; anything else gets the fallback. */
export function hexColor(value: string | null | undefined, fallback: string): string {
  const raw = (value ?? "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(raw)) return `#${raw.split("").map((c) => c + c).join("")}`.toUpperCase();
  if (/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(raw)) return `#${raw.slice(0, 6)}`.toUpperCase();
  return fallback;
}

/** Rounds go to Instagram as the whole story (the Scorecard card); matches and standings as a sticker over a photo. */
export const isFullStory = (data: StickerData) => data.kind === "round";

/** The fade behind the sticker in Instagram (the player's photo usually covers it): team colors when there are two teams. */
export function stickerBackground(data: StickerData, page: string): [string, string] {
  const base = hexColor(page, "#123C2D");
  if (data.kind === "round") return [base, base];
  return [hexColor(data.teams[0].base, base), hexColor(data.teams[1].base, base)];
}

/** Who won a match, from the box's leader and result. Halved ("AS") or no leader = nobody. */
export function matchWinner(leader: "left" | "right" | null, result: string): 0 | 1 | null {
  if (/^AS$/i.test(result.trim()) || !leader) return null;
  return leader === "left" ? 0 : 1;
}

/** Who leads on team score ("12.5" vs "9"); equal or unreadable = nobody. */
export function scoreWinner(scores: [string, string]): 0 | 1 | null {
  const [a, b] = scores.map((s) => Number.parseFloat(s.replace("½", ".5")));
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return null;
  return a > b ? 0 : 1;
}

/** A player's first name for the match sticker (keeps it short). */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;
