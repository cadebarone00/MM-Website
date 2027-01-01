import { CLUBS, type Club } from "./golfGps/shots/flight.ts";

/**
 * What's in the bag (project_specs.md, owner 2026-12-31): the player picks up to 14 clubs from every type of club, and
 * GPS scoring's Select Club offers those. Saved in profile_golf_bags as 14 lines of text: "7 Iron", or
 * "7 Iron: TaylorMade P790" with a make and model. Older bags are free text; what can't be matched is kept as typed.
 */
export type BagClub = Exclude<Club, "Hybrid"> | "Putter";
export interface PickedClub { club: BagClub; /** Make and model, "" = none. */ model: string }
export interface GolfBag { picked: PickedClub[]; /** Typed before the list existed, not matched to a club yet. */ loose: string[]; ball: string }

export const BAG_LIMIT = 14;
/** One saved line's longest text (the server's rule). */
const LINE = 100;

const only = (end: string) => CLUBS.filter((c): c is Exclude<Club, "Hybrid"> => c !== "Hybrid" && c.endsWith(end));
export const BAG_GROUPS: { title: string; clubs: BagClub[] }[] = [
  { title: "Woods", clubs: ["Driver", "Mini Driver", ...only(" Wood")] },
  { title: "Hybrids", clubs: only(" Hybrid") },
  { title: "Irons", clubs: ["Driving Iron", ...only(" Iron").filter((c) => c !== "Driving Iron")] },
  { title: "Wedges", clubs: ["PW", "GW", "SW", "LW", ...only("°")] },
  { title: "Putter", clubs: ["Putter"] },
];
const ORDER = BAG_GROUPS.flatMap((g) => g.clubs);
const isBagClub = (v: string): v is BagClub => (ORDER as string[]).includes(v);

export const bagCount = (bag: GolfBag): number => bag.picked.length + bag.loose.length;
const sorted = (picked: PickedClub[]) => [...picked].sort((a, b) => ORDER.indexOf(a.club) - ORDER.indexOf(b.club));
/** The longest make and model that still fits beside this club. */
export const modelRoom = (club: BagClub): number => LINE - club.length - 2;

/** Tap a club: in or out. A 15th is refused (the same bag comes back). */
export function toggleClub(bag: GolfBag, club: BagClub): GolfBag {
  if (bag.picked.some((p) => p.club === club)) return { ...bag, picked: bag.picked.filter((p) => p.club !== club) };
  return bagCount(bag) >= BAG_LIMIT ? bag : { ...bag, picked: sorted([...bag.picked, { club, model: "" }]) };
}
/** Say which club an old typed line is: its words become that club's make and model. */
export function placeLoose(bag: GolfBag, index: number, club: BagClub): GolfBag {
  const text = bag.loose[index];
  if (text === undefined || bag.picked.some((p) => p.club === club)) return bag;
  return { ...bag, loose: bag.loose.filter((_, i) => i !== index), picked: sorted([...bag.picked, { club, model: text.slice(0, modelRoom(club)) }]) };
}

/** The one club some typed words clearly mean, or null (none, or more than one). */
export function clubFromWords(text: string): BagClub | null {
  const t = text.toLowerCase();
  if (/\d\s*(-|–|to)\s*(\d|pw|[psgl]w)\b/.test(t)) return null; // "5-PW": a set, not one club
  const found = new Set<string>();
  if (/\bmini\s*driver\b/.test(t)) found.add("Mini Driver"); else if (/\bdriver\b/.test(t)) found.add("Driver");
  if (/\bdriving\s*iron\b/.test(t)) found.add("Driving Iron");
  else for (const m of t.matchAll(/\b(\d)\s*-?\s*(?:irons?|i)\b/g)) found.add(`${m[1]} Iron`);
  for (const m of t.matchAll(/\b(\d{1,2})\s*-?\s*(?:woods?|w)\b/g)) found.add(`${m[1]} Wood`);
  for (const m of t.matchAll(/\b(\d)\s*-?\s*(?:hybrids?|hy|h|rescue)\b/g)) found.add(`${m[1]} Hybrid`);
  if (/\bputter\b/.test(t)) found.add("Putter");
  const lofts = [...t.matchAll(/\b(\d{2})\s*(?:°|deg(?:rees?)?\b|wedge\b)/g)].map((m) => Number(m[1])).filter((n) => n >= 46 && n <= 64);
  if (lofts.length) for (const n of lofts) found.add(`${n}°`);
  else {
    if (/\b(pw|pitching\s*wedge)\b/.test(t)) found.add("PW");
    if (/\b(gw|aw|gap\s*wedge|approach\s*wedge)\b/.test(t)) found.add("GW");
    if (/\b(sw|sand\s*wedge)\b/.test(t)) found.add("SW");
    if (/\b(lw|lob\s*wedge)\b/.test(t)) found.add("LW");
  }
  const [club] = found;
  return found.size === 1 && isBagClub(club) ? club : null;
}

/** A saved bag as the picker shows it. Nothing typed is ever lost: what isn't clearly one club stays in `loose`. */
export function bagFromSaved(lines: readonly unknown[], ball = ""): GolfBag {
  const bag: GolfBag = { picked: [], loose: [], ball };
  for (const raw of lines) {
    const text = typeof raw === "string" ? raw.trim() : "";
    if (!text) continue;
    const at = text.indexOf(": "), head = at < 0 ? text : text.slice(0, at);
    const exact = isBagClub(head) ? head : null, club = exact ?? clubFromWords(text);
    const model = exact ? (at < 0 ? "" : text.slice(at + 2).trim()) : text.toLowerCase() === club?.toLowerCase() ? "" : text;
    if (!club || model.length > modelRoom(club) || bag.picked.some((p) => p.club === club)) bag.loose.push(text);
    else bag.picked.push({ club, model });
  }
  return { ...bag, picked: sorted(bag.picked) };
}
/** The 14 lines the server keeps. */
export function bagToSave(bag: GolfBag): string[] {
  const lines = [...bag.picked.map((p) => (p.model.trim() ? `${p.club}: ${p.model.trim()}` : p.club)), ...bag.loose];
  return Array.from({ length: BAG_LIMIT }, (_, i) => lines[i] ?? "");
}

/** The clubs Select Club offers, longest to shortest (never the putter). null = no clubs picked: the usual list. */
export function shotClubs(bag: GolfBag): Club[] | null {
  const mine = CLUBS.filter((c) => bag.picked.some((p) => p.club === c));
  return mine.length ? mine : null;
}
