import { StyleSheet, type ViewStyle } from "react-native";
import { colors, radius } from "~/lib/theme.ts";

/**
 * The see-through card over the Fairway Background: the middle 60% of the screen (top 20% → 80%), 24 px from each side
 * (owner 2026-12-08). Friends, Join and my friend QR all use it, so they line up exactly. Fixed size in every state.
 */
export const CARD_TOP = 0.2;
export const CARD_HEIGHT = 0.6;
export const CARD_SIDE = 24;

export const cardFrame = (screenHeight: number): ViewStyle => ({ top: screenHeight * CARD_TOP, height: screenHeight * CARD_HEIGHT });

export const cardStyles = StyleSheet.create({
  card: { position: "absolute", left: CARD_SIDE, right: CARD_SIDE, borderRadius: radius.card, backgroundColor: "rgba(18,60,45,0.88)", borderWidth: 1, borderColor: colors.tripBorder, overflow: "hidden" },
});
