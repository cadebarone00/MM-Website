import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useState } from "react";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { holeRange, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import { movedOrder, orderLocked, orderMatters, shuffledOrder, type BoardPerson } from "@/lib/platform/roundBoard";
import { allowsDoubles, gameDef, hasBonuses, stakeUnit, type GameId, type HoleInput } from "@/lib/platform/roundGames";
import { changedGame, changedGameWithStakes, currentStakes, formatCompetes, gameOptionsOf, MAX_ROUND_PLAYERS, type GameOptions } from "@/lib/platform/roundSetupForm";
import { PillToggle } from "~/components/PillToggle.tsx";
import { StablefordPoints } from "~/components/setup/StablefordPoints.tsx";
import { TeamSettings } from "~/components/setup/TeamSettings.tsx";
import { WizardChoices, WizardField } from "~/components/setup/Wizard.tsx";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { CodeCard } from "~/components/CodeCard.tsx";
import { GamePicker } from "~/components/setup/GamePicker.tsx";
import { AddPlayer } from "~/components/setup/PlayersEditor.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { newGuestId } from "~/lib/setupHelpers.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

type HostAction = (body: { action: string } & Record<string, unknown>) => Promise<boolean>;

/**
 * Round settings, behind the gear (website PlayRound's Round settings; Cancel round spec 2026-11-22): the players
 * (remove), Add players · Change game (scorekeeper), the Wolf / playing order before the first hole, the invite code,
 * and the way out — the scorekeeper's Save & exit and Delete round side by side (owner 2026-11-30), a friend's Leave round.
 */
export function RoundSettings({ open, onClose, round, me, inviteCode, ordered, inputs, gameFits, onAction, onExit, problem }: {
  open: boolean; onClose: () => void; round: SharedRound; me: string; inviteCode: string | null; ordered: BoardPerson[]; inputs: HoleInput[];
  gameFits: boolean; onAction: HostAction;
  /** Leave the round screen; `clear` = forget this phone's copy (Delete / Leave), not on Save & exit. */
  onExit: (clear: boolean) => void;
  /** Why the last change didn't work (e.g. Delete round failed). Shown in this sheet, since the round page is behind it. */
  problem?: string | null;
}) {
  const [menu, setMenu] = useState<null | "players" | "game">(null);
  const [pending, setPending] = useState<GameId | null>(null);
  const [stake, setStake] = useState("");
  const [nassau, setNassau] = useState<[string, string, string]>(["", "", ""]);
  const [teams, setTeams] = useState<number[]>([]);
  const [teamNames, setTeamNames] = useState<[string, string]>(["", ""]);
  const [opts, setOpts] = useState<GameOptions>(() => gameOptionsOf(null, "stroke"));
  const opt = (part: Partial<GameOptions>) => setOpts((o) => ({ ...o, ...part }));
  /** Start editing a game in Change game: its money boxes, and for team games the current teams, names and team money. */
  const startEditing = (gameId: GameId) => {
    const now = currentStakes(setup);
    setPending(gameId); setStake(now.stake); setNassau(now.nassau);
    setTeams(setup.game?.teams?.length === ordered.length ? setup.game.teams : ordered.map((_, i) => (i < ordered.length / 2 ? 0 : 1)));
    setTeamNames(setup.game?.teamNames ?? ["", ""]);
    setOpts(gameOptionsOf(setup.game, gameId));
  };
  const { setup } = round;
  const isHost = round.host === me;
  const ended = round.status === "ended";
  const active = round.players.filter((p) => p.status === "invited" || p.status === "joined").sort((a, b) => a.position - b.position);
  const guests = setup.guests ?? [];
  const room = active.length + guests.length < MAX_ROUND_PLAYERS;
  const locked = orderLocked(ordered.map((p) => p.strokes), inputs);
  const editOrder = isHost && !locked && !ended;
  const setSetup = (next: PersonalRoundSetup) => onAction({ action: "setup", setup: next });
  const setOrder = (keys: string[]) => void setSetup({ ...setup, playerOrder: keys });
  const confirm = (title: string, message: string, then: () => void, destructive = "Remove") =>
    Alert.alert(title, message, [{ text: "Cancel", style: "cancel" }, { text: destructive, style: "destructive", onPress: then }]);

  /** Save the new game; once holes are played, ask whether it starts on the next hole or counts from the start of the round (owner 2026-11-30). */
  function saveGame() {
    if (!pending) return;
    const game = pending;
    // Scramble / Shamble as one team (owner 2026-12-01): everyone on team 0.
    const oneTeam = (game === "scramble" || game === "shamble") && !formatCompetes(game, ordered.length, opts.oneTeam);
    const team = gameDef(game).teams ? { teams: oneTeam ? ordered.map(() => 0) : teams, teamNames } : undefined;
    const save = (startAt?: number) => { void setSetup(changedGameWithStakes(setup, game, stake, nassau, startAt, team, opts)); setPending(null); setMenu(null); };
    const [first, last] = holeRange(setup.holes);
    let next = first;
    while (next < last && ordered.every((p) => p.strokes[next] != null)) next++;
    // Nothing played yet, no old game, or a round that started on 10 (holes aren't in number order): from the start.
    if (next === first || next === last || !setup.game || setup.startHole === 10) { save(); return; }
    Alert.alert(game === setup.game?.id ? "Start The Change When?" : "Start The New Game When?", undefined, [
      { text: `Hole ${next + 1}`, onPress: () => save(next) },
      { text: "From The Start", onPress: () => save() },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  async function deleteRound() {
    if (await onAction({ action: "delete" })) onExit(true);
  }
  async function leaveRound() {
    const dropOut = !isHost && !ended;
    confirm(dropOut ? "Leave This Round?" : "Leave This Round On This Phone?",
      dropOut ? "It won't save to your profile." : "",
      async () => { if (!dropOut || await onAction({ action: "leave" })) onExit(true); }, "Leave");
  }

  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.sheet} edges={["bottom"]}>
        <View style={styles.top}>
          <Text style={styles.title}>Round Settings</Text>
          <SheetClose onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>{active.length + guests.length} players</Text>
          <View style={styles.roster}>
            {active.map((p) => (
              <Row key={p.profileId} name={p.name} note={p.profileId === round.host ? "Scorekeeper" : undefined} status={p.status === "joined" ? "Joined" : "Invited"}
                onRemove={isHost && p.profileId !== me && !ended ? () => confirm(p.status === "invited" ? `Cancel ${p.name}'s invite?` : `Remove ${p.name} from the round?`, "",
                  () => void onAction({ action: "remove", profileId: p.profileId })) : undefined} />
            ))}
            {guests.map((g) => (
              <Row key={g.id} name={g.name} status="Guest"
                onRemove={isHost && !ended ? () => confirm(`Remove ${g.name} from the round?`, "", () => void setSetup({ ...setup, guests: guests.filter((x) => x.id !== g.id) })) : undefined} />
            ))}
          </View>

          {isHost && !ended && (
            <>
              <View style={styles.hostMenu}>
                <MenuButton label="Add Players" on={menu === "players"} onPress={() => setMenu(menu === "players" ? null : "players")} />
                <MenuButton label="Change/Edit Game" on={menu === "game"} onPress={() => {
                  // Change/Edit Game (owner 2026-11-30): the current game (or No Game) with its settings below, ready to edit.
                  const opening = menu !== "game";
                  setPending(null); setMenu(opening ? "game" : null);
                  if (opening && setup.game) startEditing(setup.game.id);
                }} />
              </View>
              {menu === "players" && (room ? (
                <View style={styles.form}>
                  <AddPlayer taken={active.map((p) => p.profileId)} onInvite={(player) => { if (player.profileId) void onAction({ action: "invite", profileId: player.profileId }); setMenu(null); }}
                    onGuest={(name) => { void setSetup({ ...setup, guests: [...guests, { id: newGuestId(), name, handicap: null }] }); setMenu(null); }} />
                </View>
              ) : <Text style={styles.note}>5 players max.</Text>)}
              {menu === "game" && (
                <GamePicker emptyLabel="No Game" playerCount={ordered.length} gameId={pending ?? setup.game?.id ?? ""} onPick={(gameId) => {
                  if (!gameId) { void setSetup(changedGame(setup, "")); setMenu(null); return; }
                  startEditing(gameId);
                }} />
              )}
              {/* After picking a new game: its money (owner 2026-11-30), then Save. Blank = no money. */}
              {menu === "game" && pending && (
                <View style={styles.form}>
                  {/* Game rules that aren't team or bet (owner 2026-12-01): Wolf's last holes, handicaps. */}
                  {(pending === "scramble" || pending === "shamble") && ordered.length === 4 && (
                    <>
                      <WizardChoices label="Teams" value={opts.oneTeam ? "one" : "two"} options={[["two", "2 v 2"], ["one", "One Team"]]} onChange={(v) => opt({ oneTeam: v === "one" })} />
                      {!opts.oneTeam && <WizardChoices label="Winner By" value={opts.formatMatch ? "match" : "stroke"} options={[["match", "Match Play"], ["stroke", "Stroke Play"]]} onChange={(v) => opt({ formatMatch: v === "match" })} />}
                    </>
                  )}
                  {pending === "snake" && (
                    <WizardChoices label="Tracking" value={opts.snakeFromStats ? "stats" : "manual"} options={[["manual", "Manual"], ["stats", "From Stats"]]} onChange={(v) => opt({ snakeFromStats: v === "stats" })} />
                  )}
                  {pending === "nassau" && (
                    <WizardChoices label="Winner By" value={opts.nassauStroke ? "stroke" : "match"} options={[["match", "Match Play"], ["stroke", "Stroke Play"]]} onChange={(v) => opt({ nassauStroke: v === "stroke" })} />
                  )}
                  {pending === "wolf" && (
                    <WizardChoices label="Last Holes" value={opts.wolfLosing ? "losing" : "order"} options={[["order", "Keep Order"], ["losing", "Who's Losing"]]} onChange={(v) => opt({ wolfLosing: v === "losing" })} />
                  )}
                  {!gameDef(pending).teamFormat && <PillToggle tone="dark" label="Use Handicaps (Net)" value={opts.net} onChange={(net) => opt({ net })} />}
                  {!gameDef(pending).teamFormat && opts.net && (
                    <WizardChoices label="Handicap Allowance" value={opts.allowance} options={[[100, "100%"], [90, "90%"], [80, "80%"]]} onChange={(allowance) => opt({ allowance })} />
                  )}

                  {/* Team (owner 2026-12-01). */}
                  {(pending === "vegas" || (gameDef(pending).teams && ordered.length > 2 && !((pending === "scramble" || pending === "shamble") && !formatCompetes(pending, ordered.length, opts.oneTeam))) || (pending === "sixes" && ordered.length === 4)) && <Text style={styles.subhead}>Team</Text>}
                  {pending === "sixes" && ordered.length === 4 && (
                    <>
                      <Text style={styles.note}>{ordered[0].name === "You" ? "Your Partner" : `${ordered[0].name}'s Partner`}</Text>
                      {["1st 1/3", "2nd 1/3", "3rd 1/3"].map((label, t) => (
                        <WizardChoices key={label} label={label} value={opts.sixesPairs[t] ?? t + 1}
                          options={[1, 2, 3].map((i) => [i, ordered[i].name] as [number, string])}
                          onChange={(partner) => opt({ sixesPairs: [0, 1, 2].map((j) => (j === t ? partner : opts.sixesPairs[j] ?? j + 1)) })} />
                      ))}
                    </>
                  )}
                  {pending === "vegas" && (
                    <WizardChoices label="Teams" value={opts.vegasEachHole ? "hole" : "start"} options={[["start", "Set At Start"], ["hole", "Pick Each Hole"]]} onChange={(v) => opt({ vegasEachHole: v === "hole" })} />
                  )}
                  {gameDef(pending).teams && ordered.length > 2 && !(pending === "vegas" && opts.vegasEachHole) && !((pending === "scramble" || pending === "shamble") && !formatCompetes(pending, ordered.length, opts.oneTeam)) && (
                    <TeamSettings names={ordered.map((p) => p.name)} teams={teams} onTeams={setTeams} teamNames={teamNames} onTeamNames={setTeamNames} />
                  )}

                  {/* Bet (owner 2026-12-01): the money and everything that changes it. */}
                  {(!gameDef(pending).teamFormat || formatCompetes(pending, ordered.length, opts.oneTeam)) && <Text style={styles.subhead}>Bet</Text>}
                  {formatCompetes(pending, ordered.length, opts.oneTeam) && (
                    <WizardField label={`$ Per ${opts.formatMatch ? "Win" : "Stroke"}`} value={stake} onChange={setStake} keyboard="decimal-pad" placeholder="0" />
                  )}
                  {pending === "match" && (
                    <WizardChoices label="Pay" value={opts.matchByStroke ? "stroke" : "match"} options={[["match", "Per Match"], ["stroke", "Per Stroke"]]} onChange={(v) => opt({ matchByStroke: v === "stroke" })} />
                  )}
                  {pending === "nassau" ? (
                    <View style={styles.stakes}>
                      <View style={styles.flex}>
                        <WizardField label="$ Per 9" value={nassau[0]} keyboard="decimal-pad" placeholder="0" onChange={(text) => setNassau([text, text, nassau[2]])} />
                      </View>
                      <View style={styles.flex}>
                        <WizardField label="$ Per Match" value={nassau[2]} keyboard="decimal-pad" placeholder="0" onChange={(text) => setNassau([nassau[0], nassau[1], text])} />
                      </View>
                    </View>
                  ) : pending === "bbb" ? (
                    <View style={styles.stakes}>
                      {(["First On", "Closest", "First In"] as const).map((label, i) => (
                        <View key={label} style={styles.flex}>
                          <WizardField label={`${label} $`} value={nassau[i]} keyboard="decimal-pad" placeholder="0"
                            onChange={(text) => setNassau(nassau.map((v, j) => (j === i ? text : v)) as [string, string, string])} />
                        </View>
                      ))}
                    </View>
                  ) : !gameDef(pending).teamFormat && <WizardField label={`$ Per ${(pending === "match" && opts.matchByStroke ? "stroke" : stakeUnit(pending)).replace(/\b\w/g, (c) => c.toUpperCase())}`} value={stake} onChange={setStake} keyboard="decimal-pad" placeholder="0" />}
                  {pending === "nassau" && !opts.nassauStroke && <PillToggle tone="dark" label="Automatic Presses" value={opts.autoPress} onChange={(autoPress) => opt({ autoPress })} />}
                  {pending === "stableford" && (
                    <StablefordPoints on={opts.changePoints} onToggle={(changePoints) => opt({ changePoints })} values={opts.stablefordPoints} onValues={(stablefordPoints) => opt({ stablefordPoints })} />
                  )}
                  {hasBonuses(pending) && <PillToggle tone="dark" label="Birdies Double" value={opts.birdiesDouble} onChange={(birdiesDouble) => opt({ birdiesDouble })} />}
                  {hasBonuses(pending) && <PillToggle tone="dark" label="Eagles Triple" value={opts.eaglesTriple} onChange={(eaglesTriple) => opt({ eaglesTriple })} />}
                  {(pending === "skins" || pending === "sixes") && <PillToggle tone="dark" label="Carryovers" value={opts.carryovers} onChange={(carryovers) => opt({ carryovers })} />}
                  {allowsDoubles(pending) && <PillToggle tone="dark" label="Allow Doubles" value={opts.doubles} onChange={(doubles) => opt({ doubles })} />}
                  <Wide label="Save Game" onPress={saveGame} />
                </View>
              )}
            </>
          )}

          {orderMatters(setup.game?.id) && gameFits && (
            <View style={styles.orderBox}>
              <View style={styles.orderHead}>
                <Text style={styles.label}>{setup.game?.id === "wolf" ? "Wolf Order" : "Playing Order"}</Text>
                {editOrder && <MenuButton label="Randomize" on={false} onPress={() => setOrder(shuffledOrder(ordered.map((x) => x.key)))} small />}
              </View>
              {ordered.map((x, i) => (
                <View key={x.key} style={styles.orderRow}>
                  <Text style={styles.orderNum}>{i + 1}</Text>
                  <Text style={styles.orderName} numberOfLines={1}>{x.name}</Text>
                  {editOrder && (
                    <>
                      <Arrow label={`Move ${x.name} up`} name="chevron.up" disabled={i === 0} onPress={() => setOrder(movedOrder(ordered.map((o) => o.key), i, i - 1))} />
                      <Arrow label={`Move ${x.name} down`} name="chevron.down" disabled={i === ordered.length - 1} onPress={() => setOrder(movedOrder(ordered.map((o) => o.key), i, i + 1))} />
                    </>
                  )}
                </View>
              ))}
            </View>
          )}

          {inviteCode && !ended && room && <CodeCard kind="round" code={inviteCode} name={setup.course.name} />}

          {isHost && !ended ? (
            <>
              {problem && <Text style={styles.problem} accessibilityRole="alert">{problem}</Text>}
              <View style={styles.exitRow}>
                <Wide half label="Save & Exit" onPress={() => { onClose(); onExit(false); }} />
                <Wide half label="Delete Round" danger onPress={() => confirm("Delete Round?", "Erases every score. Can't be undone.", () => void deleteRound(), "Delete")} />
              </View>
            </>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => void leaveRound()} style={styles.textButton}>
              <Text style={styles.textButtonText}>{isHost || ended ? "Leave Round On This Phone" : "Leave Round"}</Text>
            </Pressable>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function Row({ name, note, status, onRemove }: { name: string; note?: string; status: string; onRemove?: () => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>{name}</Text>
        {note ? <Text style={styles.rowNote}>{note}</Text> : null}
      </View>
      <Text style={[styles.status, status === "Joined" && styles.joined]}>{status}</Text>
      {onRemove && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} onPress={onRemove} style={styles.remove}>
          <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} />
        </Pressable>
      )}
    </View>
  );
}

function MenuButton({ label, on, onPress, small = false }: { label: string; on: boolean; onPress: () => void; small?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}
      style={[small ? styles.menuSmall : styles.menu, on && styles.menuOn]}>
      <Text style={[styles.menuText, on && styles.menuTextOn]}>{label}</Text>
    </Pressable>
  );
}

function Arrow({ label, name, disabled, onPress }: { label: string; name: "chevron.up" | "chevron.down"; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.arrow, disabled && styles.off]}>
      <SymbolView name={name} size={14} tintColor={colors.cream} />
    </Pressable>
  );
}

