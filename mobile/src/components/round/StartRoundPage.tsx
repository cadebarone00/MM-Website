import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/**
 * Start Round page (project_specs.md "Start Round page: one page before every round", owner 2026-12-07): where you begin
 * a round in Play, Trips, Tourneys and Leagues. Top to bottom: Hi {name} · the snapshot of what you're playing in · Your
 * Round (stroke: course + tee; match: the two sides) · your card (tee time, hole) · when attesting is on, the player
 * you're marking and their card · Start Round. Each kind of event fills in `StartRoundData` (lib/startRoundData.ts).
 */
export type StartRoundKind = "play" | "trip" | "tourney" | "league";
export type StartRoundPlayer = { name: string; photo?: string | null; line?: string | null; teeTime: string; hole: string; color?: string | null };
export type StartRoundSide = { name: string; color?: string | null; players: { name: string; photo?: string | null }[] };
export type StartRoundData = {
  firstName: string;
  kind: StartRoundKind;
  snapshot: { title: string; subtitle?: string | null; lines: { icon: SFSymbol; text: string }[]; chips: string[]; band?: string | null };
  round:
    | { type: "stroke"; course: string; place?: string | null; tee?: { name: string; yards?: number | null; rating?: number | null; slope?: number | null } | null; holes: string; roundLabel?: string | null }
    | { type: "match"; title: string; sides: [StartRoundSide, StartRoundSide] };
  me: StartRoundPlayer;
  /** Attesting is on: the player I'm marking (null / missing = attesting off, the section isn't shown). */
  marking?: StartRoundPlayer | null;
};

const SNAPSHOT_LABEL: Record<StartRoundKind, string> = { play: "Today's Round", trip: "The Trip", tourney: "The Tourney", league: "The League" };
const SNAPSHOT_ICON: Record<StartRoundKind, SFSymbol> = { play: "figure.golf", trip: "suitcase.fill", tourney: "trophy.fill", league: "person.3.fill" };

/** The tee's color as a little square (common tee names; anything else is grey). */
const TEE_COLORS: Record<string, string> = { black: "#111111", blue: "#5b8bd6", white: "#f5f2ea", red: "#c8372d", gold: "#c9a86e", yellow: "#e8cf3a", green: "#3f8a4f", silver: "#b9bcc2" };
const teeColor = (name: string) => TEE_COLORS[name.toLowerCase().match(/[a-z]+/g)?.find((w) => TEE_COLORS[w]) ?? ""] ?? "#9a9a9a";

