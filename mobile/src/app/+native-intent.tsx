import { appPathFromQrUrl } from "@/lib/platform/qrLinks";
import { openAppPath } from "~/lib/openAppLink.ts";
import { islandLinkPath } from "~/lib/pushRoutes.ts";

/**
 * Links from outside the app (expo-router's hook). A QR invite link scanned with the phone's Camera
 * (https://www.themaroon.site/..., spec "QR Invites" 2026-12-08) opens its join / add-friend screen. A tapped Live
 * Activity sends themaroon://golf-trips/<id>/round (spec "Live Activity S4b"): it opens that trip round. Every other
 * link goes through unchanged.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    const open = openAppPath(path);
    if (open) return open;
    const qr = appPathFromQrUrl(path);
    if (qr) return qr;
    return islandLinkPath(path);
  } catch { return path; }
}
