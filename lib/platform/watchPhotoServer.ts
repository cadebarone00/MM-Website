import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "@/lib/profile/profilePhoto";
import { isPhotoFile, photoFile } from "./watchPhotos";

/** One player's photo for a watch code: only accepted players of that trip, and only while the code still works. */
export async function loadWatchPhoto(code: string, file: string): Promise<Blob | null> {
  if (!isPhotoFile(file)) return null;
  const db = createSupabaseServiceRoleClient();
  const { data: found, error } = await db.rpc("find_watch_code", { p_code: code });
  const trip = found as { kind: string; id: string } | null;
  if (error || trip?.kind !== "trip") return null;
  const { data: members } = await db.from("golf_trip_members").select("profile_id").eq("golf_trip_id", trip.id).eq("invitation_status", "accepted").not("profile_id", "is", null);
  const ids = ((members ?? []) as { profile_id: string }[]).map((m) => m.profile_id);
  if (!ids.length) return null;
  const { data: profiles } = await db.from("profiles").select("avatar_path").in("id", ids);
  const path = ((profiles ?? []) as { avatar_path: string | null }[]).find((p) => photoFile(p.avatar_path) === file)?.avatar_path;
  if (!path) return null;
  const { data: photo } = await db.storage.from(PHOTO_BUCKET).download(path);
  return photo;
}
