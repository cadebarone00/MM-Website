import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useState } from "react";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { showActionSheet } from "~/lib/actionSheet";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { holeRange, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import { movedOrder, orderLocked, orderMatters, shuffledOrder, type BoardPerson } from "@/lib/platform/roundBoard";
import { gameDef, type GameId, type HoleInput } from "@/lib/platform/roundGames";
import { changedGame, changedGameWithStakes, currentStakes, dollars, withGameStart, formatCompetes, gameOptionsOf, MAX_ROUND_PLAYERS, stakeText, type GameOptions } from "@/lib/platform/roundSetupForm";
import type { SideGames } from "@/lib/platform/sideGames";
import { PillToggle } from "~/components/PillToggle.tsx";
import { WizardField } from "~/components/setup/Wizard.tsx";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { CodeCard } from "~/components/CodeCard.tsx";
import { GamePicker } from "~/components/setup/GamePicker.tsx";
import { teamTap } from "~/components/setup/TeamSettings.tsx";
import { GameOptionsForm } from "~/components/setup/GameOptionsForm.tsx";
import { AddPlayer } from "~/components/setup/PlayersEditor.tsx";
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
  // The game's most players (owner 2026-12-09: Match Play is 2–4), else the round's 5.
  const maxPlayers = setup.game ? Math.max(...gameDef(setup.game.id).players) : MAX_ROUND_PLAYERS;
  const room = active.length + guests.length < maxPlayers;
  const locked = orderLocked(ordered.map((p) => p.strokes), inputs);
  const editOrder = isHost && !locked && !ended;
  const setSetup = (next: PersonalRoundSetup) => onAction({ action: "setup", setup: next });
  const setOrder = (keys: string[]) => void setSetup({ ...setup, playerOrder: keys });
  const confirm = (title: string, message: string, then: () => void, destructive = "Remove") =>
    Alert.alert(title, message, [{ text: "Cancel", style: "cancel" }, { text: destructive, style: "destructive", onPress: then }]);

  // Partners (owner 2026-12-09): shown while editing the game being played (opening Edit Game starts editing it).
  const partnersShown = !!(pending === setup.game?.id && setup.game && gameDef(setup.game.id).teams && ordered.length > 2 && setup.game.vegasTeams !== "hole" && !setup.game.teams?.every((t) => t === 0));
  /** The first hole someone hasn't scored (index), when holes are in number order; undefined = from the start. */
  const nextHoleIndex = () => {
    const [first, last] = holeRange(setup.holes);
    let next = first;
    while (next < last && ordered.every((p) => p.strokes[next] != null)) next++;
    return next === first || next === last || (setup.startHole ?? 1) !== 1 ? undefined : next;
  };
  const nextHoleNumber = () => { const i = nextHoleIndex(); return i === undefined ? null : i + 1; };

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
    // Nothing played yet, no old game, or a round that didn't start on hole 1 (10 or a shotgun hole: holes aren't in number order): from the start.
    if (next === first || next === last || !setup.game || (setup.startHole ?? 1) !== 1) { save(); return; }
    showActionSheet({ title: game === setup.game?.id ? "Start The Change When?" : "Start The New Game When?", choices: [
      { label: `Hole ${next + 1}`, onPress: () => save(next) },
      { label: "From The Start", onPress: () => save() },
    ] });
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
              ) : <Text style={styles.note}>{`${maxPlayers} players max.`}</Text>)}
              {menu === "game" && (
                <GamePicker emptyLabel="No Game" playerCount={ordered.length} gameId={pending ?? setup.game?.id ?? ""} onPick={(gameId) => {
                  if (!gameId) { void setSetup(changedGame(setup, "")); setMenu(null); return; }
                  startEditing(gameId);
                }} />
              )}
              {/* After picking a new game: its money (owner 2026-11-30), then Save. Blank = no money. */}
              {menu === "game" && pending && (
                <View style={styles.form}>
                  {/* The same options panel as the trip's Games screen (owner 2026-12-02). */}
                  <GameOptionsForm noTeams={partnersShown} gameId={pending} names={ordered.map((p) => p.name)} form={{ options: opts, stake, nassau, teams, teamNames }}
                    onForm={(part) => { if (part.options) setOpts(part.options); if (part.stake !== undefined) setStake(part.stake); if (part.nassau) setNassau(part.nassau); if (part.teams) setTeams(part.teams); if (part.teamNames) setTeamNames(part.teamNames); }} />
                  <Wide label="Save Game" onPress={saveGame} />
                </View>
              )}
              {/* Partners (owner 2026-12-09): change the teams of the game being played, from the next hole. */}
              {menu === "game" && partnersShown && setup.game && (
                <PartnersForm key={(setup.game.teams ?? []).join()} names={ordered.map((p) => p.name)} teams={setup.game.teams ?? ordered.map((_, i) => (i < ordered.length / 2 ? 0 : 1))}
                  teamNames={setup.game.teamNames} nextHole={nextHoleNumber()} onSave={(teams) => {
                    const startAt = nextHoleIndex();
                    void setSetup(withGameStart({ ...setup, game: { ...setup.game!, teams } }, setup, startAt));
                    setMenu(null);
                  }} />
              )}
              {/* Side games (owner 2026-12-09): greenies, longest drive, closest to the pin, changed mid-round. */}
              {menu === "game" && <SideGamesForm setup={setup} onSave={(sideGames) => { void setSetup({ ...setup, sideGames }); setMenu(null); }} />}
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

          {inviteCode && !ended && room && <CodeCard kind="round" code={inviteCode} name={courseDisplayName(setup.course.name)} />}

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

