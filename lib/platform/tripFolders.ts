import { tripDateRange, type GolfTripSummary } from "./golfTripCreate";

/**
 * Trip folders (docs/superpowers/specs/2026-12-23-trip-folders-editions-design.md): a yearly trip is one folder of
 * editions. The Trips page shows each folder once, wearing its front edition: live, else the soonest upcoming, else the
 * most recent Final. Retired (deleted) editions never take the front; they live in the Trip Archive. Plain TypeScript.
 */
export interface TripFolder {
  folderId: string; folderName: string; folderOrganizer: boolean;
  /** The edition the card shows; null when every edition the viewer is in was retired. */
  front: GolfTripSummary | null;
  /** Every edition the viewer is in, newest start first. */
  editions: GolfTripSummary[];
}

type Phase = "live" | "upcoming" | "past";
const phaseOf = (t: GolfTripSummary, today: string): Phase => t.endDate < today ? "past" : t.startDate > today ? "upcoming" : "live";
const RANK: Record<Phase, number> = { live: 0, upcoming: 1, past: 2 };

/** Live (latest start wins), then upcoming (soonest start), then finished (latest end). Retired editions are skipped. */
export function frontEdition(editions: GolfTripSummary[], today: string): GolfTripSummary | null {
  let best: GolfTripSummary | null = null;
  for (const t of editions) {
    if (t.retiredAt) continue;
    if (!best || beats(t, best, today)) best = t;
  }
  return best;
}

function beats(a: GolfTripSummary, b: GolfTripSummary, today: string): boolean {
  const pa = phaseOf(a, today), pb = phaseOf(b, today);
  if (pa !== pb) return RANK[pa] < RANK[pb];
  if (pa === "live") return a.startDate > b.startDate;
  if (pa === "upcoming") return a.startDate < b.startDate;
  return a.endDate > b.endDate;
}

/** The viewer's trips as folders. A trip without folderId (older server) is its own folder. Live first, then upcoming, then finished. */
export function groupFolders(trips: GolfTripSummary[], today: string): TripFolder[] {
  const byId = new Map<string, TripFolder>();
  for (const t of trips) {
    const id = t.folderId ?? t.id;
    let folder = byId.get(id);
    if (!folder) {
      folder = { folderId: id, folderName: t.folderName ?? t.name, folderOrganizer: t.folderOrganizer ?? false, front: null, editions: [] };
      byId.set(id, folder);
    }
    folder.editions.push(t);
  }
  const folders = [...byId.values()];
  for (const f of folders) {
    f.editions.sort((a, b) => b.startDate.localeCompare(a.startDate));
    f.front = frontEdition(f.editions, today);
  }
  return folders.sort((a, b) => order(a, b, today));
}

function order(a: TripFolder, b: TripFolder, today: string): number {
  if (!a.front || !b.front) return a.front ? -1 : b.front ? 1 : 0;
  const pa = phaseOf(a.front, today), pb = phaseOf(b.front, today);
  if (pa !== pb) return RANK[pa] - RANK[pb];
  return pa === "past" ? b.front.endDate.localeCompare(a.front.endDate) : a.front.startDate.localeCompare(b.front.startDate);
}

/** The day trip folders came in. Trips that finished before it (Maroon Masters 2024 + 2026, old one-offs) live in the Archive only. */
export const TRIP_FOLDERS_START = "2026-12-23";

/** Folders that show on the Trips page: live or upcoming, or Final since trip folders came in (it stays until the next edition). */
export function tripsPageFolders(folders: TripFolder[]): TripFolder[] {
  return folders.filter((f) => f.front !== null && f.front.endDate >= TRIP_FOLDERS_START);
}

/** The edition name the Trips card shows: "The Maroon Masters 2027" while live or upcoming, just "The Maroon Masters" once Final. */
export function cardEditionName(front: GolfTripSummary, today: string): string | null {
  return phaseOf(front, today) === "past" ? null : front.editionName ?? null;
}

/** The Trip Archive: every edition the viewer played that is finished or retired, newest first. */
export function archiveEditions(trips: GolfTripSummary[], today: string): GolfTripSummary[] {
  return trips.filter((t) => t.retiredAt || t.endDate < today).sort((a, b) => b.startDate.localeCompare(a.startDate));
}

/** The Trips card's name line: "The Maroon Masters 2027". The edition follows the name unless the name already says it. */
export function folderCardTitle(name: string, edition: string | null | undefined): string {
  const e = edition?.trim();
  return e && !name.toLowerCase().includes(e.toLowerCase()) ? `${name} ${e}` : name;
}

/** Trip Records' folders: editions that have started, grouped by folder, the folder with the most editions first. */
export function recordSeries(trips: GolfTripSummary[], today: string): { key: string; name: string; trips: GolfTripSummary[] }[] {
  return groupFolders(trips.filter((t) => t.startDate <= today), today)
    .map((f) => ({ key: f.folderId, name: f.folderName, trips: f.editions }))
    .sort((a, b) => b.trips.length - a.trips.length);
}

/** Trip History → Add a past trip: my Archive editions (finished or retired) not already in this folder, newest first. */
export function canAddList(myTrips: GolfTripSummary[], folderId: string, today: string): GolfTripSummary[] {
  return archiveEditions(myTrips, today).filter((t) => (t.folderId ?? t.id) !== folderId);
}

/** One box on Trip Settings → Archive (owner 2026-12-23): the edition name (else its year), where and when. */
export type ArchiveBox = { id: string; name: string; title: string; place: string; dates: string; current: boolean; deleted: boolean };

/** Every edition in the folder as Archive boxes, newest start first. Current = the front edition. */
export function archiveBoxes(editions: GolfTripSummary[], today: string): ArchiveBox[] {
  const front = frontEdition(editions, today);
  return [...editions].sort((a, b) => b.startDate.localeCompare(a.startDate)).map((t) => ({
    id: t.id, name: t.name, title: t.editionName?.trim() || t.startDate.slice(0, 4), place: t.destination?.trim() ?? "",
    dates: tripDateRange(t.startDate, t.endDate), current: t.id === front?.id, deleted: !!t.retiredAt,
  }));
}

/** Who may set this year's edition name: the organizer or a co-organizer (owner 2027-01-02), as set_trip_edition_name
 *  checks once supabase/golf_trip_co_organizer_powers.sql has run. */
export function canSetEditionName(viewer: { isOrganizer: boolean; isOwner?: boolean }): boolean {
  return viewer.isOrganizer;
}
