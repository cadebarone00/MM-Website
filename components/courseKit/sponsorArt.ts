import * as T from "three";
import { fitArt, type SponsorArt } from "@/lib/courseKit/sponsors";

/**
 * Paints sponsor spots (spec: docs/superpowers/specs/2026-12-20-kit-sponsor-spots-design.md). Each sponsor's artwork is
 * loaded once, however many pieces use it. Until it has loaded, and for good if it can't be, a spot is painted plain:
 * the piece's own color with nothing on it, never a broken picture.
 */

/** Loaded artwork by address. A failed load is not remembered, so the next piece that needs it asks again. */
const settled = new Map<string, HTMLImageElement>();
const loading = new Map<string, Promise<HTMLImageElement | null>>();

export function loadSponsorImage(url: string): Promise<HTMLImageElement | null> {
  const done = settled.get(url);
  if (done !== undefined) return Promise.resolve(done);
  let waiting = loading.get(url);
  if (!waiting) {
    waiting = new Promise<HTMLImageElement | null>((resolve) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => resolve(image.naturalWidth > 0 && image.naturalHeight > 0 ? image : null);
      image.onerror = () => resolve(null);
      image.src = url;
    }).then((image) => { if (image) settled.set(url, image); loading.delete(url); return image; });
    loading.set(url, waiting);
  }
  return waiting;
}

/**
 * Calls `paint` with the sponsor's artwork: at once when it is already loaded, otherwise first with null (plain) and
 * again when it arrives, as long as `live()` still says the piece is there.
 */
export function withSponsorImage(sponsor: SponsorArt, paint: (image: HTMLImageElement | null) => void, live: () => boolean) {
  const now = settled.get(sponsor.artUrl);
  if (now !== undefined) { paint(now); return; }
  paint(null);
  void loadSponsorImage(sponsor.artUrl).then((image) => { if (image && live()) { paint(image); lateArtPainted(); } });
}

const lateArtListeners = new Set<() => void>();
/**
 * For a view that draws only when something changes (the enhanced 3D): called each time artwork that was still loading
 * has just been painted onto a piece, so the view can draw once more. Returns the way to stop listening.
 */
export function onLateArt(listener: () => void) { lateArtListeners.add(listener); return () => { lateArtListeners.delete(listener); }; }
/** Says artwork that arrived late was just painted (see onLateArt). */
export function lateArtPainted() { lateArtListeners.forEach((listener) => listener()); }

/**
 * The artwork's own shape, as the browser shows it. A phone photo can be saved sideways with a "turn me" note that the
 * browser follows, so the loaded picture's size is trusted over the size saved with the sponsor.
 */
function artSize(sponsor: SponsorArt, image: HTMLImageElement) {
  return image.naturalWidth > 0 && image.naturalHeight > 0 ? { artW: image.naturalWidth, artH: image.naturalHeight } : { artW: sponsor.artWidth, artH: sponsor.artHeight };
}

/**
 * Paints one spot inside a canvas: with no picture, the plain color; with one, the sponsor's panel color and the
 * artwork fitted by fitArt (never stretched, centered, repeated along a long spot when `repeat` is on).
 */
export function paintSpot(ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, sponsor: SponsorArt, image: HTMLImageElement | null, plain: string, options: { repeat?: boolean; margin?: number } = {}) {
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = image ? sponsor.panelColor : plain;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  if (image) {
    const fit = fitArt(artSize(sponsor, image), { spotW: box.w, spotH: box.h }, options);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    for (let i = 0; i < fit.count; i++) {
      const cx = box.x + fit.firstX + i * fit.step;
      ctx.drawImage(image, cx - fit.drawW / 2, box.y + (box.h - fit.drawH) / 2, fit.drawW, fit.drawH);
    }
  }
  ctx.restore();
}

/**
 * A long wall's sponsor texture, `widthM` by `heightM`: one copy of the artwork per slot, the slots spread evenly along
 * the wall (the picture holds one slot and repeats), as a grandstand's logos do.
 */
export function sponsorWallTexture(widthM: number, heightM: number, sponsor: SponsorArt, plain: string, live: () => boolean) {
  const fit = fitArt({ artW: sponsor.artWidth, artH: sponsor.artHeight }, { spotW: widthM, spotH: heightM }, { repeat: true });
  const slots = Math.max(1, fit.count), slotM = widthM / slots;
  // Sharp enough to read from the fairway: 512 px for the wall's height, fewer when one slot would pass 2048 px wide.
  // The picture keeps the slot's own shape, so the artwork is never stretched.
  const shape = slotM / Math.max(heightM, 1e-3), H = Math.max(16, Math.round(Math.min(512, 2048 / shape))), W = Math.max(16, Math.round(H * shape));
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!, texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8; texture.wrapS = T.RepeatWrapping; texture.repeat.set(slots, 1);
  withSponsorImage(sponsor, (image) => { paintSpot(ctx, { x: 0, y: 0, w: W, h: H }, sponsor, image, plain); texture.needsUpdate = true; }, live);
  return texture;
}
