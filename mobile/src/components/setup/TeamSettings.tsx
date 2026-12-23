import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { WizardField } from "~/components/setup/Wizard.tsx";
import { colors, fonts } from "~/lib/theme.ts";

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Even teams (owner 2026-12-09: Vegas let 3 on a team): a team holds at most half the players (rounded up). A tap moves
 * a player across when the other team has room; when it's full, the tap picks them and a tap on someone on the other
 * team swaps the two. Returns the new teams and who's picked.
 */
export function teamTap(teams: number[], picked: number | null, i: number): { teams: number[]; picked: number | null } {
  const cap = Math.ceil(teams.length / 2);
  if (picked === i) return { teams, picked: null };
  if (picked !== null && teams[picked] !== teams[i]) return { teams: teams.map((t, j) => (j === i ? teams[picked] : j === picked ? teams[i] : t)), picked: null };
  const target = 1 - teams[i];
  if (teams.filter((t) => t === target).length < cap) return { teams: teams.map((t, j) => (j === i ? target : t)), picked: null };
  return { teams, picked: i };
}

/**
 * A team game's settings (owner 2026-11-30), used in Play setup and mid-round Change game: team names and who's on which
 * team (tap to switch). The money is the game's own ($ per point, Nassau's front / back / overall…).
 */
export function TeamSettings({ names, teams, onTeams, teamNames, onTeamNames }: {
  names: string[]; teams: number[]; onTeams: (next: number[]) => void;
  teamNames: [string, string]; onTeamNames: (next: [string, string]) => void;
}) {
  const showTeams = names.length > 2;
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <View style={styles.wrap}>
      {showTeams && (
        <View style={styles.row}>
          {[0, 1].map((t) => (
            <View key={t} style={styles.flex}>
              <WizardField label={`Team ${t + 1}`} value={teamNames[t]} maxLength={20} placeholder={names.filter((_, i) => teams[i] === t).map(first).join(" & ") || `Team ${t + 1}`}
                onChange={(text) => onTeamNames((t === 0 ? [text, teamNames[1]] : [teamNames[0], text]) as [string, string])} />
            </View>
          ))}
        </View>
      )}
      {showTeams && (
        <View style={styles.teams} accessibilityLabel="Teams">
          {names.map((name, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${name}: Team ${teams[i] + 1}. Switch team`}
              onPress={() => { const next = teamTap(teams, picked, i); setPicked(next.picked); if (next.teams !== teams) onTeams(next.teams); }}
              style={[styles.team, teams[i] === 1 && styles.teamTwo, picked === i && styles.picked]}>
              <Text style={[styles.teamName, teams[i] === 1 && styles.teamTwoText]}>{first(name)}</Text>
              <Text style={[styles.teamLabel, teams[i] === 1 && styles.teamTwoText]}>{teamNames[teams[i]]?.trim() || `Team ${teams[i] + 1}`}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  row: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  // Same look as the original team selector (owner liked it).
  teams: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  team: { minWidth: "47%", flexGrow: 1, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: 10, backgroundColor: colors.wizardFill },
  picked: { borderColor: colors.gold, borderWidth: 2 },
  teamTwo: { backgroundColor: colors.cream, borderColor: colors.cream },
  teamName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  teamLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  teamTwoText: { color: colors.page },
});
