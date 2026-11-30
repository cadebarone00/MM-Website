import { Pressable, StyleSheet, Text, View } from "react-native";
import type { TeamBetForm } from "@/lib/platform/roundSetupForm";
import { WizardChoices, WizardField } from "~/components/setup/Wizard.tsx";
import { colors, fonts } from "~/lib/theme.ts";

const first = (name: string) => name.trim().split(/\s+/)[0] || name;
const money = (text: string) => text.replace(/[^0-9.]/g, "");

/**
 * A team game's settings (owner 2026-11-30), used in Play setup and mid-round Change game: team names, who's on which
 * team (tap to switch), and the team money (None / Nassau / Total). `nine` = a 9-hole round (one $ box for Nassau).
 */
export function TeamSettings({ names, teams, onTeams, teamNames, onTeamNames, bet, onBet, nine = false }: {
  names: string[]; teams: number[]; onTeams: (next: number[]) => void;
  teamNames: [string, string]; onTeamNames: (next: [string, string]) => void;
  bet: TeamBetForm; onBet: (next: TeamBetForm) => void; nine?: boolean;
}) {
  const showTeams = names.length > 2;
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
              onPress={() => onTeams(teams.map((t, j) => (j === i ? 1 - t : t)))} style={[styles.team, teams[i] === 1 && styles.teamTwo]}>
              <Text style={[styles.teamName, teams[i] === 1 && styles.teamTwoText]}>{first(name)}</Text>
              <Text style={[styles.teamLabel, teams[i] === 1 && styles.teamTwoText]}>{teamNames[teams[i]]?.trim() || `Team ${teams[i] + 1}`}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <WizardChoices hideLabel label="Team money" value={bet.kind} options={[["none", "No money"], ["nassau", "Nassau"], ["total", "Total"]]}
        onChange={(kind) => onBet({ ...bet, kind })} />
      {bet.kind === "nassau" && !nine && (
        <View style={styles.row}>
          {(["front", "back", "overall"] as const).map((key) => (
            <View key={key} style={styles.flex}>
              <WizardField label={key === "front" ? "Front 9" : key === "back" ? "Back 9" : "Overall"} value={bet[key]} placeholder="$0" keyboard="decimal-pad"
                onChange={(text) => onBet({ ...bet, [key]: money(text) })} />
            </View>
          ))}
        </View>
      )}
      {bet.kind === "nassau" && nine && (
        <WizardField label="9 holes" value={bet.front} placeholder="$0" keyboard="decimal-pad" onChange={(text) => onBet({ ...bet, front: money(text) })} />
      )}
      {bet.kind === "total" && (
        <WizardField label={nine ? "9 holes" : "18 holes"} value={bet.total} placeholder="$0" keyboard="decimal-pad" onChange={(text) => onBet({ ...bet, total: money(text) })} />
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
  teamTwo: { backgroundColor: colors.cream, borderColor: colors.cream },
  teamName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  teamLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  teamTwoText: { color: colors.maroon900 },
});
