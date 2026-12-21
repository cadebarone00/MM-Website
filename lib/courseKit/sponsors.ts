/**
 * Sponsor spots on the tournament pieces (spec: docs/superpowers/specs/2026-12-20-kit-sponsor-spots-design.md).
 * Rules only, no drawing, so any renderer can paint the same spots: what a piece shows, how a sponsor's fields are
 * checked, and how artwork is fitted into a spot without ever being stretched.
 */

/** The choices that are not a sponsor on the list. "both" (Balata and Maroon Masters taking turns) is for grandstands only. */
export const BUILT_IN_SPONSORS = ["none", "balata", "maroonMasters", "both"] as const;
export type BuiltInSponsor = typeof BUILT_IN_SPONSORS[number];
/** What a piece's spots show: a built-in choice or a sponsor's id. */
export type SponsorChoice = BuiltInSponsor | string;

/** A sponsor as the 3D view needs it: where the artwork is, how big it is, and the color it sits on. */
export interface SponsorArt {
  id: string;
  name: string;
  artUrl: string;
  artWidth: number;
  artHeight: number;
  panelColor: string;
}
/** A sponsor as HQ lists it. */
export interface SponsorRecord extends SponsorArt {
  artPath: string;
  updatedAt: string;
  /** How many saved course layouts have a piece showing this sponsor. */
  courses: number;
}

export const SPONSOR_LIMITS = { name: 60, artBytes: 4 * 1024 * 1024, artSide: 4096 } as const;
export const DEFAULT_PANEL_COLOR = "#ffffff";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX = /^#[0-9a-f]{6}$/i;
export const isSponsorId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** What was sent is not a sponsor. The message can be shown as is. */
export class SponsorInputError extends Error { constructor(message: string) { super(message); this.name = "SponsorInputError"; } }

/** Checks a sponsor's name and panel color (trimmed, the color in lower case). Throws SponsorInputError. */
export function parseSponsorFields(raw: { name?: unknown; panelColor?: unknown }): { name: string; panelColor: string } {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length < 1 || name.length > SPONSOR_LIMITS.name) throw new SponsorInputError(`Give the sponsor a name of 1 to ${SPONSOR_LIMITS.name} letters.`);
  const panelColor = typeof raw.panelColor === "string" ? raw.panelColor.trim().toLowerCase() : "";
  if (!HEX.test(panelColor)) throw new SponsorInputError("Pick a panel color.");
  return { name, panelColor };
}

/** Artwork sizes must be positive whole numbers of pixels, no bigger than the limit on either side. */
export function validArtSize(width: unknown, height: unknown): boolean {
  const ok = (v: unknown) => Number.isInteger(v) && (v as number) > 0 && (v as number) <= SPONSOR_LIMITS.artSide;
  return ok(width) && ok(height);
}

/** A sponsor ready for the 3D view, or null when any field is unusable (it is then simply not offered or drawn). */
export function sponsorArt(raw: unknown): SponsorArt | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!isSponsorId(r.id) || typeof r.artUrl !== "string" || !r.artUrl || !validArtSize(r.artWidth, r.artHeight)) return null;
  try {
    const { name, panelColor } = parseSponsorFields(r);
    return { id: r.id.toLowerCase(), name, artUrl: r.artUrl, artWidth: r.artWidth as number, artHeight: r.artHeight as number, panelColor };
  } catch { return null; }
}

/** A sponsor field as it may be saved on a piece: the same value tidied, or undefined when it is not one. */
export function tidySponsor(value: unknown, kind: string): SponsorChoice | undefined {
  if (value === "none" || value === "balata" || value === "maroonMasters") return value;
  if (value === "both") return kind === "grandstand" ? "both" : undefined;
  // (a panel of an electronic leaderboard is tidied through here too, as kind "video_board")
  return isSponsorId(value) ? value.toLowerCase() : undefined;
}

/** The pieces with no sponsor spot. A TV tower had no sign before sponsor spots, so an old one stays bare. */
// An electronic leaderboard has a sponsor per side panel instead of one for the whole piece.
const NO_SPOT = new Set(["flags", "video_board", "crowd_area", "walkway", "tee_spot", "pin_spot"]);
const NO_OLD_SIGN = new Set(["tv_tower"]);

