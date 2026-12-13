import { Platform, Share } from "react-native";
import { sharePayload, type ShareRequest } from "./sharePayload.ts";

/** Opens the share sheet. Returns false only when the sheet couldn't open (closing it is fine). */
export async function shareLink(request: ShareRequest): Promise<boolean> {
  try { await Share.share(sharePayload(Platform.OS, request)); return true; }
  catch { return false; }
}

/** Apple's share icon (square with an arrow up). */
export const SHARE_ICON = "square.and.arrow.up" as const;
