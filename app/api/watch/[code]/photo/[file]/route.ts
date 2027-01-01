import { loadWatchPhoto } from "@/lib/platform/watchPhotoServer";
import { PHOTO_TYPES } from "@/lib/platform/watchPhotos";

/** GET: one player's profile picture on Balata Live, without showing whose account it is (lib/platform/watchPhotos.ts). */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string; file: string }> }) {
  const { code, file } = await params;
  const photo = /^W[A-Z0-9]{5}$/i.test(code) ? await loadWatchPhoto(code, file).catch(() => null) : null;
  if (!photo) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  // A new photo gets a new file name, so a phone may keep this one for a day.
  return new Response(photo, { headers: { "Content-Type": PHOTO_TYPES[file.split(".")[1]], "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } });
}
