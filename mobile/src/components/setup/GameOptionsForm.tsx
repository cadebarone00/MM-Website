import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { allowsDoubles, gameDef, hasBonuses, stakeUnit, type GameId } from "@/lib/platform/roundGames";
import { formatCompetes, type GameOptions } from "@/lib/platform/roundSetupForm";
import { PillToggle } from "~/components/PillToggle.tsx";
import { OrderList } from "~/components/setup/OrderList.tsx";
import { StablefordPoints } from "~/components/setup/StablefordPoints.tsx";
import { TeamSettings } from "~/components/setup/TeamSettings.tsx";
import { WizardChoices, WizardField } from "~/components/setup/Wizard.tsx";
import { colors, fonts } from "~/lib/theme.ts";

export type GameForm = { options: GameOptions; stake: string; nassau: [string, string, string]; teams: number[]; teamNames: [string, string] };

/**
 * One game's options, the same everywhere (owner 2026-12-02): Play's Change/Edit Game and the trip's Games screen.
 * Rules first (Winner By, Tracking, Last Holes, handicaps), then a Team heading (Sixes thirds, Order, Vegas teams, the
 * team picker) and a Bet heading (the money and everything that changes it). The rules live in lib/platform/roundSetupForm.ts.
 * `names` = the players in playing order (the first is "me"). `order` = show Wolf's Order list (trips; Play has its own).
 */
