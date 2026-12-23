import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "~/components/Text.tsx";
import { router } from "expo-router";
import { SimulatorShell, SimButton, SimPillSlot, SimRow } from "~/components/dev/SimulatorShell.tsx";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { TripAreaHeader } from "~/components/trips/TripAreaHeader.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { SelectionReveal, TeamEdgeGlow } from "~/components/trips/TripSelectionRoom.tsx";
import { teamPaint } from "~/components/trips/teamPaint.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

export default function MatchSelectionAnimation() {
  const [team, setTeam] = useState<0 | 1>(0);
  const [players, setPlayers] = useState(2);
  const [replay, setReplay] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const { width } = useWindowDimensions();
  const paint = teamPaint({ teamColors: ["maroon", "white"] });
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion); const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion); return () => sub.remove(); }, []);
  return <SimulatorShell title="Match Selection animation" ownsSafeArea controls={<>
    <SimRow label="Team" items={[[0, "Maroon"], [1, "White"]]} value={team} onChange={value => { setTeam(value); setReplay(0); }} />
    <SimRow label="Players" items={[[1, "Single"], [2, "Pair"]]} value={players} onChange={value => { setPlayers(value); setReplay(0); }} />
    <SimButton label="Replay animation" onPress={() => setReplay(n => n + 1)} />
  </>}>
    <FullScreenPage style={styles.page}>
      <TripAreaHeader title="Match Selection" onBack={() => router.back()} right={<SimPillSlot />} />
      <Pressable accessibilityRole="button" onPress={() => setReplay(n => n + 1)} style={styles.start}><Text style={styles.startText}>Start</Text></Pressable>
      <View style={styles.match}>
        <Text style={styles.title}>Match 1</Text><Text style={styles.time}>8:00 AM</Text>
        <View style={styles.line}>
          <View style={styles.side}>{team === 0 && replay > 0 && Array.from({ length: players }, (_, i) => <SelectionReveal key={`0:${i}`} token={{ id: replay, delay: i * 3000, buzz: i === 0 }} team={0} width={width} reduceMotion={reduceMotion}>
            <GoldBox outline="none" style={styles.left}><View style={styles.player}><TeamEdgeGlow color={paint[0].glow} side="left" /><Text style={[styles.name, styles.leftName]}>{i === 0 ? "Cade Barone" : "Cam Latto"}</Text></View></GoldBox>
          </SelectionReveal>)}</View>
          <GoldBox outline="none" style={styles.vsBox}><View style={styles.vsInside}><Text style={styles.title}>VS</Text></View></GoldBox>
          <View style={styles.side}>{team === 1 && replay > 0 && Array.from({ length: players }, (_, i) => <SelectionReveal key={`1:${i}`} token={{ id: replay, delay: i * 3000, buzz: i === 0 }} team={1} width={width} reduceMotion={reduceMotion}>
            <GoldBox outline="none" style={styles.right}><View style={styles.player}><TeamEdgeGlow color={paint[1].glow} side="right" /><Text style={styles.name}>{i === 0 ? "Jake Parker" : "Mike Chen"}</Text></View></GoldBox>
          </SelectionReveal>)}</View>
        </View>
      </View>
    </FullScreenPage>
  </SimulatorShell>;
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.page }, match: { marginTop: 24, paddingVertical: 10, gap: 6, backgroundColor: colors.boardTop },
  start: { alignSelf: "center", minHeight: 40, paddingHorizontal: 24, borderRadius: radius.pill, backgroundColor: colors.goldBright, justifyContent: "center", marginTop: 16 },
  startText: { fontFamily: fonts.bold, fontSize: 15, color: colors.page },
  title: { color: colors.boardGold, fontFamily: fonts.bold, fontSize: 13, textAlign: "center" }, time: { color: colors.white, fontFamily: fonts.regular, fontSize: 12, textAlign: "center" },
  line: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: gutter }, side: { flex: 1, gap: 6 }, vsBox: { width: 48, height: 48 }, vsInside: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  left: { marginLeft: -gutter - radius.card }, right: { marginRight: -gutter - radius.card }, player: { minHeight: 48, justifyContent: "center", paddingHorizontal: 12 },
  name: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 14 }, leftName: { textAlign: "right" },
});
