import { StyleSheet, View } from "react-native";
import type { useDragToClose } from "~/components/dragToClose.ts";
import { colors } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * The grab line every slide-up shares (owner 2026-12-06, copied from the player trip profile, which felt right): a 44pt
 * tall, 44pt wide zone centered at the top of the sheet, drawn on top of everything so nothing in the sheet can take the
 * touch first. A full-width drag strip reaches five points below the line and up to the sheet edge.
 * Tap the line, or drag the strip down, to close. Render it as the sheet's last child.
 */
export function SheetGrabber({ drag, color }: { drag: ReturnType<typeof useDragToClose>;
  /** The calm glass sheet's brighter, slightly bigger line (sheetLook.ts, owner 2026-12-23). */ color?: string }) {
  const tripColors = useTripColors();
  return <>
  <View {...drag.stripPanHandlers} style={styles.strip} />
  <View {...drag.handlePanHandlers} accessible accessibilityRole="button" accessibilityLabel="Close sheet" accessibilityHint="Tap or drag down to close"
    onAccessibilityTap={drag.dismiss} style={styles.zone}>
    <View style={[styles.line, color ? [styles.lineBright, { backgroundColor: color }] : { backgroundColor: tripColors.wizardMuted }]} />
  </View>
  </>;
}

/** Room to leave at the top of a sheet whose content doesn't run up to its edge, so the line doesn't sit on the content. */
export const GRABBER_SPACE = 32;

const styles = StyleSheet.create({
  strip: { position: "absolute", top: 0, left: 0, right: 0, height: 17 },
  zone: { position: "absolute", top: 0, left: "50%", marginLeft: -22, width: 44, height: 44, alignItems: "center", paddingTop: 8 },
  line: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted },
  lineBright: { width: 40, height: 5, borderRadius: 2.5 },
});
