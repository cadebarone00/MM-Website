/** Fetch helper for HQ → Courses → Locations. Every failure becomes an Error whose message can be shown as is. */
export const LOCATION_API = "/api/admin/locations";

export async function locationApi<T>(path: string, init?: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; form?: FormData }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${LOCATION_API}${path}`, {
      method: init?.method ?? "GET", cache: "no-store",
      ...(init?.form ? { body: init.form } : init?.body !== undefined ? { body: JSON.stringify(init.body), headers: { "Content-Type": "application/json" } } : {}),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null) as (T & { error?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.error ?? (response.status === 413 ? "That photo is too big. Try a smaller one." : "Something went wrong. Try again."));
  return data;
}

/**
 * Shrinks a picked photo in the browser before upload (≤ 2000px JPEG), so big iPhone photos never hit the upload size
 * limit. iPhone Safari already hands HEIC photos over as JPEG. The server makes the final WebP + thumbnail.
 */
export async function shrinkForUpload(file: File): Promise<Blob> {
  const MAX = 2000;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file; // the server still shrinks it (and says so if it's too big)
  }
}
