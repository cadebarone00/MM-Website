import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { DESTINATION_BUCKET } from "./destinationsLookup.ts";
import { cleanTags, commonsFileTitle, licenseFromCommons, photoLabels, photoLiveNow, type PhotoInput, type PhotoSource, type PhotoStatus, type LocationLicense } from "./locations.ts";

/**
 * Balata Locations library, Phase 1 (spec "Balata Locations library", owner 2026-12-17): the places and their photo
 * library for HQ → Courses → Locations. Platform admins only (the API route checks). Tables: golf_destinations,
 * golf_destination_courses (supabase/golf_destinations.sql) and location_photos (supabase/locations.sql).
 */
export type Result<T> = { ok: true; value: T } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): Result<never> => ({ ok: false, status, error });
export const NOT_SET_UP = "Run supabase/golf_destinations.sql, then supabase/locations.sql, in the Supabase SQL Editor.";
const missingTable = (error: { code?: string } | null) => !!error && (error.code === "42P01" || error.code === "PGRST205" || error.code === "42703");

type PhotoRow = { id: string; destination: string; path: string; thumb_path: string | null; width: number | null; height: number | null; credit: string;
  license: LocationLicense; source: PhotoSource; source_url: string | null; course_name: string | null; caption: string | null; status: PhotoStatus;
  scheduled_at: string | null; is_cover: boolean; tags: string[]; created_at: string };
type PlaceRow = { slug: string; name: string; short: string; region: string | null; lat: number; lng: number; radius_miles: number | string;
  intro: string | null; best_months: string | null; airport: string | null; tags: string[] | null; active: boolean };

const PLACE_COLUMNS = "slug, name, short, region, lat, lng, radius_miles, intro, best_months, airport, tags, active";
const PHOTO_COLUMNS = "id, destination, path, thumb_path, width, height, credit, license, source, source_url, course_name, caption, status, scheduled_at, is_cover, tags, created_at";

