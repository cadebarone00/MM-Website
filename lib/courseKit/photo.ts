import type { Position } from "../platform/golfGps/courseMap/features";

/**
 * The real aerial photo that surrounds the animated course: US government photos (USGS The National Map), free and
 * public domain, the same two services the Map tab traces on. Never any other provider's imagery.
 * "wide" answers fast and is right for a whole course; "sharp" is about 30 cm a pixel and slow, for one hole.
 */
const SERVICES = {
  wide: "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export",
  sharp: "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage",
} as const;
export const PHOTO_CREDIT = "Imagery: USGS The National Map";

const METERS = Math.PI * 6371008.8 / 180;
type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number };
export type PhotoRequest = { url: string; west: number; south: number; east: number; north: number; width: number; height: number; bounds: Bounds };

/**
 * The address of one photo covering an area given in kit meters (same origin and math as buildKitModel).
 * These servers quietly widen the area when the picture's shape and the area's shape differ, which puts every pixel in
 * the wrong place. So the pixels are made square in degrees and the area is rebuilt from the whole-pixel size.
 */
export function photoRequest(bounds: Bounds, origin: Position, maxPixels: number, service: keyof typeof SERVICES): PhotoRequest | null {
  if (!(bounds.maxX > bounds.minX) || !(bounds.maxZ > bounds.minZ) || !(maxPixels >= 2)) return null;
  const cos = Math.cos(origin[1] * Math.PI / 180);
  const west = bounds.minX / (METERS * cos) + origin[0], north = -bounds.minZ / METERS + origin[1];
  const wide = (bounds.maxX - bounds.minX) / (METERS * cos), tall = (bounds.maxZ - bounds.minZ) / METERS;
  const pixel = Math.max(wide, tall) / maxPixels, width = Math.max(2, Math.ceil(wide / pixel - 1e-9)), height = Math.max(2, Math.ceil(tall / pixel - 1e-9));
  const east = west + width * pixel, south = north - height * pixel;
  return {
    url: `${SERVICES[service]}?bbox=${west},${south},${east},${north}&bboxSR=4326&imageSR=4326&size=${width},${height}&format=jpg&f=image`,
    west, south, east, north, width, height,
    bounds: { minX: bounds.minX, maxX: bounds.minX + width * pixel * METERS * cos, minZ: bounds.minZ, maxZ: bounds.minZ + height * pixel * METERS },
  };
}
