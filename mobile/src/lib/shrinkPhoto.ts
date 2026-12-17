import { apiUpload } from "~/lib/api.ts";
import { supportedPhotoType } from "~/lib/photoFallback.ts";

type PhotoFile = { uri: string; name: string; type: string };
export type PickedPhoto = { uri: string; name?: string | null; type?: string | null };

/** A profile photo made small before upload (512px JPEG, about 60–100 KB): big enough for every circle in the app, and
 *  small to download for everyone who sees it (docs/architecture/scaling.md; phone photos are often over the 3 MB limit).
 *  `shrunk: false` = this build doesn't have the native shrinker (expo-image-manipulator), so the full photo is sent. */
export async function shrinkPhoto(picked: PickedPhoto): Promise<(PhotoFile & { shrunk: boolean }) | null> {
  try {
    // Older builds may not have this native module. Load it only when needed so those builds still open.
    const { ImageManipulator, SaveFormat } = await import("expo-image-manipulator");
    const image = await ImageManipulator.manipulate(picked.uri).resize({ width: 512 }).renderAsync();
    const saved = await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
    return { uri: saved.uri, name: "photo.jpg", type: "image/jpeg", shrunk: true };
  } catch {
    const type = supportedPhotoType(picked.name, picked.type);
    return type ? { uri: picked.uri, name: picked.name || `photo.${type === "image/jpeg" ? "jpg" : type.slice(6)}`, type, shrunk: false } : null;
  }
}

export const UPDATE_APP_FOR_PHOTOS = "That photo is too big for this version of the app. Update Balata in TestFlight, then try again.";

/** Shrinks then uploads my profile photo (POST /api/account/photo). Returns the saved photo's link, or a plain error. */
export async function uploadProfilePhoto(picked: PickedPhoto): Promise<{ ok: true; url: string | null } | { ok: false; error: string }> {
  const photo = await shrinkPhoto(picked);
  if (!photo) return { ok: false, error: "Couldn’t prepare that photo. Try a different photo or a screenshot." };
  const { shrunk, ...file } = photo;
  let reply: Awaited<ReturnType<typeof apiUpload<{ url?: string }>>>;
  try { reply = await apiUpload<{ url?: string }>("/api/account/photo", file); }
  catch { return { ok: false, error: "Couldn’t upload your photo. Check your connection and try again." }; }
  if (reply.ok) return { ok: true, url: typeof reply.body.url === "string" ? reply.body.url : null };
  const tooBig = reply.code === "too_big" || /too big/i.test(reply.error ?? "");
  if (tooBig && !shrunk) return { ok: false, error: UPDATE_APP_FOR_PHOTOS };
  return { ok: false, error: reply.error || "Couldn't upload that photo. Try again." };
}