function publicUrl(path: string | null) {
  const base = process.env.SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/${DESTINATION_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}` : null;
}

function photoView(p: PhotoRow, place: { active: boolean }, now: Date) {
  return {
    id: p.id, url: publicUrl(p.path), thumbUrl: publicUrl(p.thumb_path ?? p.path), width: p.width, height: p.height, credit: p.credit, license: p.license,
    source: p.source, sourceUrl: p.source_url, courseName: p.course_name, status: p.status, scheduledAt: p.scheduled_at, isCover: p.is_cover, tags: p.tags ?? [],
    createdAt: p.created_at, labels: photoLabels({ status: p.status, scheduledAt: p.scheduled_at, isCover: p.is_cover, source: p.source, tags: p.tags ?? [] }, place, now),
  };
}
export type LocationPhotoView = ReturnType<typeof photoView>;

/** The Locations list: every place with what it has and what it's missing. */
export async function listLocations(): Promise<Result<{ setUp: boolean; locations: { slug: string; name: string; region: string | null; active: boolean; photos: number; livePhotos: number; hasCover: boolean; courses: number }[] }>> {
  const db = createSupabaseServiceRoleClient();
  const places = await db.from("golf_destinations").select("slug, name, region, active").order("name");
  if (missingTable(places.error)) return { ok: true, value: { setUp: false, locations: [] } };
  if (places.error) return fail(500, "Couldn't load locations. Try again.");
  const [photos, courses] = await Promise.all([
    db.from("location_photos").select("destination, status, scheduled_at, is_cover"),
    db.from("golf_destination_courses").select("destination"),
  ]);
  const setUp = !missingTable(photos.error);
  const now = new Date();
  const photoRows = (setUp ? photos.data ?? [] : []) as { destination: string; status: PhotoStatus; scheduled_at: string | null; is_cover: boolean }[];
  const courseRows = (courses.data ?? []) as { destination: string }[];
  return { ok: true, value: { setUp, locations: (places.data as { slug: string; name: string; region: string | null; active: boolean }[]).map((p) => {
    const mine = photoRows.filter((r) => r.destination === p.slug);
    const live = mine.filter((r) => photoLiveNow({ status: r.status, scheduledAt: r.scheduled_at }, now));
    return { ...p, photos: mine.length, livePhotos: live.length, hasCover: live.some((r) => r.is_cover), courses: courseRows.filter((r) => r.destination === p.slug).length };
  }) } };
}

/** One place: overview, every photo with its labels, and the ranked courses. */
export async function getLocation(slug: string) {
  const db = createSupabaseServiceRoleClient();
  const place = await db.from("golf_destinations").select(PLACE_COLUMNS).eq("slug", slug).maybeSingle();
  if (missingTable(place.error)) return fail(409, NOT_SET_UP);
  if (place.error) return fail(500, "Couldn't load this location. Try again.");
  const row = place.data as PlaceRow | null;
  if (!row) return fail(404, "No location with that name.");
  const [photos, courses] = await Promise.all([
    db.from("location_photos").select(PHOTO_COLUMNS).eq("destination", slug).order("is_cover", { ascending: false }).order("created_at", { ascending: false }),
    db.from("golf_destination_courses").select("rank, name, blurb, course_ref").eq("destination", slug).order("rank"),
  ]);
  const now = new Date();
  return { ok: true as const, value: {
    photosSetUp: !missingTable(photos.error),
    location: { slug: row.slug, name: row.name, short: row.short, region: row.region, lat: row.lat, lng: row.lng, radiusMiles: Number(row.radius_miles),
      intro: row.intro ?? "", bestMonths: row.best_months ?? "", airport: row.airport ?? "", tags: row.tags ?? [], active: row.active },
    photos: ((photos.data ?? []) as PhotoRow[]).map((p) => photoView(p, row, now)),
    courses: ((courses.data ?? []) as { rank: number; name: string; blurb: string | null; course_ref: string | null }[]).map((c) => ({ name: c.name, blurb: c.blurb ?? "", courseRef: c.course_ref })),
  } };
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Overview + On/Off. */
export async function updateLocation(slug: string, body: Record<string, unknown>): Promise<Result<null>> {
  const name = text(body.name, 80), short = text(body.short, 40);
  const radius = Number(body.radiusMiles);
  if (!name || !short) return fail(400, "Name and short name are required.");
  if (!(radius >= 1 && radius <= 100)) return fail(400, "Circle size must be 1 to 100 miles.");
  const { error } = await createSupabaseServiceRoleClient().from("golf_destinations").update({
    name, short, radius_miles: radius, intro: text(body.intro, 1200) || null, best_months: text(body.bestMonths, 80) || null,
    airport: text(body.airport, 80) || null, tags: cleanTags(body.tags), active: body.active !== false, updated_at: new Date().toISOString(),
  }).eq("slug", slug);
  if (error) return missingTable(error) ? fail(409, NOT_SET_UP) : fail(500, "Couldn't save. Try again.");
  return { ok: true, value: null };
}

/** The ranked course list (3–10, in the order given). */
export async function saveCourses(slug: string, raw: unknown): Promise<Result<null>> {
  const list = (Array.isArray(raw) ? raw : []).map((c) => ({ name: text((c as Record<string, unknown>)?.name, 120), blurb: text((c as Record<string, unknown>)?.blurb, 200),
    courseRef: text((c as Record<string, unknown>)?.courseRef, 80) || null })).filter((c) => c.name);
  if (list.length < 3 || list.length > 10) return fail(400, "A place lists 3 to 10 courses.");
  const db = createSupabaseServiceRoleClient();
  const del = await db.from("golf_destination_courses").delete().eq("destination", slug);
  if (del.error) return fail(500, "Couldn't save the courses. Try again.");
  const { error } = await db.from("golf_destination_courses").insert(list.map((c, i) => ({ destination: slug, rank: i + 1, name: c.name, blurb: c.blurb || null, course_ref: c.courseRef })));
  return error ? fail(500, "Couldn't save the courses. Try again.") : { ok: true, value: null };
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Shrinks once (1600px WebP + 400px thumb), stores both, saves the row. */
async function storePhoto(slug: string, input: Buffer, details: PhotoInput & { sourceUrl: string | null }, adminId: string): Promise<Result<{ id: string }>> {
  if (input.length > MAX_UPLOAD_BYTES) return fail(413, "That photo is too big. Try a smaller one.");
  let full: { data: Buffer; info: { width: number; height: number } }, thumb: Buffer;
  try {
    full = await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer({ resolveWithObject: true });
    thumb = await sharp(input).rotate().resize({ width: 400, withoutEnlargement: true }).webp({ quality: 68 }).toBuffer();
  } catch {
    return fail(400, "That file isn't a photo we can read. Try a JPEG or PNG.");
  }
  const db = createSupabaseServiceRoleClient();
  const id = randomUUID();
  const path = `${slug}/${id}.webp`, thumbPath = `${slug}/${id}-thumb.webp`;
  const bucket = db.storage.from(DESTINATION_BUCKET);
  const up = await Promise.all([
    bucket.upload(path, full.data, { contentType: "image/webp", cacheControl: "604800", upsert: false }),
    bucket.upload(thumbPath, thumb, { contentType: "image/webp", cacheControl: "604800", upsert: false }),
  ]);
  if (up.some((u) => u.error)) { await bucket.remove([path, thumbPath]); return fail(500, "Couldn't upload the photo. Try again."); }
  const { error } = await db.from("location_photos").insert({
    id, destination: slug, path, thumb_path: thumbPath, width: full.info.width, height: full.info.height, credit: details.credit, license: details.license,
    source: details.source, source_url: details.sourceUrl, course_name: details.courseName, status: details.status, scheduled_at: details.scheduledAt,
    tags: details.tags, created_by: adminId,
  });
  if (error) { await bucket.remove([path, thumbPath]); return missingTable(error) ? fail(409, NOT_SET_UP) : fail(500, "Couldn't save the photo. Try again."); }
  return { ok: true, value: { id } };
}

export function addUploadedPhoto(slug: string, file: Buffer, details: PhotoInput, adminId: string) {
  return storePhoto(slug, file, { ...details, sourceUrl: null }, adminId);
}

const COMMONS_HEADERS = { "User-Agent": "BalataLocations/1.0 (balatagolfapp@gmail.com)" };
const strip = (s: unknown) => String(s ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

/** "Add from link": a Wikimedia Commons file page → license checked, credit filled in, then stored like an upload. */
export async function addCommonsPhoto(slug: string, url: string, tags: string[], adminId: string): Promise<Result<{ id: string }>> {
  const title = commonsFileTitle(url);
  if (!title) return fail(400, "Paste a Wikimedia Commons file link (commons.wikimedia.org/wiki/File:…).");
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  for (const [k, v] of Object.entries({ action: "query", format: "json", titles: title, prop: "imageinfo", iiprop: "url|extmetadata" })) api.searchParams.set(k, v);
  try {
    const meta = await fetch(api, { headers: COMMONS_HEADERS }).then((r) => r.json()) as { query?: { pages?: Record<string, { imageinfo?: { url: string; descriptionurl: string; extmetadata?: Record<string, { value?: string }> }[] }> } };
    const info = Object.values(meta.query?.pages ?? {})[0]?.imageinfo?.[0];
    if (!info) return fail(404, "Couldn't find that photo on Commons.");
    const shortName = strip(info.extmetadata?.LicenseShortName?.value);
    const license = licenseFromCommons(shortName);
    if (!license) return fail(400, `We can't use this photo: its license (${shortName || "unknown"}) doesn't allow it.`);
    const artist = strip(info.extmetadata?.Artist?.value) || "Unknown photographer";
    const file = await fetch(info.url.split("?")[0], { headers: COMMONS_HEADERS });
    if (!file.ok) return fail(502, "Couldn't download that photo. Try again.");
    return storePhoto(slug, Buffer.from(await file.arrayBuffer()), {
      credit: `Photo: ${artist}, ${shortName}`.slice(0, 200), license, source: "free", status: "live", scheduledAt: null, tags, courseName: null, sourceUrl: info.descriptionurl,
    }, adminId);
  } catch {
    return fail(502, "Couldn't reach Wikimedia Commons. Try again.");
  }
}

/** Edit a photo: status / schedule, credit, tags, and ★ cover (the old cover loses its star first). */
export async function updatePhoto(slug: string, id: string, body: Record<string, unknown>): Promise<Result<null>> {
  const db = createSupabaseServiceRoleClient();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) {
    if (!["draft", "scheduled", "live", "off"].includes(String(body.status))) return fail(400, "Unknown status.");
    patch.status = body.status;
    const when = typeof body.scheduledAt === "string" && !Number.isNaN(Date.parse(body.scheduledAt)) ? new Date(body.scheduledAt).toISOString() : null;
    if (body.status === "scheduled" && !when) return fail(400, "Pick the date and time it should go live.");
    patch.scheduled_at = body.status === "scheduled" ? when : null;
  }
  if (body.credit !== undefined) { const credit = text(body.credit, 200); if (!credit) return fail(400, "A photo needs a credit line."); patch.credit = credit; }
  if (body.tags !== undefined) patch.tags = cleanTags(body.tags);
  if (body.courseName !== undefined) patch.course_name = text(body.courseName, 120) || null;
  if (body.cover === true) {
    const clear = await db.from("location_photos").update({ is_cover: false }).eq("destination", slug).eq("is_cover", true).neq("id", id);
    if (clear.error) return fail(500, "Couldn't change the cover. Try again.");
    patch.is_cover = true;
  } else if (body.cover === false) patch.is_cover = false;
  const { error } = await db.from("location_photos").update(patch).eq("id", id).eq("destination", slug);
  return error ? fail(500, "Couldn't save the photo. Try again.") : { ok: true, value: null };
}

/** Delete a photo: the row and both files. */
export async function deletePhoto(slug: string, id: string): Promise<Result<null>> {
  const db = createSupabaseServiceRoleClient();
  const { data, error } = await db.from("location_photos").delete().eq("id", id).eq("destination", slug).select("path, thumb_path").maybeSingle();
  if (error) return fail(500, "Couldn't delete the photo. Try again.");
  const row = data as { path: string; thumb_path: string | null } | null;
  if (row) await db.storage.from(DESTINATION_BUCKET).remove([row.path, ...(row.thumb_path ? [row.thumb_path] : [])]);
  return { ok: true, value: null };
}
