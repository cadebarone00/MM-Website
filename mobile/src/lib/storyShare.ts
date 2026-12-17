import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

/**
 * Share to Instagram Story (spec "Integrations pack", Part 1). Our add-on lives in mobile/modules/story-share (iPhone).
 * Builds made before it, Android, no Instagram on the phone, or no Meta App ID → not ready, and the Share button
 * goes straight to the normal share sheet instead (never a crash). Snapchat comes once its Snap Kit client IDs exist.
 */
type Native = {
  canShareToInstagram(): Promise<boolean>;
  shareToInstagram(stickerUri: string, backgroundUri: string, appId: string, topColor: string, bottomColor: string): Promise<"opened" | "notInstalled" | "failed">;
};
const native = Platform.OS === "ios" ? requireOptionalNativeModule<Native>("StoryShare") : null;

/** Meta app "Balata" (public, not a secret): mobile/.env + EAS env var EXPO_PUBLIC_FACEBOOK_APP_ID. */
const APP_ID = (process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? "").trim();

/** True when this build has the add-on and a Meta App ID (shown in the Building blocks simulator). */
export const storyShareBuilt = native !== null && APP_ID !== "";

/** True when Instagram is on this phone and this build can hand it a sticker. */
export async function instagramStoryReady(): Promise<boolean> {
  if (!native || !APP_ID) return false;
  try { return await native.canShareToInstagram(); } catch { return false; }
}

/**
 * Opens Instagram's story camera. `sticker` = a picture over the player's photo, with `fade` around it; `background` =
 * the whole story. "opened", or "unavailable" (no add-on/app), or "failed".
 */
export async function shareToInstagramStory(picture: { sticker: string; fade: [string, string] } | { background: string }): Promise<"opened" | "unavailable" | "failed"> {
  if (!native || !APP_ID) return "unavailable";
  try {
    const result = "background" in picture
      ? await native.shareToInstagram("", picture.background, APP_ID, "", "")
      : await native.shareToInstagram(picture.sticker, "", APP_ID, picture.fade[0], picture.fade[1]);
    return result === "opened" ? "opened" : result === "notInstalled" ? "unavailable" : "failed";
  } catch {
    return "failed";
  }
}
