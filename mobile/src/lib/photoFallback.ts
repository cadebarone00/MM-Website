/** Only upload an unconverted file when its actual type is supported by the photo service. */
export function supportedPhotoType(name?: string | null, mime?: string | null): string | null {
  if (mime) return ["image/jpeg", "image/png", "image/webp"].includes(mime.toLowerCase()) ? mime.toLowerCase() : null;
  const ext = name?.split(".").pop()?.toLowerCase();
  return ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : null;
}
