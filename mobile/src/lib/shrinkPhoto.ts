/** A profile photo made small before upload (800px JPEG): big phone photos are blocked by the host (over 4.5 MB). */
export async function shrinkPhoto(uri: string): Promise<{ uri: string; name: string; type: string }> {
  try {
    // Older development builds may not have this native module yet. Load it only when needed,
    // so those builds can still open the app and use the existing upload fallback.
    const { ImageManipulator, SaveFormat } = await import("expo-image-manipulator");
    const image = await ImageManipulator.manipulate(uri).resize({ width: 800 }).renderAsync();
    const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
    return { uri: saved.uri, name: "photo.jpg", type: "image/jpeg" };
  } catch {
    return { uri, name: "photo.jpg", type: "image/jpeg" };
  }
}
