import { appPathFromQrUrl } from "@/lib/platform/qrLinks";

/** What a scanned QR code does in the app's scanner (QR Invites, spec 2026-12-08): open our screen, or say it isn't ours. */
export function scanResult(data: string): { path: string } | { error: "not_ours" } {
  const path = appPathFromQrUrl(data);
  return path ? { path } : { error: "not_ours" };
}
