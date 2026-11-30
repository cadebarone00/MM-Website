import { islandLinkPath } from "~/lib/pushRoutes.ts";

/**
 * Links from outside the app (expo-router's hook). A tapped Live Activity sends themaroon://golf-trips/<id>/round
 * (spec "Live Activity S4b"): it opens that trip round. Every other link goes through unchanged.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try { return islandLinkPath(path); } catch { return path; }
}
