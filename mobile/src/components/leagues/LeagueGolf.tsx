import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { GameConfig } from "@/lib/platform/roundGames";
import type { League } from "@/lib/platform/leagues";
import { GroupGameView, LeaderboardView, PairsView, SkinsView, TeeTimesView } from "./LeagueViews.tsx";
import type { LeagueSection } from "./LeagueHome.tsx";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";

/** Which Golf views this league has: Skins and Pairs only when they're on, Group only when I'm in one. */
export function leagueSections(league: League, meId: string): LeagueSection[] {
  const inGroup = league.groups.some((g) => g.players.includes(meId));
  return ["Leaderboard", ...(league.skins.on ? ["Skins" as const] : []), ...(league.pairs.on ? ["Pairs" as const] : []), ...(inGroup ? ["Group" as const] : []), "Tee Times"];
}

/**
 * League Golf tab (owner 2026-12-12: like the trip's Golf tab): the trip Golf pill row (gold outline on the chosen one),
 * then that view, the same Leaderboard · Skins · Pairs · Group · Tee Times as before.
 */
export function LeagueGolf({ league, meId, isOrganizer, section, onSection, onCarryover, onGame, footer }: {
  league: League; meId: string; isOrganizer: boolean; section: LeagueSection; onSection: (section: LeagueSection) => void;
  onCarryover: (on: boolean) => void; onGame: (group: number, game: GameConfig | null) => void; footer?: ReactNode;
}) {
  const sections = leagueSections(league, meId);
  const tab = sections.includes(section) ? section : "Leaderboard";
  const live = league.status === "live";
  const myGroup = league.groups.find((g) => g.players.includes(meId)) ?? null;
  return (
    <View>
      <View style={styles.pill} accessibilityRole="tablist" accessibilityLabel="Golf sections">
        {sections.map((name) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} hitSlop={5} onPress={() => onSection(name)} style={[styles.pillTab, tab === name && styles.pillTabOn]}>
          <Text style={[styles.pillText, tab === name && styles.pillTextOn]} numberOfLines={1} adjustsFontSizeToFit>{name}</Text>
        </Pressable>)}
      </View>
      <View style={styles.body}>
        {tab === "Leaderboard" ? <LeaderboardView league={league} meId={meId} />
          : tab === "Skins" ? <SkinsView league={league} isOrganizer={isOrganizer && live} onCarryover={onCarryover} />
          : tab === "Pairs" ? <PairsView league={league} meId={meId} />
          : tab === "Group" && myGroup ? <GroupGameView league={league} group={myGroup} meId={meId} editable={live && !myGroup.submitted} onGame={(game) => onGame(myGroup.number, game)} />
          : <TeeTimesView league={league} meId={meId} isOrganizer={isOrganizer} />}
        {footer}
      </View>
    </View>
  );
}

// The trip Golf tab's pill row (components/trips/TripGolf.tsx).
const styles = StyleSheet.create({
  pill: { flexDirection: "row", marginTop: 12, paddingHorizontal: gutter - 2 },
  pillTab: { flex: 1, height: 34, marginHorizontal: 2, paddingHorizontal: 4, borderRadius: radius.control, borderWidth: 1.5, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  pillTabOn: { borderColor: colors.avatarGold, backgroundColor: withAlpha(colors.avatarGold, 0.08) },
  pillText: { fontFamily: fonts.bold, fontSize: 15, color: withAlpha(colors.cream, 0.6) },
  pillTextOn: { color: colors.avatarGold },
  body: { gap: 12, paddingHorizontal: gutter, paddingTop: 14 },
});
