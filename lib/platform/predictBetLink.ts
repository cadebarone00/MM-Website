/**
 * A Predict bet in a notification link (owner 2026-12-08): `/golf-trips/<trip>/predict/<bet>/<side>`, the bet's key in
 * base64url (notification links allow only letters, digits and a few marks). Pure, no Buffer / atob: runs on the server
 * and the phone alike.
 */
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const utf8 = (text: string): number[] => Array.from(unescape(encodeURIComponent(text)), (c) => c.charCodeAt(0));

export function encodeBetKey(key: string): string {
  const bytes = utf8(key);
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b = 0, c = 0] = bytes.slice(i, i + 3), n = (a << 16) | (b << 8) | c;
    out += ABC[(n >> 18) & 63] + ABC[(n >> 12) & 63] + (i + 1 < bytes.length ? ABC[(n >> 6) & 63] : "") + (i + 2 < bytes.length ? ABC[n & 63] : "");
  }
  return out;
}

/** The bet key back, or null when it isn't a valid encoded key. */
export function decodeBetKey(code: string): string | null {
  if (!/^[A-Za-z0-9_-]{1,600}$/.test(code)) return null;
  const bytes: number[] = [];
  for (let i = 0; i < code.length; i += 4) {
    const chunk = code.slice(i, i + 4), n = Array.from(chunk).reduce((acc, ch, j) => acc | (ABC.indexOf(ch) << (18 - 6 * j)), 0);
    bytes.push((n >> 16) & 255);
    if (chunk.length > 2) bytes.push((n >> 8) & 255);
    if (chunk.length > 3) bytes.push(n & 255);
  }
  try { return decodeURIComponent(bytes.map((b) => `%${b.toString(16).padStart(2, "0")}`).join("")); } catch { return null; }
}

export const predictBetLink = (tripId: string, key: string, outcome: number) => `/golf-trips/${tripId}/predict/${encodeBetKey(key)}/${outcome}`;
