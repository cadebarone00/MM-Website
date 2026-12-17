// Which photo licenses Balata may use (spec "Destination snapshots", owner 2026-12-17): free for commercial use, changes
// (cropping) allowed. Never NC (non-commercial: we run ads) or ND (no changes).
const ALLOWED = [/^cc0( 1\.0)?$/, /^public domain$/, /^pd(-\w+)?$/, /^cc by( [1-4]\.\d)?$/, /^cc by-sa( [1-4]\.\d)?$/, /^unsplash license$/, /^permission from (the )?(course|resort)$/];

export function allowedLicense(shortName) {
  const s = String(shortName ?? "").trim().toLowerCase();
  if (!s || /\bnc\b|-nc|\bnd\b|-nd/.test(s)) return false;
  return ALLOWED.some((re) => re.test(s));
}

const stripHtml = (s) => String(s ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

/** "Photo: <author>, <license>" — the credit line under every photo. */
export function creditLine({ artist, license }) {
  const who = stripHtml(artist) || "Unknown photographer";
  return license ? `Photo: ${who}, ${String(license).trim()}` : `Photo: ${who}`;
}
