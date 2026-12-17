/**
 * Balata Locations library rules (spec "Balata Locations library", owner 2026-12-17, Phase 1): which photo licenses we
 * may use, a photo's labels (status, where it shows, source, sponsored, tags) and reading Commons links. Shared by HQ
 * and the server.
 */
export const LOCATION_LICENSES = {
  balata: { label: "Balata (our own photo)", credit: "Photo: Balata" },
  player: { label: "Player (with their agreement)", credit: "Photo: @username" },
  course: { label: "Course or resort permission", credit: "Photo: <course or resort>" },
  cc0: { label: "CC0", credit: "Photo: <name>, CC0" },
  "public-domain": { label: "Public domain", credit: "Photo: <name>, Public domain" },
  "cc-by": { label: "CC BY", credit: "Photo: <name>, CC BY 4.0" },
  "cc-by-sa": { label: "CC BY-SA", credit: "Photo: <name>, CC BY-SA 4.0" },
  unsplash: { label: "Unsplash License", credit: "Photo: <name> on Unsplash" },
} as const;
export type LocationLicense = keyof typeof LOCATION_LICENSES;
export const isLocationLicense = (x: unknown): x is LocationLicense => typeof x === "string" && Object.hasOwn(LOCATION_LICENSES, x);

export const PHOTO_SOURCES = { balata: "Balata", player: "Player", course: "Course/resort", free: "Free license", sponsor: "Sponsor" } as const;
export type PhotoSource = keyof typeof PHOTO_SOURCES;
const isSource = (x: unknown): x is PhotoSource => typeof x === "string" && Object.hasOwn(PHOTO_SOURCES, x);

export const PHOTO_STATUSES = ["draft", "scheduled", "live", "off"] as const;
export type PhotoStatus = (typeof PHOTO_STATUSES)[number];
const isStatus = (x: unknown): x is PhotoStatus => typeof x === "string" && (PHOTO_STATUSES as readonly string[]).includes(x);

type PhotoState = { status: PhotoStatus; scheduledAt: string | null; isCover: boolean; source: PhotoSource; tags: string[] };

/** Live now: Live, or Scheduled and its time has come. */
export function photoLiveNow(p: Pick<PhotoState, "status" | "scheduledAt">, now: Date = new Date()): boolean {
  if (p.status === "live") return true;
  return p.status === "scheduled" && !!p.scheduledAt && new Date(p.scheduledAt).getTime() <= now.getTime();
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** The labels HQ shows on every photo (owner 2026-12-17). Sponsored is always false until Phase 5. */
export function photoLabels(p: PhotoState, place: { active: boolean }, now: Date = new Date()) {
  const live = photoLiveNow(p, now);
  const status = p.status === "scheduled" && !live ? `Scheduled ${p.scheduledAt ? day(p.scheduledAt) : ""}`.trim()
    : live ? "Live" : p.status === "draft" ? "Draft" : "Off";
  const usedIn = !live || !place.active ? [] : p.isCover ? ["Join snapshot", "App Destination page"] : ["App Destination page gallery"];
  return { status, usedIn, source: PHOTO_SOURCES[p.source], sponsored: false as const, tags: p.tags };
}

/** "https://commons.wikimedia.org/wiki/File:X.jpg" → "File:X.jpg" (spaces restored), else null. */
export function commonsFileTitle(url: string): string | null {
  let parsed: URL;
  try { parsed = new URL(url.trim()); } catch { return null; }
  if (!/(^|\.)commons\.wikimedia\.org$/.test(parsed.hostname)) return null;
  const match = /^\/wiki\/(File:.+)$/.exec(parsed.pathname);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return null; }
}

/** A Commons license short name → our license, or null when we may not use it (NC, ND, anything else). */
export function licenseFromCommons(shortName: string): LocationLicense | null {
  const s = shortName.trim().toLowerCase();
  if (!s || /(^|[\s-])(nc|nd)([\s-]|$)/.test(s)) return null;
  if (/^cc0/.test(s)) return "cc0";
  if (/^(public domain|pd\b)/.test(s)) return "public-domain";
  if (/^cc by-sa( [1-4]\.\d)?$/.test(s)) return "cc-by-sa";
  if (/^cc by( [1-4]\.\d)?$/.test(s)) return "cc-by";
  return null;
}

export type PhotoInput = { credit: string; license: LocationLicense; source: PhotoSource; status: PhotoStatus; scheduledAt: string | null; tags: string[]; courseName: string | null };

const MAX_TAGS = 10;
const TAG_CHARS = 30;
export const cleanTags = (raw: unknown): string[] => (Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(",") : [])
  .map((t) => (typeof t === "string" ? t.trim().slice(0, TAG_CHARS) : "")).filter(Boolean).slice(0, MAX_TAGS);

/** A new or edited photo's details from HQ. */
export function photoInputFromJson(body: unknown): { ok: true; value: PhotoInput } | { ok: false; error: string } {
  const r = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const credit = typeof r.credit === "string" ? r.credit.trim().slice(0, 200) : "";
  if (!credit) return { ok: false, error: "Add a credit line (who took the photo)." };
  if (!isLocationLicense(r.license)) return { ok: false, error: "Pick a license from the list." };
  const status = isStatus(r.status) ? r.status : "live";
  const scheduledAt = typeof r.scheduledAt === "string" && !Number.isNaN(Date.parse(r.scheduledAt)) ? new Date(r.scheduledAt).toISOString() : null;
  if (status === "scheduled" && !scheduledAt) return { ok: false, error: "Pick the date and time it should go live." };
  const courseName = typeof r.courseName === "string" && r.courseName.trim() ? r.courseName.trim().slice(0, 120) : null;
  return { ok: true, value: { credit, license: r.license, source: isSource(r.source) ? r.source : "balata", status, scheduledAt: status === "scheduled" ? scheduledAt : null, tags: cleanTags(r.tags), courseName } };
}
