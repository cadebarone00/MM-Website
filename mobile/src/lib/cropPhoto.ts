import type { CropRect } from "~/lib/photoCrop.ts";

export type CroppedPhoto = { uri: string; name: string; type: string; bytes: number | null };

/** Cuts the circle's square out of the photo and makes it small (512 px JPEG, same as shrinkPhoto). Null = couldn't. */
export async function cropToCircle(uri: string, rect: CropRect): Promise<CroppedPhoto | null> {
  try {
    const { ImageManipulator, SaveFormat } = await import("expo-image-manipulator");
    const image = await ImageManipulator.manipulate(uri).crop(rect).resize({ width: Math.min(512, rect.width) }).renderAsync();
    const saved = await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
    return { uri: saved.uri, name: "photo.jpg", type: "image/jpeg", bytes: await fileBytes(saved.uri) };
  } catch {
    return null;
  }
}

/** A local file's size in bytes, or null when the phone won't say. */
export async function fileBytes(uri: string): Promise<number | null> {
  try { return (await (await fetch(uri)).blob()).size || null; } catch { return null; }
}
