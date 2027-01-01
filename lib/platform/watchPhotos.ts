/**
 * Profile pictures on Balata Live (owner 2026-12-31: "allow it to load the profile pictures"). A stored photo's address
 * holds the player's account id, which visitors never get, so they load it through /api/watch/<code>/photo/<file> instead.
 * `file` is only the upload time ("1766900000000.jpg"). Pure.
 */
const FILE = /^\d{10,16}\.(jpg|png|webp)$/;
export const PHOTO_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
export const isPhotoFile = (file: string) => FILE.test(file);

/** The file name at the end of a stored photo's path or address; null when it isn't one of ours. */
export function photoFile(path: string | null | undefined): string | null {
  const file = path?.split("/").at(-1) ?? "";
  return isPhotoFile(file) ? file : null;
}

/** The members with photo links a visitor may have. `site` = "" keeps them on this website; the app needs the full address. */
export function watchPhotoLinks<M extends { avatarUrl?: string | null }>(members: M[], code: string, site: string): M[] {
  return members.map((m) => {
    const file = photoFile(m.avatarUrl);
    return { ...m, avatarUrl: file ? `${site}/api/watch/${code}/photo/${file}` : null };
  });
}
