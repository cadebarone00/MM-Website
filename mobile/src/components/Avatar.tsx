import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Image, StyleSheet, View } from "react-native";
import { colors } from "~/lib/theme.ts";

/**
 * The one avatar, EVERY page: the person's profile picture, or the default profile picture (a gold person) until they
 * add one (owner 2026-12-02: no initials anywhere). Thin gold ring, faint gold fill; on a light page the circle gets a
 * maroon fill so the gold still shows. A photo that fails to load falls back to the default picture. `blank` = still
 * loading who this is: an empty circle, so nothing flashes before the real photo arrives. `name` is kept for callers.
 */
export function Avatar({ name, photoUrl, size = 40, onLight = false, blank = false }: { name: string; photoUrl?: string | null; size?: number; onLight?: boolean; blank?: boolean }) {
  const [broken, setBroken] = useState(false);
  const showPhoto = Boolean(photoUrl) && !broken;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, onLight && styles.onLight]}
    >
      {blank ? null : showPhoto
        ? <Image source={{ uri: photoUrl! }} style={styles.photo} onError={() => setBroken(true)} />
        : <SymbolView name="person.fill" size={Math.round(size * 0.56)} tintColor={colors.avatarGold} style={styles.person} />}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderWidth: 1, borderColor: colors.avatarRing, backgroundColor: colors.avatarFill, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  onLight: { backgroundColor: colors.maroon900 },
  photo: { width: "100%", height: "100%" },
  person: { marginTop: "18%" },
});