export function GameOptionsForm({ gameId, names, form, onForm, order, onDragging, noTeams = false }: {
  gameId: GameId; names: string[]; form: GameForm; onForm: (part: Partial<GameForm>) => void;
  order?: { people: { key: string; name: string }[]; onOrder: (keys: string[]) => void }; onDragging?: (on: boolean) => void;
  /** Round settings: the teams are edited in Partners instead (owner 2026-12-09). */ noTeams?: boolean;
}) {
  const { options: opts, stake, nassau, teams, teamNames } = form;
  const opt = (part: Partial<GameOptions>) => onForm({ options: { ...opts, ...part } });
  const def = gameDef(gameId);
  const size = names.length;
  const oneTeamFormat = (gameId === "scramble" || gameId === "shamble") && !formatCompetes(gameId, size, opts.oneTeam);
  const teamPicker = !noTeams && def.teams && size > 2 && !(gameId === "vegas" && opts.vegasEachHole) && !oneTeamFormat;
  const showOrder = gameId === "wolf" && order && order.people.length > 1;
  const team = gameId === "vegas" || (def.teams && size > 2 && !oneTeamFormat) || (gameId === "sixes" && size === 4) || showOrder;
  const unit = (gameId === "match" && opts.matchByStroke ? "stroke" : stakeUnit(gameId)).replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <View style={styles.form}>
      {(gameId === "scramble" || gameId === "shamble") && size === 4 && (
        <>
          <WizardChoices label="Teams" value={opts.oneTeam ? "one" : "two"} options={[["two", "2 v 2"], ["one", "One Team"]]} onChange={(v) => opt({ oneTeam: v === "one" })} />
          {!opts.oneTeam && <WizardChoices label="Winner By" value={opts.formatMatch ? "match" : "stroke"} options={[["match", "Match Play"], ["stroke", "Stroke Play"]]} onChange={(v) => opt({ formatMatch: v === "match" })} />}
        </>
      )}
      {gameId === "snake" && <WizardChoices label="Tracking" value={opts.snakeFromStats ? "stats" : "manual"} options={[["manual", "Manual"], ["stats", "From Stats"]]} onChange={(v) => opt({ snakeFromStats: v === "stats" })} />}
      {gameId === "nassau" && <WizardChoices label="Winner By" value={opts.nassauStroke ? "stroke" : "match"} options={[["match", "Match Play"], ["stroke", "Stroke Play"]]} onChange={(v) => opt({ nassauStroke: v === "stroke" })} />}
      {gameId === "wolf" && <WizardChoices label="Last Holes" value={opts.wolfLosing ? "losing" : "order"} options={[["order", "Keep Order"], ["losing", "Who's Losing"]]} onChange={(v) => opt({ wolfLosing: v === "losing" })} />}
      {!def.teamFormat && <PillToggle tone="dark" label="Use Handicaps (Net)" value={opts.net} onChange={(net) => opt({ net })} />}
      {!def.teamFormat && opts.net && <WizardChoices label="Handicap Allowance" value={opts.allowance} options={[[100, "100%"], [90, "90%"], [80, "80%"]]} onChange={(allowance) => opt({ allowance })} />}

      {team && <Text style={styles.subhead}>Team</Text>}
      {gameId === "sixes" && size === 4 && (
        <>
          <Text style={styles.note}>{names[0] === "You" ? "Your Partner" : `${names[0]}'s Partner`}</Text>
          {["1st 1/3", "2nd 1/3", "3rd 1/3"].map((label, t) => (
            <WizardChoices key={label} label={label} value={opts.sixesPairs[t] ?? t + 1} options={[1, 2, 3].map((i) => [i, names[i]] as [number, string])}
              onChange={(partner) => opt({ sixesPairs: [0, 1, 2].map((j) => (j === t ? partner : opts.sixesPairs[j] ?? j + 1)) })} />
          ))}
        </>
      )}
      {showOrder && <OrderList people={order!.people} onOrder={order!.onOrder} onDragging={onDragging} />}
      {gameId === "vegas" && <WizardChoices label="Teams" value={opts.vegasEachHole ? "hole" : "start"} options={[["start", "Set At Start"], ["hole", "Pick Each Hole"]]} onChange={(v) => opt({ vegasEachHole: v === "hole" })} />}
      {teamPicker && <TeamSettings names={names} teams={teams} onTeams={(next) => onForm({ teams: next })} teamNames={teamNames} onTeamNames={(next) => onForm({ teamNames: next })} />}

      {(!def.teamFormat || formatCompetes(gameId, size, opts.oneTeam)) && <Text style={styles.subhead}>Bet</Text>}
      {formatCompetes(gameId, size, opts.oneTeam) && <WizardField label={`$ Per ${opts.formatMatch ? "Win" : "Stroke"}`} value={stake} onChange={(next) => onForm({ stake: next })} keyboard="decimal-pad" placeholder="0" />}
      {gameId === "match" && <WizardChoices label="Pay" value={opts.matchByStroke ? "stroke" : "match"} options={[["match", "Per Match"], ["stroke", "Per Stroke"]]} onChange={(v) => opt({ matchByStroke: v === "stroke" })} />}
      {gameId === "nassau" ? (
        <View style={styles.stakes}>
          <View style={styles.flex}><WizardField label="$ Per 9" value={nassau[0]} keyboard="decimal-pad" placeholder="0" onChange={(text) => onForm({ nassau: [text, text, nassau[2]] })} /></View>
          <View style={styles.flex}><WizardField label="$ Per Match" value={nassau[2]} keyboard="decimal-pad" placeholder="0" onChange={(text) => onForm({ nassau: [nassau[0], nassau[1], text] })} /></View>
        </View>
      ) : gameId === "bbb" ? (
        <View style={styles.stakes}>
          {(["First On", "Closest", "First In"] as const).map((label, i) => (
            <View key={label} style={styles.flex}>
              <WizardField label={`${label} $`} value={nassau[i]} keyboard="decimal-pad" placeholder="0" onChange={(text) => onForm({ nassau: nassau.map((v, j) => (j === i ? text : v)) as [string, string, string] })} />
            </View>
          ))}
        </View>
      ) : !def.teamFormat && <WizardField label={`$ Per ${unit}`} value={stake} onChange={(next) => onForm({ stake: next })} keyboard="decimal-pad" placeholder="0" />}
      {gameId === "nassau" && !opts.nassauStroke && <PillToggle tone="dark" label="Automatic Presses" value={opts.autoPress} onChange={(autoPress) => opt({ autoPress })} />}
      {gameId === "stableford" && <StablefordPoints on={opts.changePoints} onToggle={(changePoints) => opt({ changePoints })} values={opts.stablefordPoints} onValues={(stablefordPoints) => opt({ stablefordPoints })} />}
      {hasBonuses(gameId) && <PillToggle tone="dark" label={gameId === "vegas" ? "Birdie: Flip & Double" : "Birdies Double"} value={opts.birdiesDouble} onChange={(birdiesDouble) => opt({ birdiesDouble })} />}
      {hasBonuses(gameId) && <PillToggle tone="dark" label={gameId === "vegas" ? "Eagle: Flip & Triple" : "Eagles Triple"} value={opts.eaglesTriple} onChange={(eaglesTriple) => opt({ eaglesTriple })} />}
      {(gameId === "skins" || gameId === "sixes") && <PillToggle tone="dark" label="Carryovers" value={opts.carryovers} onChange={(carryovers) => opt({ carryovers })} />}
      {allowsDoubles(gameId) && <PillToggle tone="dark" label="Allow Doubles" value={opts.doubles} onChange={(doubles) => opt({ doubles })} />}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  subhead: { marginTop: 10, fontFamily: fonts.bold, fontSize: 15, color: colors.gold },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  stakes: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
});
