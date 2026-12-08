/**
 * Android App Links (QR Invites, spec 2026-12-08): lets QR links open Balata on Android. The fingerprint(s) come from
 * ANDROID_CERT_SHA256 (EAS → credentials → SHA-256), comma-separated. Empty list until that's set.
 */
export function GET() {
  const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return Response.json([{
    relation: ["delegate_permission/common.handle_all_urls"],
    target: { namespace: "android_app", package_name: "site.themaroon.app", sha256_cert_fingerprints: fingerprints },
  }], { headers: { "Cache-Control": "public, max-age=3600" } });
}