/** Greenies (every par 3), Longest Drive (par 5s) and Closest To The Pin (par 3s) with optional $, then Save. */
function SideGamesForm({ setup, onSave }: { setup: PersonalRoundSetup; onSave: (sideGames: SideGames | undefined) => void }) {
  const side = setup.sideGames ?? {};
  const money = (v?: number) => (v ? String(v) : "");
  const [greenies, setGreenies] = useState({ on: !!side.greenies, value: money(side.greenies?.value) });
  const [longest, setLongest] = useState({ on: !!side.longestDrive, value: money(side.longestDrive?.value) });
  const [closest, setClosest] = useState({ on: !!side.closestPin, value: money(side.closestPin?.value) });
  const [first, last] = holeRange(setup.holes);
  const holesOfPar = (p: number) => setup.course.par.flatMap((x, i) => (x === p && i >= first && i < last ? [i + 1] : []));
  const save = () => {
    const longHoles = side.longestDrive?.holes ?? holesOfPar(5);
    const closeHoles = side.closestPin?.holes ?? holesOfPar(3);
    const next: SideGames = {
      ...(greenies.on ? { greenies: { value: dollars(greenies.value) } } : {}),
      ...(longest.on && longHoles.length ? { longestDrive: { value: dollars(longest.value), holes: longHoles } } : {}),
      ...(closest.on && closeHoles.length ? { closestPin: { value: dollars(closest.value), holes: closeHoles } } : {}),
    };
    onSave(Object.keys(next).length ? next : undefined);
  };
  return (
    <View style={styles.form}>
      <Text style={styles.label}>Side Games</Text>
      <PillToggle tone="dark" label="Greenies" value={greenies.on} onChange={(on) => setGreenies({ ...greenies, on })} />
      {greenies.on && <WizardField label="$ Per Greenie" value={greenies.value} placeholder="$0" keyboard="decimal-pad" onChange={(t) => setGreenies({ ...greenies, value: stakeText(t) })} />}
      <PillToggle tone="dark" label="Longest Drive" value={longest.on} onChange={(on) => setLongest({ ...longest, on })} />
      {longest.on && <WizardField label="$ Per Longest Drive" value={longest.value} placeholder="$0" keyboard="decimal-pad" onChange={(t) => setLongest({ ...longest, value: stakeText(t) })} />}
      <PillToggle tone="dark" label="Closest To The Pin" value={closest.on} onChange={(on) => setClosest({ ...closest, on })} />
      {closest.on && <WizardField label="$ Per Closest To The Pin" value={closest.value} placeholder="$0" keyboard="decimal-pad" onChange={(t) => setClosest({ ...closest, value: stakeText(t) })} />}
      <Wide label="Save Side Games" onPress={save} />
    </View>
  );
}

/** Partners: two plain columns of names; tap a name to move it across. Save starts on the next hole. */
function PartnersForm({ names, teams: start, teamNames, nextHole, onSave }: {
  names: string[]; teams: number[]; teamNames?: [string, string]; nextHole: number | null; onSave: (teams: number[]) => void;
}) {
  const [teams, setTeams] = useState(start);
  const [picked, setPicked] = useState<number | null>(null);
  const sizes = [0, 1].map((t) => teams.filter((x) => x === t).length);
  const ok = sizes[0] > 0 && sizes[1] > 0 && Math.max(...sizes) <= Math.ceil(names.length / 2);
  const changed = teams.some((t, i) => t !== start[i]);
  return (
    <View style={styles.form}>
      <Text style={styles.label}>Partners</Text>
      <View style={styles.partners}>
        {[0, 1].map((side) => (
          <View key={side} style={[styles.partnerCol, side === 1 && styles.partnerColRight]}>
            <Text style={styles.partnerHead} numberOfLines={1}>{teamNames?.[side] || `Team ${side + 1}`}</Text>
            {names.map((name, i) => teams[i] === side && (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Move ${name} to the other team`} hitSlop={4}
                onPress={() => { void Haptics.selectionAsync(); const next = teamTap(teams, picked, i); setTeams(next.teams); setPicked(next.picked); }}
                style={({ pressed }) => [styles.partnerRow, pressed && { opacity: 0.6 }]}>
                <Text style={[styles.partnerName, picked === i && { color: colors.gold }]} numberOfLines={1}>{name}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
      <Text style={styles.note}>{nextHole ? `Starts hole ${nextHole}` : "Starts hole 1"}</Text>
      {changed && ok && <Wide label="Save Partners" onPress={() => onSave(teams)} />}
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
  sheet: { flex: 1, backgroundColor: colors.page },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: gutter, paddingBottom: 8 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  body: { paddingHorizontal: gutter, paddingBottom: 40, gap: 12 },
  partners: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.avatarGold },
  partnerCol: { flex: 1, paddingVertical: 6 },
  partnerColRight: { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: colors.avatarGold, paddingLeft: 12 },
  partnerHead: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.2, color: colors.avatarGold, paddingVertical: 6 },
  partnerRow: { minHeight: minTap, justifyContent: "center" },
  partnerName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.2, color: colors.avatarGold },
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
  menuTextOn: { color: colors.page },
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
