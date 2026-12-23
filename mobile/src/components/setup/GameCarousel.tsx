import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { gameDef, type GameId } from "@/lib/platform/roundGames";
import { GAME_GROUPS, playersLabel } from "@/lib/platform/roundSetupForm";
import { colors, fonts, radius } from "~/lib/theme.ts";

const choices = [null, ...GAME_GROUPS.flatMap(group => group.ids.map(gameDef))];

/** Browse without changing the round; selecting a card applies the choice. */
export function GameCarousel({ gameId, playerCount, onPick, onSettings }: {
  gameId: GameId | ""; playerCount: number; onPick: (id: GameId | "") => void; onSettings: () => void;
}) {
  const indexFor = (id: GameId | "") => Math.max(0, choices.findIndex(game => (game?.id ?? "") === id));
  const [index, setIndex] = useState(() => indexFor(gameId));
  const [width, setWidth] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    const next = indexFor(gameId);
    setIndex(next);
    if (width) scroll.current?.scrollTo({ x: next * width, animated: false });
  }, [gameId, width]);
  const go = (next: number) => {
    const target = Math.max(0, Math.min(choices.length - 1, next));
    setIndex(target);
    scroll.current?.scrollTo({ x: target * width, animated: true });
  };
  const choice = choices[index];
  const fits = !choice || choice.players.includes(playerCount);
  const selected = (choice?.id ?? "") === gameId;
  return <View style={styles.wrap}>
    <View style={styles.top}>
      <Text style={styles.eyebrow}>CHOOSE YOUR GAME</Text>
      <Text style={styles.counter}>{index + 1} / {choices.length}</Text>
    </View>
    <View style={styles.carousel}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous game" disabled={index === 0} onPress={() => go(index - 1)} style={[styles.arrow, index === 0 && styles.disabled]}><Text style={styles.arrowText}>‹</Text></Pressable>
      <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.track} onLayout={e => setWidth(e.nativeEvent.layout.width)} onMomentumScrollEnd={e => { if (width) setIndex(Math.max(0, Math.min(choices.length - 1, Math.round(e.nativeEvent.contentOffset.x / width)))); }}>
        {choices.map(game => <View key={game?.id ?? "none"} style={[styles.card, { width }]}>
          <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>{game?.name ?? "No Game"}</Text>
          <Text style={styles.description} numberOfLines={3}>{game?.blurb ?? "Play your round without a main game."}</Text>
          <Text style={styles.players}>{game ? playersLabel(game.players) : "Any group size"}</Text>
        </View>)}
      </ScrollView>
      <Pressable accessibilityRole="button" accessibilityLabel="Next game" disabled={index === choices.length - 1} onPress={() => go(index + 1)} style={[styles.arrow, index === choices.length - 1 && styles.disabled]}><Text style={styles.arrowText}>›</Text></Pressable>
    </View>
    {!fits && <Text style={styles.warning}>{`This game needs ${playersLabel(choice!.players)}.`}</Text>}
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !fits, selected }} disabled={!fits} onPress={() => onPick(choice?.id ?? "")} style={[styles.choose, !fits && styles.disabled]}><Text style={styles.chooseText}>{selected ? "Selected" : "Select Game"}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Game and side game settings" onPress={onSettings} style={styles.settings}><Text style={styles.settingsText}>Settings</Text></Pressable>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, gap: 6 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { fontFamily: fonts.bold, color: colors.goldBright, fontSize: 11, letterSpacing: 1.4 },
  counter: { fontFamily: fonts.semibold, color: colors.wizardMuted, fontSize: 11 },
  carousel: { flexDirection: "row", alignItems: "center", marginHorizontal: -16 },
  track: { flex: 1 },
  arrow: { width: 32, alignItems: "center", justifyContent: "center", minHeight: 44 },
  arrowText: { fontFamily: fonts.regular, color: colors.goldBright, fontSize: 30 },
  disabled: { opacity: 0.35 },
  card: { minHeight: 94, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", gap: 4 },
  name: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream, textAlign: "center" },
  description: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 15, color: colors.cream, textAlign: "center" },
  players: { fontFamily: fonts.semibold, fontSize: 11, color: colors.goldBright },
  warning: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted, textAlign: "center" },
  actions: { flexDirection: "row", gap: 8 },
  choose: { flex: 1, minHeight: 40, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  chooseText: { fontFamily: fonts.bold, fontSize: 14, color: colors.page },
  settings: { minHeight: 40, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.wizardLine, alignItems: "center", justifyContent: "center" },
  settingsText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
});
