export type BoardAd = { text: string; background: string; color: string; image: string; rotation: "horizontal" | "clockwise" | "counterclockwise"; seconds: number };
export type BoardAds = { left: BoardAd[]; right: BoardAd[] };

/** Only validated, bounded creative content can be published to the app. */
export function parseBoardAds(value: unknown): BoardAds | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const read = (items: unknown): BoardAd[] | null => {
    if (!Array.isArray(items) || items.length > 20) return null;
    const out: BoardAd[] = [];
    for (const item of items) {
      if (!item || typeof item !== "object") return null;
      const x = item as Record<string, unknown>;
      if (typeof x.text !== "string" || x.text.length > 120 || typeof x.background !== "string" || !/^#[0-9a-f]{6}$/i.test(x.background) || typeof x.color !== "string" || !/^#[0-9a-f]{6}$/i.test(x.color) || typeof x.image !== "string" || x.image.length > 2_000_000 || (x.image !== "" && !/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(x.image)) || !["horizontal", "clockwise", "counterclockwise"].includes(String(x.rotation)) || !Number.isInteger(x.seconds) || Number(x.seconds) < 1 || Number(x.seconds) > 3600) return null;
      out.push({ text: x.text, background: x.background, color: x.color, image: x.image, rotation: x.rotation as BoardAd["rotation"], seconds: x.seconds as number });
    }
    return out;
  };
  const left = read(input.left), right = read(input.right);
  return left && right ? { left, right } : null;
}

/** The fallback event/Balata panel takes one turn in each rotation. */
export function activeBoardAd(ads: BoardAd[], seconds: number): BoardAd | null {
  const total = 8 + ads.reduce((sum, ad) => sum + ad.seconds, 0);
  let at = ((Math.floor(seconds) % total) + total) % total;
  if (at < 8) return null;
  at -= 8;
  for (const ad of ads) { if (at < ad.seconds) return ad; at -= ad.seconds; }
  return null;
}

/**
 * Seconds until activeBoardAd's answer can next change: the next slot boundary in the loop (8s fallback panel, then each
 * ad). Null when there are no ads, so the board needs no clock at all (owner 2026-12-22: no sponsors = no ticking).
 */
export function secondsToNextAdChange(ads: BoardAd[], seconds: number): number | null {
  if (!ads.length) return null;
  const total = 8 + ads.reduce((sum, ad) => sum + ad.seconds, 0);
  const at = ((seconds % total) + total) % total;
  let edge = 8;
  if (at < edge) return edge - at;
  for (const ad of ads) { edge += ad.seconds; if (at < edge) return edge - at; }
  return total - at;
}