/**
 * What a saved piece shows on its spots. Its own `sponsor` when it has one. Otherwise it is a piece saved before
 * sponsor spots existed, and it keeps the look it had: a grandstand its old `brand`, a simple piece the layout's own
 * name (the built-in brand of the layout's look), a TV tower nothing. Anything unreadable shows as "none".
 */
export function pieceSponsor(piece: { kind: string; sponsor?: unknown; stand?: { brand?: unknown } }, layoutTheme: "balata" | "maroonMasters"): SponsorChoice {
  if (NO_SPOT.has(piece.kind)) return "none";
  if (piece.sponsor !== undefined) return tidySponsor(piece.sponsor, piece.kind) ?? "none";
  if (piece.kind === "grandstand") {
    const brand = piece.stand?.brand;
    return brand === "balata" || brand === "maroonMasters" || brand === "both" ? brand : "none";
  }
  if (NO_OLD_SIGN.has(piece.kind)) return "none";
  return layoutTheme === "balata" ? "balata" : "maroonMasters";
}

/** What a spot is painted with, once the sponsor list is known. A sponsor that is gone shows as plain. */
export type SpotPaint = { kind: "none" } | { kind: "brand"; brand: "balata" | "maroonMasters" | "both" } | { kind: "art"; sponsor: SponsorArt };
export function spotPaint(choice: SponsorChoice | undefined, sponsors: readonly SponsorArt[]): SpotPaint {
  if (choice === "balata" || choice === "maroonMasters" || choice === "both") return { kind: "brand", brand: choice };
  if (!choice || choice === "none") return { kind: "none" };
  const sponsor = sponsors.find((s) => s.id === choice.toLowerCase());
  return sponsor ? { kind: "art", sponsor } : { kind: "none" };
}

/** The Sponsor dropdown's choices for a kind of piece: None, Balata, Maroon Masters, (both, on a grandstand), then the list A to Z. */
export function sponsorOptions(kind: string, sponsors: readonly SponsorArt[]): { value: SponsorChoice; label: string }[] {
  if (NO_SPOT.has(kind)) return [];
  return [
    { value: "none", label: "None" }, { value: "balata", label: "Balata" }, { value: "maroonMasters", label: "Maroon Masters" },
    ...(kind === "grandstand" ? [{ value: "both", label: "Balata and Maroon Masters" }] : []),
    ...[...sponsors].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })).map((s) => ({ value: s.id, label: s.name })),
  ];
}

export interface ArtFit {
  /** The artwork's drawn size, aspect kept. 0 = nothing to draw. */
  drawW: number;
  drawH: number;
  /** How many copies go across the spot, and the distance from one copy's middle to the next. */
  count: number;
  step: number;
  /** The middle of the first copy, from the spot's left edge. Copies are centered top to bottom. */
  firstX: number;
}
const NOTHING: ArtFit = { drawW: 0, drawH: 0, count: 0, step: 0, firstX: 0 };
const positive = (v: number) => Number.isFinite(v) && v > 0;

/**
 * Fits artwork into a spot: never stretched, inside the spot with a margin, centered. With `repeat`, a wide spot gets
 * as many copies as fit with clear space between them, spread evenly from end to end, as the logos on a grandstand
 * wall are. Any size that is zero, negative or not a number draws nothing.
 *
 *   margin  the clear space above and below, as a share of the spot's height (default .18)
 */
export function fitArt(art: { artW: number; artH: number }, spot: { spotW: number; spotH: number }, options: { repeat?: boolean; margin?: number } = {}): ArtFit {
  const { artW, artH } = art, { spotW, spotH } = spot;
  if (!positive(artW) || !positive(artH) || !positive(spotW) || !positive(spotH)) return { ...NOTHING };
  const margin = Math.max(0, Math.min(.4, Number.isFinite(options.margin) ? options.margin! : .18));
  const roomH = spotH * (1 - 2 * margin), roomW = spotW - 2 * Math.min(spotH * margin, spotW * .08);
  if (!positive(roomH) || !positive(roomW)) return { ...NOTHING };
  const scale = Math.min(roomH / artH, roomW / artW), drawW = artW * scale, drawH = artH * scale;
  // Each copy needs its own width plus clear space: twice the artwork's height, or half its width when that is more.
  const gap = Math.max(drawH * 2, drawW * .5);
  const count = options.repeat ? Math.max(1, Math.floor(spotW / (drawW + gap))) : 1;
  const step = spotW / count;
  return { drawW, drawH, count, step, firstX: step / 2 };
}
