import { Image, type ImageSource } from "expo-image";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { colors, fonts, withAlpha } from "~/lib/theme.ts";

const balataMark = require("../../../assets/brand/balata.png");

/**
 * The destination snapshot on a trip's Join page (spec "Destination snapshots on the Join page", owner 2026-12-17):
 * a photo of the golf place the trip is in (or near: a circle around each of ~50 top places), then under the photo the
 * Balata mark + the FULL photo credit (never our logo on someone else's photo), then "Top 10 golf courses in …" and
 * Check it out. One fixed size; a short phone gets the short form (smaller photo, title only).
 */
export type JoinDestination = {
  /** "Pinehurst, NC" */
  name: string;
  /** Short place word used in the title: "Top 10 golf courses in Pinehurst". */
  short: string;
  /** null = the photo didn't load (a plain maroon box with a flag, same size). */
  photo: ImageSource | null;
  /** "Photo: Jane Doe, CC BY-SA 4.0" or "Photo: We-Ko-Pa Golf Club". */
  credit: string;
  /** Top courses in rank order (short names). */
  courses: string[];
};

const PHOTO = 112;
const PHOTO_COMPACT = 64;

export function DestinationSnapshot({ destination, compact = false, onOpen }: { destination: JoinDestination; compact?: boolean; onOpen: () => void }) {
  const { courses } = destination;
  const shown = courses.slice(0, 3).join(", ");
  const more = courses.length - Math.min(courses.length, 3);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Top ${courses.length} golf courses in ${destination.short}. Check it out.`} onPress={onOpen}
      style={({ pressed }) => pressed && styles.pressed}>
      <LiftedBox outline="none" contentStyle={styles.box}>
        <View style={[styles.photoWrap, { height: compact ? PHOTO_COMPACT : PHOTO }]}>
          {destination.photo
            ? <Image source={destination.photo} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityLabel={`Golf in ${destination.name}`} transition={200} />
            : <View style={styles.noPhoto}><SymbolView name="flag.fill" size={22} tintColor={colors.wizardMuted} /></View>}
        </View>
        {/* Under the photo: our mark + the full credit to the photographer or course (owner 2026-12-17). */}
        <View style={styles.creditRow}>
          <Image source={balataMark} contentFit="contain" style={styles.mark} accessibilityLabel="Balata Pick" />
          <Text style={styles.credit} numberOfLines={1}>{destination.credit}</Text>
        </View>
        <View style={styles.text}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{`Top ${courses.length} golf courses in ${destination.short}`}</Text>
            <Text style={styles.open}>Check it out</Text>
            <SymbolView name="chevron.right" size={11} tintColor={colors.goldBright} />
          </View>
          {!compact ? <Text style={styles.courses} numberOfLines={1}>{more > 0 ? `${shown} +${more} more` : shown}</Text> : null}
        </View>
      </LiftedBox>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { padding: 0, overflow: "hidden" },
  photoWrap: { width: "100%", overflow: "hidden", backgroundColor: withAlpha(colors.black, 0.25) },
  noPhoto: { flex: 1, alignItems: "center", justifyContent: "center" },
  creditRow: { height: 24, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, backgroundColor: withAlpha(colors.black, 0.22) },
  mark: { width: 46, height: 15, tintColor: colors.cream },
  credit: { flex: 1, fontFamily: fonts.regular, fontSize: 11, color: colors.wizardMuted },
  text: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10, gap: 2 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  open: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  courses: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  pressed: { opacity: 0.85 },
});
