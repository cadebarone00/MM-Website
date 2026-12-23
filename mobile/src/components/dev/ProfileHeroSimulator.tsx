import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { ProfileSocial } from "@/lib/profile/profileSocials";
import { ProfileHero, type ProfileTab } from "~/components/profile/ProfileHero.tsx";
import type { ProfileModel } from "~/lib/profileTypes.ts";
import { colors, fonts, radius } from "~/lib/theme.ts";

/**
 * Building blocks → Profile top: the real profile top on a made-up golfer, switched through bio length (none → 4
 * lines → too long), 0–4 socials, and mine vs someone else's. The top should be the same height in every mix.
 */
const BIOS: [number, string][] = [[0, "None"], [1, "1 line"], [2, "2 lines"], [4, "4 lines"], [9, "Too long"]];
const BIO_TEXT: Record<number, string | null> = {
  0: null,
  1: "Scratch golfer wannabe ⛳️",
  2: "Dallas. Weekend hacker,\nweekday range rat.",
  4: "Dallas, TX\nMaroon Masters 2025 champ 🏆\nAlways down for a 7am tee time\nDM for trip invites",
  9: "Born and raised in Dallas and playing golf since I was six years old with my dad and brothers every single weekend. Chasing single digits, loving every minute of the grind, and always looking for a new course to play.",
};
const SOCIALS: ProfileSocial[] = [
  { platform: "instagram", title: "cadebarone", url: "https://instagram.com/cadebarone" },
  { platform: "tiktok", title: "cadegolfs", url: "https://tiktok.com/@cadegolfs" },
  { platform: "x", title: "cade_barone", url: "https://x.com/cade_barone" },
  { platform: "website", title: "balatagolf.com", url: "https://balatagolf.com" },
];

export function ProfileHeroSimulator() {
  const [bio, setBio] = useState(4);
  const [socials, setSocials] = useState(4);
  const [mine, setMine] = useState(true);
  const [tab, setTab] = useState<ProfileTab>("overview");
  const profile: ProfileModel = {
    isOwner: mine,
    access: mine ? "owner" : "public",
    identity: { displayName: "Cade Barone", username: "cadebarone", avatarSrc: null, bio: BIO_TEXT[bio], canEditBio: mine, links: SOCIALS.slice(0, socials) },
    rounds: { status: "ok", value: [] }, trips: { status: "ok", value: { current: [], past: [] } }, tournaments: { status: "ok", value: [] }, teamHistory: [],
    modernStats: { handicapIndex: 8.4, roundsPlayed: 23 },
  };
  return (
    <View style={styles.wrap}>
      <Chips label="Bio" items={BIOS} value={bio} onChange={setBio} />
      <Chips label="Socials" items={[0, 1, 2, 3, 4].map((n) => [n, String(n)] as [number, string])} value={socials} onChange={setSocials} />
      <Chips label="Whose profile" items={[[true, "Mine"], [false, "Someone else's"]]} value={mine} onChange={setMine} />
      <View style={styles.page}>
        <ProfileHero profile={profile} friends={41} tab={tab} onTab={setTab} />
      </View>
    </View>
  );
}

function Chips<T extends number | boolean>({ label, items, value, onChange }: { label: string; items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {items.map(([v, text]) => <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
          style={[styles.chip, v === value && styles.chipOn]}><Text style={[styles.chipText, v === value && styles.chipTextOn]}>{text}</Text></Pressable>)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  row: { gap: 6 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { minHeight: 34, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.page, borderColor: colors.page },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  chipTextOn: { color: colors.cream },
  page: { backgroundColor: colors.darkBackground, borderRadius: radius.card, overflow: "hidden" },
});
