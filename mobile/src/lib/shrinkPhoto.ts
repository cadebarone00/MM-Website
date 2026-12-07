import { apiUpload } from "~/lib/api.ts";

type PhotoFile = { uri: string; name: string; type: string };

/** A profile photo made small before upload (800px JPEG): phone photos are usually over the server's 3 MB limit.
 *  `shrunk: false` = this build doesn't have the native shrinker (expo-image-manipulator), so the full photo is sent. */
export async function shrinkPhoto(uri: string): Promise<PhotoFile & { shrunk: boolean }> {
  try {
    // Older builds may not have this native module. Load it only when needed so those builds still open.
    const { ImageManipulator, SaveFormat } = await import("expo-image-manipulator");
    const image = await ImageManipulator.manipulate(uri).resize({ width: 800 }).renderAsync();
    const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
    return { uri: saved.uri, name: "photo.jpg", type: "image/jpeg", shrunk: true };
  } catch {
    return { uri, name: "photo.jpg", type: "image/jpeg", shrunk: false };
  }
}

export const UPDATE_APP_FOR_PHOTOS = "That photo is too big for this version of the app. Update Balata in TestFlight, then try again.";

/** Shrinks then uploads my profile photo (POST /api/account/photo). Returns the saved photo's link, or a plain error. */
export async function uploadProfilePhoto(uri: string): Promise<{ ok: true; url: string | null } | { ok: false; error: string }> {
  const photo = await shrinkPhoto(uri);
  const { shrunk, ...file } = photo;
  const reply = await apiUpload<{ url?: string }>("/api/account/photo", file);
  if (reply.ok) return { ok: true, url: typeof reply.body.url === "string" ? reply.body.url : null };
  const tooBig = reply.code === "too_big" || /too big/i.test(reply.error ?? "");
  if (tooBig && !shrunk) return { ok: false, error: UPDATE_APP_FOR_PHOTOS };
  return { ok: false, error: reply.error || "Couldn't upload that photo. Try again." };
}
