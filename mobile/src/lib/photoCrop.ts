/**
 * Circle cropper math (project_specs.md "Profile Photo simulator" → Circle cropper). The whole photo is drawn to fit a
 * box; a circle sits on top. These helpers keep the circle on the photo and turn it into the square of the original
 * photo to cut out. Plain math only, so it's tested without a phone (photoCrop.test.ts).
 */

export type Size = { width: number; height: number };
export type Circle = { x: number; y: number; r: number }; // centre + radius, in box points
export type Fit = { scale: number; left: number; top: number; width: number; height: number }; // where the photo is drawn
export type CropRect = { originX: number; originY: number; width: number; height: number }; // in photo pixels

/** The smallest circle (zoomed in the most), as a share of the largest one. */
export const MIN_CIRCLE_SHARE = 0.2;

/** Where the photo sits when drawn whole inside the box (centred, nothing cut off). */
export function fitPhoto(photo: Size, box: Size): Fit {
  const scale = Math.min(box.width / photo.width, box.height / photo.height);
  const width = photo.width * scale, height = photo.height * scale;
  return { scale, left: (box.width - width) / 2, top: (box.height - height) / 2, width, height };
}

/** The biggest circle that fits on the photo. */
export function maxRadius(fit: Fit): number {
  return Math.min(fit.width, fit.height) / 2;
}

/** The starting circle: as big as it can be, in the middle of the photo. */
export function startCircle(fit: Fit): Circle {
  return { x: fit.left + fit.width / 2, y: fit.top + fit.height / 2, r: maxRadius(fit) * 0.9 };
}

/** Keeps a circle on the photo: not too big, not too small, never hanging off an edge. */
export function keepOnPhoto(circle: Circle, fit: Fit): Circle {
  const biggest = maxRadius(fit);
  const r = Math.min(biggest, Math.max(biggest * MIN_CIRCLE_SHARE, circle.r));
  const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
  return { r, x: clamp(circle.x, fit.left + r, fit.left + fit.width - r), y: clamp(circle.y, fit.top + r, fit.top + fit.height - r) };
}

/** Distance between two fingers (for pinching). */
export function fingerGap(a: { pageX: number; pageY: number }, b: { pageX: number; pageY: number }): number {
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

/** The square of the original photo inside the circle, in whole pixels, always inside the photo. */
export function cropRect(circle: Circle, fit: Fit, photo: Size): CropRect {
  const side = Math.max(1, Math.min(Math.round((circle.r * 2) / fit.scale), photo.width, photo.height));
  const originX = Math.min(photo.width - side, Math.max(0, Math.round((circle.x - circle.r - fit.left) / fit.scale)));
  const originY = Math.min(photo.height - side, Math.max(0, Math.round((circle.y - circle.r - fit.top) / fit.scale)));
  return { originX, originY, width: side, height: side };
}
