import { useMemo, useRef, useState } from "react";
import { Image } from "expo-image";
import { PanResponder, StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import Svg, { Circle as SvgCircle, Path } from "react-native-svg";
import { Button } from "~/components/Button.tsx";
import { cropRect, fingerGap, fitPhoto, keepOnPhoto, startCircle, type Circle, type CropRect, type Fit, type Size } from "~/lib/photoCrop.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

export type CropPhoto = Size & { uri: string };

/**
 * The circle cropper (project_specs.md "Profile Photo simulator" → Circle cropper, owner 2026-12-20). The whole photo
 * shows with a gold circle on top; outside the circle is darkened. Drag the circle to move it, pinch to make it smaller
 * (zoom in) or bigger (zoom out); it always stays on the photo. Preview hands back the square of the photo to cut.
 * Used by the Profile Photo simulator first; the real photo screens switch to it after the owner OKs it.
 */
export function CircleCropper({ photo, onPreview, onCancel }: { photo: CropPhoto; onPreview: (rect: CropRect) => void; onCancel: () => void }) {
  const [box, setBox] = useState<Size | null>(null);
  const fit = useMemo(() => (box ? fitPhoto(photo, box) : null), [photo, box]);
  const [circle, setCircle] = useState<Circle | null>(null);
  const live = useRef<{ fit: Fit | null; circle: Circle | null }>({ fit: null, circle: null });
  live.current = { fit, circle };
  // Where the fingers were when this touch (or this number of fingers) began, and the circle then.
  const start = useRef<{ circle: Circle; x: number; y: number; gap: number; fingers: number } | null>(null);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (box && box.width === width && box.height === height) return;
    setBox({ width, height });
    setCircle(startCircle(fitPhoto(photo, { width, height })));
  };

  const touches = useMemo(() => {
    const read = (event: GestureResponderEvent) => {
      const list = event.nativeEvent.touches;
      const fingers = Math.min(2, list.length);
      const x = fingers === 2 ? (list[0].pageX + list[1].pageX) / 2 : list[0]?.pageX ?? 0;
      const y = fingers === 2 ? (list[0].pageY + list[1].pageY) / 2 : list[0]?.pageY ?? 0;
      return { fingers, x, y, gap: fingers === 2 ? fingerGap(list[0], list[1]) : 0 };
    };
    const begin = (event: GestureResponderEvent) => {
      const now = read(event);
      if (live.current.circle) start.current = { circle: live.current.circle, ...now };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: begin,
      onPanResponderMove: (event) => {
        const { fit: shown } = live.current;
        const now = read(event);
        if (!shown || !start.current || now.fingers === 0) return;
        if (now.fingers !== start.current.fingers) { begin(event); return; } // a finger was added or lifted: start fresh
        const from = start.current;
        const r = now.fingers === 2 && from.gap > 0 ? from.circle.r * (now.gap / from.gap) : from.circle.r;
        setCircle(keepOnPhoto({ x: from.circle.x + (now.x - from.x), y: from.circle.y + (now.y - from.y), r }, shown));
      },
      onPanResponderRelease: () => { start.current = null; },
    });
  }, []);

  const mask = box && circle
    ? `M0 0H${box.width}V${box.height}H0Z M${circle.x - circle.r} ${circle.y} a${circle.r} ${circle.r} 0 1 0 ${circle.r * 2} 0 a${circle.r} ${circle.r} 0 1 0 ${-circle.r * 2} 0Z`
    : null;

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Move and pinch the circle</Text>
      <Text style={styles.hint}>Drag it over your face. Pinch to zoom in or out.</Text>
      <View style={styles.box} onLayout={onLayout} {...touches.panHandlers}
        accessible accessibilityLabel="Photo with a crop circle" accessibilityHint="Drag to move the circle, pinch to zoom">
        {fit && <Image source={{ uri: photo.uri }} contentFit="fill" style={{ position: "absolute", left: fit.left, top: fit.top, width: fit.width, height: fit.height }} />}
        {box && circle && mask && (
          <Svg width={box.width} height={box.height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={mask} fill="rgba(0,0,0,0.6)" fillRule="evenodd" />
            <SvgCircle cx={circle.x} cy={circle.y} r={circle.r} stroke={colors.goldBright} strokeWidth={2} fill="none" />
          </Svg>
        )}
      </View>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondaryOnDark" onPress={onCancel} style={styles.action} />
        <Button label="Preview" onPress={() => { if (fit && circle) onPreview(cropRect(circle, fit, photo)); }} disabled={!fit || !circle} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: gutter, paddingBottom: 12, gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream, textAlign: "center", marginTop: 8 },
  hint: { fontFamily: fonts.regular, fontSize: 15, color: colors.cream, opacity: 0.75, textAlign: "center" },
  box: { flex: 1, overflow: "hidden", borderRadius: radius.card, backgroundColor: colors.black },
  actions: { flexDirection: "row", gap: 12 },
  action: { flex: 1 },
});