function Wide({ label, danger = false, half = false, onPress }: { label: string; danger?: boolean; half?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.wide, half && styles.half, danger && styles.danger, pressed && styles.pressed]}>
      <Text style={[styles.wideText, danger && styles.dangerText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: gutter, paddingBottom: 8 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  body: { paddingHorizontal: gutter, paddingBottom: 40, gap: 12 },
  label: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 1.2, color: colors.avatarGold },
  roster: { gap: 6 },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  rowText: { flex: 1, minWidth: 0 },
  rowName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  status: { fontFamily: fonts.semibold, fontSize: 13, color: colors.wizardMuted },
  joined: { color: "#b9e0b0" },
  remove: { width: minTap, height: minTap, marginRight: -8, alignItems: "center", justifyContent: "center" },
  hostMenu: { flexDirection: "row", gap: 8 },
  menu: { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold },
  menuSmall: { minHeight: 34, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold },
  menuOn: { backgroundColor: colors.gold },
  menuText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  menuTextOn: { color: colors.maroon900 },
  form: { gap: 10 },
  subhead: { marginTop: 6, fontFamily: fonts.bold, fontSize: 15, color: colors.gold },
  stakes: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  orderBox: { gap: 8, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine },
  orderHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  orderRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  orderNum: { width: 24, fontFamily: fonts.bold, fontSize: 15, color: colors.avatarGold },
  orderName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  arrow: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine },
  off: { opacity: 0.35 },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.wizardMuted },
  problem: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.errorOnMaroon },
  wide: { minHeight: 50, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold },
  wideText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
  exitRow: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  danger: { backgroundColor: colors.error, borderColor: colors.error },
  dangerText: { color: colors.white },
  pressed: { opacity: 0.85 },
  textButton: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  textButtonText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.errorOnMaroon, textDecorationLine: "underline" },
});
