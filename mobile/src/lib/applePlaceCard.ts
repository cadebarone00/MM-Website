import { requireOptionalNativeModule } from "expo";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

/**
 * Apple's own Maps place card inside Balata (spec "Golf Trip Home, Apple look", Phase 4): photos, ratings + reviews from
 * Apple's partners, hours, call, Directions. Apple draws it; we never read that data. Our add-on lives in
 * mobile/modules/apple-place-card. Builds made before it, Android and iPhones older than iOS 18 → `placeCardReady` is false
 * and the app keeps "Open in Maps" instead (never a crash).
 */
type Native = {
  isSupported(): boolean;
  show(query: string, latitude: number | null, longitude: number | null): Promise<"shown" | "notFound" | "unsupported">;
  picture?(query: string, latitude: number | null, longitude: number | null, kind: PictureKind): Promise<{ uri: string; source: "lookAround" | "satellite" } | null | undefined>;
};
const native = Platform.OS === "ios" ? requireOptionalNativeModule<Native>("ApplePlaceCard") : null;

/** True when this build has the add-on (shown in the Trip simulator). */
export const placeCardBuilt = native !== null;

/** True when this phone can show Apple's card (add-on built + iOS 18+). */
export const placeCardReady = (() => { try { return native?.isSupported() ?? false; } catch { return false; } })();

export type PlaceCardResult = "shown" | "notFound" | "unavailable";

/** Shows the card for a place. With a spot, Apple's closest match within 150 m; without, its best match for the words. */
export async function showApplePlaceCard(query: string, spot?: { latitude: number; longitude: number } | null): Promise<PlaceCardResult> {
  if (!native || !placeCardReady || !query.trim()) return "unavailable";
  try {
    const result = await native.show(query.trim(), spot?.latitude ?? null, spot?.longitude ?? null);
    return result === "shown" ? "shown" : result === "notFound" ? "notFound" : "unavailable";
  } catch {
    return "unavailable";
  }
}

// ——— Free Apple pictures for our own screens (spec "Itinerary plan page with a picture")

/** "street" = Apple Look Around (the building from the street); "satellite" = Apple's overhead photo (tee times). */
export type PictureKind = "street" | "satellite";
export type PlacePicture = { uri: string; credit: string };

/** True when this build can make Apple pictures (iPhone, new build). */
export const picturesBuilt = typeof native?.picture === "function";

const made = new Map<string, Promise<PlacePicture | null>>();

/** Apple's picture of a place, made once per app open and reused (free: Apple makes it on the phone). null = none. */
export function applePicture(query: string, kind: PictureKind, spot?: { latitude: number; longitude: number } | null): Promise<PlacePicture | null> {
  const words = query.trim();
  if (!native?.picture || !words) return Promise.resolve(null);
  const key = `${kind}|${words}|${spot?.latitude ?? ""},${spot?.longitude ?? ""}`;
  let job = made.get(key);
  if (!job) {
    job = native.picture(words, spot?.latitude ?? null, spot?.longitude ?? null, kind)
      .then((r) => r?.uri ? { uri: r.uri, credit: r.source === "satellite" ? "Satellite · Apple Maps" : "Look Around · Apple Maps" } : null)
      .catch(() => null);
    made.set(key, job);
  }
  return job;
}

/** The picture for a screen: undefined while it's being made, null when there's none. */
export function useApplePicture(query: string | null, kind: PictureKind): PlacePicture | null | undefined {
  const [picture, setPicture] = useState<PlacePicture | null | undefined>(picturesBuilt && query ? undefined : null);
  useEffect(() => {
    if (!picturesBuilt || !query) { setPicture(null); return; }
    let live = true;
    setPicture(undefined);
    void applePicture(query, kind).then((p) => { if (live) setPicture(p); });
    return () => { live = false; };
  }, [query, kind]);
  return picture;
}
