/**
 * Reads what kind of picture a file really is (PNG, JPEG or WebP) and its width and height from its first bytes, the
 * way the file itself says, never from its name. Null for anything else, or for a file cut short.
 */
export type ImageKind = "png" | "jpeg" | "webp";
export interface ImageSize { kind: ImageKind; width: number; height: number; contentType: string }

const ascii = (b: Uint8Array, at: number, text: string) => b.length >= at + text.length && [...text].every((ch, i) => b[at + i] === ch.charCodeAt(0));
const be16 = (b: Uint8Array, at: number) => (b[at] << 8) | b[at + 1];
const be32 = (b: Uint8Array, at: number) => ((b[at] << 24) >>> 0) + (b[at + 1] << 16) + (b[at + 2] << 8) + b[at + 3];
const le16 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8);
const le24 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);
const sized = (kind: ImageKind, width: number, height: number): ImageSize | null =>
  width > 0 && height > 0 ? { kind, width, height, contentType: kind === "png" ? "image/png" : kind === "jpeg" ? "image/jpeg" : "image/webp" } : null;

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** JPEG markers that start a frame and carry its size (every SOF except the DHT/JPG/DAC ones that share the range). */
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function png(b: Uint8Array) {
  if (b.length < 24 || !PNG.every((v, i) => b[i] === v) || !ascii(b, 12, "IHDR")) return null;
  return sized("png", be32(b, 16), be32(b, 20));
}

function jpeg(b: Uint8Array) {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let at = 2;
  while (at + 4 <= b.length) {
    if (b[at] !== 0xff) return null;
    const marker = b[at + 1];
    if (marker === 0xff) { at++; continue; }                                    // fill bytes
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { at += 2; continue; } // no length
    if (marker === 0xd9 || marker === 0xda) return null;                       // image data reached with no size
    const length = be16(b, at + 2);
    if (length < 2) return null;
    if (SOF.has(marker)) return at + 9 <= b.length ? sized("jpeg", be16(b, at + 7), be16(b, at + 5)) : null;
    at += 2 + length;
  }
  return null;
}

function webp(b: Uint8Array) {
  if (b.length < 30 || !ascii(b, 0, "RIFF") || !ascii(b, 8, "WEBP")) return null;
  if (ascii(b, 12, "VP8 ")) {
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return null;
    return sized("webp", le16(b, 26) & 0x3fff, le16(b, 28) & 0x3fff);
  }
  if (ascii(b, 12, "VP8L")) {
    if (b[20] !== 0x2f) return null;
    const bits = (b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)) >>> 0;
    return sized("webp", (bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
  }
  if (ascii(b, 12, "VP8X")) return sized("webp", le24(b, 24) + 1, le24(b, 27) + 1);
  return null;
}

export function readImageSize(bytes: Uint8Array): ImageSize | null {
  return png(bytes) ?? jpeg(bytes) ?? webp(bytes);
}
