import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActionSheetIOS, Platform, Share, StyleSheet, View } from "react-native";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import { instagramStoryReady, shareToInstagramStory } from "~/lib/storyShare.ts";
import { isFullStory, stickerBackground, type StickerData } from "~/lib/storySticker.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { CARD_HEIGHT, CARD_WIDTH, RoundShareCard } from "./RoundShareCard.tsx";
import { StorySticker } from "./StorySticker.tsx";

/**
 * The Share button's menu (spec "Integrations pack", Parts 1 + 1b). When Instagram can take a story: Apple's menu with
 * "Instagram Story", "More…" and Cancel. Otherwise (Android, older builds, no Instagram) the Share button goes straight
 * to "More…". A round goes as the whole story (the Scorecard card, 1080 × 1920); a match or the standings as a sticker
 * over the player's photo. "More…" = the same picture through the normal share sheet. `fallback` runs if no picture
 * could be made (the recap's own picture).
 *
 * Render `element` inside the same screen / Modal as the button: it draws the picture off-screen only while it's taken.
 */
export function useStoryShare() {
  const colors = useTripColors();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [drawing, setDrawing] = useState<StickerData | null>(null);
  const [instagram, setInstagram] = useState(false);
  useEffect(() => { let live = true; void instagramStoryReady().then((ready) => { if (live) setInstagram(ready); }); return () => { live = false; }; }, []);

  /** Draws the picture off-screen, takes it (PNG) and removes it again. A round is saved at Instagram's 1080 × 1920. */
  const picture = async (data: StickerData): Promise<string> => {
    setDrawing(data);
    try {
      // Two frames and a beat so the picture (and its fonts and logo) is drawn before it's taken.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 80))));
      if (!ref.current) throw new Error("picture not drawn");
      return await captureRef(ref, isFullStory(data) ? { format: "png", quality: 1, width: 1080, height: 1920 } : { format: "png", quality: 1 });
    } finally {
      setDrawing(null);
    }
  };

  /** The picture through the normal share sheet (Messages, Snapchat, Save Image…). */
  const sharePicture = async (data: StickerData, fallback?: () => Promise<void>) => {
    let uri: string;
    try { uri = await picture(data); } catch { if (fallback) await fallback(); return; }
    try {
      if (Platform.OS === "ios") await Share.share({ url: uri });
      else if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share" });
    } catch { /* they closed it */ }
  };

  const toInstagram = async (data: StickerData, fallback?: () => Promise<void>) => {
    let uri: string;
    try { uri = await picture(data); } catch { await sharePicture(data, fallback); return; }
    const result = await shareToInstagramStory(isFullStory(data) ? { background: uri } : { sticker: uri, fade: stickerBackground(data, colors.maroon900) });
    if (result !== "opened") await sharePicture(data, fallback);
  };

  /** What the Share button calls. */
  const share = (data: StickerData, fallback?: () => Promise<void>) => {
    if (Platform.OS !== "ios" || !instagram) { void sharePicture(data, fallback); return; }
    ActionSheetIOS.showActionSheetWithOptions(
      { options: ["Instagram Story", "More…", "Cancel"], cancelButtonIndex: 2 },
      (index) => { if (index === 0) void toInstagram(data, fallback); else if (index === 1) void sharePicture(data, fallback); },
    );
  };

  const element = drawing
    ? <View style={styles.offscreen} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View ref={ref} collapsable={false} style={isFullStory(drawing) ? styles.full : styles.clear}>
          {drawing.kind === "round" ? <RoundShareCard data={drawing} /> : <StorySticker data={drawing} />}
        </View>
      </View>
    : null;

  return { share, element, busy: drawing !== null, instagram };
}

const styles = StyleSheet.create({
  // Drawn but out of sight (left of the screen) while the picture is taken.
  offscreen: { position: "absolute", top: 0, left: -10000 },
  clear: { backgroundColor: "transparent" },
  full: { width: CARD_WIDTH, height: CARD_HEIGHT },
});
