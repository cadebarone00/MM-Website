/** Color wheel math (Trip Home → team color, owner 2026-12-20): angle = hue (0° at the right, clockwise), distance out = how strong, plus a brightness. */
export type Hsv = { h: number; s: number; v: number };

export function hsvToHex({ h, s, v }: Hsv): string {
  const part = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0");
  };
  return `#${part(5)}${part(3)}${part(1)}`;
}

export function hexToHsv(hex: string): Hsv {
  const value = parseInt(hex.slice(1), 16);
  const r = ((value >> 16) & 255) / 255, g = ((value >> 8) & 255) / 255, b = (value & 255) / 255;
  const v = Math.max(r, g, b), c = v - Math.min(r, g, b);
  const h = c === 0 ? 0 : v === r ? ((g - b) / c) * 60 : v === g ? ((b - r) / c) * 60 + 120 : ((r - g) / c) * 60 + 240;
  return { h: (h + 360) % 360, s: v === 0 ? 0 : c / v, v };
}

/** Where a touch on the wheel lands (x / y from its top left); past the rim counts as the rim. */
export function wheelAt(x: number, y: number, radius: number): { h: number; s: number } {
  const dx = x - radius, dy = y - radius;
  return { h: (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(dx, dy) / radius) };
}
/** The other way: where a color's marker sits on the wheel. */
export function wheelSpot({ h, s }: { h: number; s: number }, radius: number): { x: number; y: number } {
  const a = h * Math.PI / 180;
  return { x: radius + Math.cos(a) * s * radius, y: radius + Math.sin(a) * s * radius };
}
