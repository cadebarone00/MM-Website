import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useEffect, useState } from "react";
import { SymbolView } from "expo-symbols";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { gameDef, type GameId } from "@/lib/platform/roundGames";
import { GAME_GROUPS, playersLabel } from "@/lib/platform/roundSetupForm";
import { colors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { showToast } from "~/components/Toast.tsx";

/** "Choose a game" + the game list in a native sheet, grouped as on the website (Points · Match & stroke · Team formats). */
export function GamePicker({ gameId, onPick, playerCount, startOpen = false, emptyLabel = "Choose A Game", inline = false, hide = [], includeBalataPress = false }: {
  gameId: GameId | ""; onPick: (id: GameId | "") => void;
  /** Mid-round (owner 2026-11-30): games that don't fit this many players are greyed out; tapping one explains why. */
  playerCount?: number;
  /** Open the Choose A Game sheet straight away (Round Settings → Change Game, owner 2026-11-30). */
  startOpen?: boolean;
  /** The row's words when there's no game (mid-round: "No Game"). */
  emptyLabel?: string;
  /** Trip games (owner 2026-12-02): the list right on the page as pills, no sheet. */
  inline?: boolean;
  /** Games left out of the list (trips: the team formats, scored as one team card). */
  hide?: GameId[]; includeBalataPress?: boolean;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (startOpen) setOpen(true); }, [startOpen]);
  const def = gameId ? gameDef(gameId) : null;
  const groups = GAME_GROUPS.map((g) => ({ ...g, ids: [...g.ids, ...(includeBalataPress && g.title === "Match & stroke play" ? ["balata_press" as GameId] : [])].filter((id) => !hide.includes(id)) })).filter((g) => g.ids.length);
  const fitsCount = (id: GameId) => playerCount === undefined || gameDef(id).players.includes(playerCount);
  if (inline) return (
    <View style={styles.inline}>
      {groups.map((group) => (
        <View key={group.title} style={styles.inlineGroup}>
          <Text style={styles.inlineTitle}>{group.title}</Text>
          {/* Owner 2026-12-17: boxes in a 2-column grid instead of pills; the picked one fills gold. */}
          <View style={styles.boxes}>
            {group.ids.map((id) => {
              const game = gameDef(id), on = gameId === id, fits = fitsCount(id);
              return (
                <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${game.name}, ${playersLabel(game.players)}`} accessibilityState={{ selected: on, disabled: !fits }}
                  onPress={() => (fits ? onPick(on ? "" : id) : showToast(`${game.name}: ${playerRange(game.players)}.`))}
                  onLongPress={() => Alert.alert(game.name, game.blurb)} style={[styles.box, on && styles.boxOn, !fits && styles.gameOff]}>
                  <Text style={[styles.boxName, on && styles.boxTextOn]} numberOfLines={1}>{game.name}</Text>
                  <Text style={[styles.boxNote, on && styles.boxTextOn]} numberOfLines={1}>{playersLabel(game.players)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
  return (
    <>
      <View style={styles.pickRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={def ? `Game: ${def.name}. Change` : "Choose a game"} onPress={() => setOpen(true)} style={styles.pick}>
          <Text style={styles.pickName}>{def ? def.name : emptyLabel}</Text>
          <Text style={styles.pickNote}>{def ? playersLabel(def.players) : "Optional"}</Text>
        </Pressable>
        {def && (
          <Pressable accessibilityRole="button" accessibilityLabel="No game" onPress={() => onPick("")} style={styles.clear}>
            <SymbolView name="xmark" size={15} tintColor={colors.wizardMuted} />
          </Pressable>
        )}
      </View>
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.sheet} edges={["bottom"]}>
          <View style={styles.sheetTop}>
            <Text style={styles.sheetTitle}>Choose A Game</Text>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {GAME_GROUPS.map((group) => (
              <View key={group.title} style={styles.group}>
                <Text style={styles.groupTitle}>{group.title}</Text>
                {group.ids.map((id) => {
                  const game = gameDef(id);
                  const fits = playerCount === undefined || game.players.includes(playerCount);
                  const pickIt = () => {
                    if (fits) { onPick(id); setOpen(false); return; }
                    showToast(`Can't pick ${game.name}. ${playerCount! < Math.min(...game.players) ? "You don't have enough players." : "You have too many players."}`);
                  };
                  return (
                    <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: gameId === id, disabled: !fits }} onPress={pickIt}
                      style={({ pressed }) => [styles.game, gameId === id && styles.gameOn, !fits && styles.gameOff, pressed && styles.pressed]}>
                      <Text style={styles.gameName}>{game.name}</Text>
                      <Text style={styles.gamePlayers}>{playerRange(game.players)}</Text>
                      {/* The game's description, behind a small ? in the corner. */}
                      <Pressable accessibilityRole="button" accessibilityLabel={`About ${game.name}`} hitSlop={10} style={styles.info} onPress={() => Alert.alert(game.name, game.blurb)}>
                        <Text style={styles.infoText}>?</Text>
                      </Pressable>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

/** "2–5 players", or "4 players" for one size. */
const playerRange = (sizes: number[]) => {
  const min = Math.min(...sizes), max = Math.max(...sizes);
  return min === max ? `${min} players` : `${min}–${max} players`;
};

const styles = StyleSheet.create({
  inline: { gap: 8 },
  inlineGroup: { gap: 5 },
  inlineTitle: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  boxes: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  box: { width: "32%", minHeight: 44, justifyContent: "center", alignItems: "center", gap: 1, paddingHorizontal: 6, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: withAlpha(colors.cream, 0.22), backgroundColor: withAlpha(colors.white, 0.05) },
  boxOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  boxName: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, textAlign: "center" },
  boxNote: { fontFamily: fonts.regular, fontSize: 11, color: withAlpha(colors.cream, 0.7), textAlign: "center" },
  boxTextOn: { color: colors.page },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  pick: { flex: 1, minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.gold, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  pickName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  pickNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  clear: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  sheet: { flex: 1, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: gutter, paddingBottom: 8 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  list: { paddingHorizontal: gutter, paddingBottom: 32, gap: 18 },
  group: { gap: 8 },
  groupTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  game: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingVertical: 14, paddingLeft: 14, paddingRight: 28, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  gameOff: { opacity: 0.4 },
  gameOn: { borderColor: colors.gold, backgroundColor: withAlpha(colors.gold, 0.18) },
  pressed: { opacity: 0.8 },
  gameName: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  gamePlayers: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  info: { position: "absolute", top: 4, right: 8 },
  infoText: { fontFamily: fonts.bold, fontSize: 13, color: colors.wizardMuted },
});
