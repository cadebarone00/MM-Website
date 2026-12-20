import { SPONSOR_LIMITS } from "@/lib/courseKit/sponsors";
import { COURSE_API } from "../courses/courseApi";

/** The kinds of file HQ takes. An SVG is turned into a PNG here, in the browser, before it is sent: only pictures are stored. */
export const ART_ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg";
/** How big an SVG is drawn on its long side when it becomes a PNG. */
const SVG_LONG_SIDE = 2048;

const isSvg = (file: File) => file.type === "image/svg+xml" || /\.svg$/i.test(file.name);

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That picture couldn't be opened. Try another file."));
    image.src = url;
  });
}

/** An SVG's own shape, from its width and height, else its viewBox. Null when it says neither. */
export function svgShape(text: string): { w: number; h: number } | null {
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0] ?? "";
  const number = (name: string) => { const m = new RegExp(`\\s${name}\\s*=\\s*["']\\s*([\\d.]+)(px)?\\s*["']`, "i").exec(tag); return m ? Number(m[1]) : NaN; };
  const w = number("width"), h = number("height");
  if (w > 0 && h > 0) return { w, h };
  const box = /\bviewBox\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1].trim().split(/[\s,]+/).map(Number);
  return box && box.length === 4 && box[2] > 0 && box[3] > 0 ? { w: box[2], h: box[3] } : null;
}

/**
 * The SVG redrawn `longSide` pixels on its long side: its own width and height swapped for the new ones, so every
 * browser draws it at full size, sharp. Without a viewBox a bigger size would only add empty space, so one is added from
 * the SVG's own size. Null when the SVG doesn't say how big it is.
 */
export function sizedSvg(text: string, longSide: number): { text: string; w: number; h: number } | null {
  const shape = svgShape(text);
  if (!shape) return null;
  const scale = longSide / Math.max(shape.w, shape.h), w = Math.max(1, Math.round(shape.w * scale)), h = Math.max(1, Math.round(shape.h * scale));
  const sized = text.replace(/<svg\b([^>]*?)(\/?)>/i, (_all, attrs: string, selfClosing: string) => {
    const kept = attrs.replace(/\s(width|height)\s*=\s*["'][^"']*["']/gi, "");
    const box = /\bviewBox\s*=/i.test(kept) ? "" : ` viewBox="0 0 ${shape.w} ${shape.h}"`;
    return `<svg${kept}${box} width="${w}" height="${h}"${selfClosing}>`;
  });
  return { text: sized, w, h };
}

/** Draws an SVG onto a canvas, 2048 px on its long side, and hands back a PNG of it. */
async function svgToPng(file: File): Promise<File> {
  const ready = sizedSvg(await file.text(), SVG_LONG_SIDE);
  if (!ready) throw new Error("That SVG doesn't say how big it is (no width and height, and no viewBox). Save it again with a size.");
  const { w, h } = ready;
  const url = URL.createObjectURL(new Blob([ready.text], { type: "image/svg+xml" }));
  try {
    const image = await loadImage(url);
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    canvas.getContext("2d")!.drawImage(image, 0, 0, w, h);
    const blob = await canvasBlob(canvas, "image/png");
    if (!blob) throw new Error("That SVG couldn't be turned into a picture. Try a PNG instead.");
    return new File([blob], file.name.replace(/\.svg$/i, "") + ".png", { type: "image/png" });
  } finally { URL.revokeObjectURL(url); }
}

/** The canvas as a picture file's bytes, or null when the browser refuses (some SVGs lock the canvas). */
function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => { try { canvas.toBlob(resolve, type, quality); } catch { resolve(null); } });
}

/**
 * A JPG drawn again the way the browser shows it. A phone photo can be saved sideways with a "turn me" note; drawing it
 * turns it for real, so its saved width and height are right, and drops the photo's hidden details (such as where it
 * was taken) before it goes into a public folder. Also brought down to the biggest side the server takes.
 */
async function redrawnJpeg(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, SPONSOR_LIMITS.artSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await canvasBlob(canvas, "image/jpeg", 0.92);
    if (!blob) throw new Error("That picture couldn't be read. Try a PNG instead.");
    return new File([blob], file.name, { type: "image/jpeg" });
  } finally { URL.revokeObjectURL(url); }
}

/**
 * Gets a picked file ready to send: PNG, JPG and WebP as they are, an SVG turned into a PNG. Also hands back its width
 * and height for the preview. Throws an Error whose message can be shown as is.
 */
export async function prepareArtwork(file: File): Promise<{ file: File; width: number; height: number }> {
  if (file.size > SPONSOR_LIMITS.artBytes) throw new Error("That picture is bigger than 4 MB. Try a smaller one.");
  const ready = isSvg(file) ? await svgToPng(file) : file.type === "image/jpeg" ? await redrawnJpeg(file) : file;
  if (!/^image\/(png|jpeg|webp)$/.test(ready.type)) throw new Error("The artwork must be a PNG, JPG, WebP or SVG picture.");
  if (ready.size > SPONSOR_LIMITS.artBytes) throw new Error("That picture is bigger than 4 MB once it is ready to upload. Try a simpler one.");
  const url = URL.createObjectURL(ready);
  try {
    const image = await loadImage(url);
    return { file: ready, width: image.naturalWidth, height: image.naturalHeight };
  } finally { URL.revokeObjectURL(url); }
}

/** Sends a sponsor form (or a removal) to the HQ API. Every failure becomes an Error whose message can be shown as is. */
export async function sponsorApi<T>(path: string, method: "GET" | "POST" | "PUT" | "DELETE", form?: FormData): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${COURSE_API}/sponsors${path}`, { method, cache: "no-store", ...(form && { body: form }) });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null) as (T & { error?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.error ?? "Something went wrong. Try again.");
  return data;
}
