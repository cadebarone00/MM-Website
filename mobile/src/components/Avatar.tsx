import { useEffect, useState } from "react";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { initials } from "@/lib/platform/startRoundView";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * The shared avatar: the profile picture when available, otherwise first and last initials. A failed picture falls back
 * to initials, and a changed picture is tried again. Pictures are kept on the phone (owner 2026-12-14: each photo
 * downloads once; a new photo has a new address, so it still shows right away). `blank` keeps an empty circle while identity is still loading.
 */
export function Avatar({ name, photoUrl, size = 40, onLight = false, blank = false, onReady }: { name: string; photoUrl?: string | null; size?: number; onLight?: boolean; blank?: boolean; onReady?: () => void }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  useEffect(() => { setBrokenUrl(null); }, [photoUrl]);
  useEffect(() => { if (!photoUrl || blank) onReady?.(); }, [photoUrl, blank, onReady]);
  const showPhoto = Boolean(photoUrl) && photoUrl !== brokenUrl;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, onLight && styles.onLight]}
    >
      {blank ? null : showPhoto
        ? <Image key={photoUrl!} source={{ uri: photoUrl! }} style={styles.photo} contentFit="cover" cachePolicy="memory-disk" recyclingKey={photoUrl!} onLoadEnd={onReady} onError={() => setBrokenUrl(photoUrl!)} />
        : <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.initials, { fontSize: Math.max(9, Math.round(size * 0.34)) }]}>{initials(name)}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderWidth: 1, borderColor: colors.avatarRing, backgroundColor: colors.avatarFill, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  onLight: { backgroundColor: colors.page },
  photo: { width: "100%", height: "100%" },
  initials: { fontFamily: fonts.bold, color: colors.avatarGold, textAlign: "center" },
});