export function StartRoundPage({ data, onStart, onBack, busy = false, problem }: {
  data: StartRoundData; onStart: () => void; onBack?: () => void; busy?: boolean; problem?: string | null;
}) {
  const { snapshot, round, me, marking } = data;
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.top}>
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} onPress={onBack} style={styles.back}>
            <SymbolView name="chevron.left" size={18} tintColor={colors.gold} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
        <Text style={styles.hi} accessibilityRole="header">Hi {data.firstName}</Text>
        <Text style={styles.intro}>{marking ? "Here's what you're playing and who you're marking." : "Here's what you're playing."}</Text>

        <Text style={styles.label}>{SNAPSHOT_LABEL[data.kind]}</Text>
        <View style={styles.box}>
          <View style={styles.snapHead}>
            <View style={styles.badge}><SymbolView name={SNAPSHOT_ICON[data.kind]} size={22} tintColor={colors.maroon900} /></View>
            <View style={styles.flex}>
              <Text style={styles.snapTitle} numberOfLines={2}>{snapshot.title}</Text>
              {snapshot.subtitle ? <Text style={styles.muted} numberOfLines={1}>{snapshot.subtitle}</Text> : null}
            </View>
          </View>
          <View style={styles.divider} />
          {snapshot.lines.map((line) => (
            <View key={line.text} style={styles.line}>
              <SymbolView name={line.icon} size={16} tintColor={colors.goldBright} />
              <Text style={styles.lineText} numberOfLines={1}>{line.text}</Text>
            </View>
          ))}
          <View style={styles.chips}>
            {snapshot.chips.map((chip) => <View key={chip} style={[styles.chip, chip === "Attesting" && styles.chipGold]}><Text style={[styles.chipText, chip === "Attesting" && styles.chipTextGold]}>{chip}</Text></View>)}
          </View>
          {snapshot.band ? <View style={styles.band}><Text style={styles.bandText}>{snapshot.band}</Text></View> : null}
        </View>

        <Text style={styles.label}>Your Round</Text>
        <View style={styles.box}>
          {round.type === "stroke" ? (
            <>
              <Text style={styles.roundTitle} numberOfLines={2}>{round.course}</Text>
              {round.place ? <Text style={styles.muted}>{round.place}</Text> : null}
              {round.tee ? (
                <View style={styles.teeRow}>
                  <View style={styles.teeSquare}><View style={[styles.teeFill, { backgroundColor: teeColor(round.tee.name) }]} /></View>
                  <Text style={styles.lineText}>{[round.tee.name, round.tee.yards ? `${round.tee.yards.toLocaleString()} yds` : null,
                    round.tee.rating != null && round.tee.slope != null ? `${round.tee.rating} / ${round.tee.slope}` : null].filter(Boolean).join(" · ")}</Text>
                </View>
              ) : null}
              <Text style={styles.gold}>{[round.roundLabel, round.holes].filter(Boolean).join(" · ")}</Text>
            </>
          ) : (
            <>
              <Text style={styles.roundTitle}>{round.title}</Text>
              <View style={styles.match}>
                <Side side={round.sides[0]} />
                <Text style={styles.vs}>vs</Text>
                <Side side={round.sides[1]} />
              </View>
            </>
          )}
        </View>

        <PlayerCard player={me} />
        {marking ? (
          <>
            <Text style={styles.label}>The player you&apos;re marking is</Text>
            <PlayerCard player={marking} />
          </>
        ) : null}
        {problem ? <Text style={styles.problem} accessibilityRole="alert">{problem}</Text> : null}
      </ScrollView>
      <View style={styles.bottom}>
        <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); onStart(); }}
          style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
          {busy ? <ActivityIndicator color={colors.maroon900} /> : <Text style={styles.startText}>Start Round</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Side({ side }: { side: StartRoundSide }) {
  return (
    <View style={styles.side}>
      <View style={[styles.sideBar, { backgroundColor: side.color ?? colors.gold }]} />
      <Text style={styles.sideName} numberOfLines={1}>{side.name}</Text>
      {side.players.map((p) => (
        <View key={p.name} style={styles.sidePlayer}>
          <Avatar name={p.name} photoUrl={p.photo ?? null} size={28} />
          <Text style={styles.sidePlayerName} numberOfLines={1}>{p.name}</Text>
        </View>
      ))}
    </View>
  );
}

function PlayerCard({ player }: { player: StartRoundPlayer }) {
  return (
    <View style={[styles.box, styles.card]}>
      <Avatar name={player.name} photoUrl={player.photo ?? null} size={44} />
      <View style={styles.flex}>
        <Text style={styles.cardName} numberOfLines={1}>{player.name}</Text>
        {player.line ? <Text style={styles.muted} numberOfLines={1}>{player.line}</Text> : null}
      </View>
      <View style={styles.stat}><Text style={styles.statValue}>{player.teeTime}</Text><Text style={styles.statLabel}>Tee Time</Text></View>
      <View style={styles.statLine} />
      <View style={styles.stat}><Text style={styles.statValue}>{player.hole}</Text><Text style={styles.statLabel}>Hole</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  flex: { flex: 1, minWidth: 0 },
  top: { height: 46, paddingHorizontal: gutter, justifyContent: "center" },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine },
  body: { paddingHorizontal: gutter, paddingBottom: 24, gap: 10 },
  hi: { textAlign: "center", fontFamily: fonts.bold, fontSize: 30, color: colors.cream },
  intro: { textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted, marginBottom: 6 },
  label: { marginTop: 10, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  box: { padding: 14, gap: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  snapHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  snapTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.wizardLine, marginVertical: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 10 },
  lineText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  chip: { flexGrow: 1, minHeight: 38, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine },
  chipGold: { borderColor: colors.gold, backgroundColor: "rgba(201,168,110,0.14)" },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  chipTextGold: { color: colors.goldBright },
  band: { marginTop: 2, marginHorizontal: -14, marginBottom: -14, paddingVertical: 9, alignItems: "center", backgroundColor: "rgba(201,168,110,0.18)", borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  bandText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  roundTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  teeRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  teeSquare: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: colors.cream, padding: 3 },
  teeFill: { flex: 1, borderRadius: 2 },
  gold: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  match: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  side: { flex: 1, gap: 6 },
  sideBar: { height: 4, borderRadius: 2 },
  sideName: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 0.8, color: colors.wizardMuted, textTransform: "uppercase" },
  sidePlayer: { flexDirection: "row", alignItems: "center", gap: 8 },
  sidePlayerName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  vs: { fontFamily: fonts.bold, fontSize: 16, color: colors.gold },
  card: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6 },
  cardName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  stat: { alignItems: "center", minWidth: 48 },
  statValue: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.wizardMuted },
  statLine: { width: StyleSheet.hairlineWidth, alignSelf: "stretch", backgroundColor: colors.wizardLine },
  problem: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: "#ffb4a8" },
  bottom: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  start: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  startText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
  pressed: { opacity: 0.85 },
});
