/** A place in the phone's own maps app: Apple Maps on iPhone, the maps app picker (geo:) on Android. */
export function mapsUrl(place: string, os: string): string {
  const q = encodeURIComponent(place.trim());
  return os === "ios" ? `https://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`;
}
