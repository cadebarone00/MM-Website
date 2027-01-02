import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { BackButton } from "~/components/BackButton.tsx";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { TeamEdgeGlow } from "~/components/trips/TripSelectionRoom.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { greeting } from "~/lib/startRoundData.ts";

/**
 * Start Round page (project_specs.md "Start Round page: one page before every round", owner 2026-12-07): where you begin
 * a round in Play, Trips, Tourneys and Leagues. Always ONE static screen, no scrolling (owner 2026-12-07), every box a
 * match box (LiftedBox, no outline). Top to bottom:
 *   Play (owner 2026-12-12): top row (back arrow + "Today's Round") · the snapshot box · the group: attesting = my card +
 *   Marking For + their card; Scorekeeper = "Scorekeeper" + their card, then the rest with me on top; Individual = everyone
 *   else, then me last · Start Round.
 *   Trip / Tourney / League: Hi {name} · the snapshot box 24px below (no header) · Your Round + its box (stroke: course +
 *   tee; match: the two sides) · my card · (attesting) Marking For + their card · Start Round.
 * Each kind of event fills in `StartRoundData` (lib/startRoundData.ts).
 */
/** "drill" (owner 2026-12-12): the same page before a drill; the top box is the drill instead of the course + tee. */
export type StartRoundKind = "play" | "trip" | "tourney" | "league" | "drill";
export type StartRoundPlayer = { name: string; photo?: string | null; line?: string | null; teeTime: string; hole: string; color?: string | null };
export type StartRoundSide = { name: string; color?: string | null; players: { name: string; photo?: string | null }[] };
export type StartRoundData = {
  firstName: string;
  kind: StartRoundKind;
  snapshot: { title: string; subtitle?: string | null; lines: { icon: SFSymbol; text: string }[]; chips: string[]; band?: string | null };
  round:
    | { type: "stroke"; course: string; place?: string | null; tee?: { name: string; yards?: number | null; rating?: number | null; slope?: number | null } | null; holes: string; roundLabel?: string | null }
    | { type: "match"; title: string; sides: [StartRoundSide, StartRoundSide] }
    /** A drill: no course, no Your Round box. */
    | { type: "none" };
  me: StartRoundPlayer;
  /** Attesting is on: the player I'm marking (null / missing = attesting off, the section isn't shown). */
  marking?: StartRoundPlayer | null;
  /** Play, attesting off (owner 2026-12-12): the whole group in order. Scorekeeper rounds put the scorekeeper under its own
   *  title; Individual rounds list everyone else, then me last. Missing = just my card (+ Marking For). */
  group?: { scorekeeper: StartRoundPlayer | null; players: StartRoundPlayer[] } | null;
};

const SNAPSHOT_ICON: Record<StartRoundKind, SFSymbol> = { play: "figure.golf", trip: "suitcase.fill", tourney: "trophy.fill", league: "person.3.fill", drill: "target" };

/** The tee's color as a little square (common tee names; anything else is grey). */
const TEE_COLORS: Record<string, string> = { black: "#111111", blue: "#5b8bd6", white: "#f5f2ea", red: "#c8372d", gold: defaultColors.gold, yellow: "#e8cf3a", green: "#3f8a4f", silver: "#b9bcc2" };
const teeColor = (name: string) => TEE_COLORS[name.toLowerCase().match(/[a-z]+/g)?.find((w) => TEE_COLORS[w]) ?? ""] ?? "#9a9a9a";

export function StartRoundPage({ data, onStart, onBack, busy = false, problem }: {
  data: StartRoundData; onStart: () => void; onBack?: () => void; busy?: boolean; problem?: string | null;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { snapshot, round, me, marking, group } = data;
  const drill = data.kind === "drill";
  // A drill uses Play's top row (back arrow + title, no greeting).
  const play = data.kind === "play" || drill;
  // Always one screen: on a short phone (iPhone SE size) the snapshot's small date / place lines step aside; chips stay.
  const compact = useWindowDimensions().height < 760;
  // A full group (4–5 cards) gets slimmer cards so it still fits on one screen.
  const dense = !!group && group.players.length + (group.scorekeeper ? 1 : 0) > 3;
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      {/* Play (owner 2026-12-12): the app's normal top row, back arrow in its usual spot, title "Today's Round", no greeting. */}
      {play ? <><PageHeader title={drill ? "Today's Drill" : "Play Setup"} back={!!onBack} onBack={onBack} tone="dark" />{!drill && <Text style={styles.playStepHeading}>Today's Round</Text>}</> : null}
      <View style={styles.body}>
        {/* Hi {name} centered; the back arrow (Round Setup) sits on the same line, so it costs no height. */}
        {!play ? (
          <View style={[styles.hiRow, compact && styles.hiRowCompact]}>
            {onBack ? (
              <BackButton onPress={onBack} />
            ) : null}
            <Text style={[styles.hi, onBack && styles.hiWithBack, compact && styles.hiCompact, data.kind === "trip" && styles.tripHi]} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{greeting(new Date())} {data.firstName}</Text>
          </View>
        ) : null}

        {/* Play: the snapshot sits right under the top row. */}
        {!play ? <View style={styles.gap24} /> : null}
        {data.kind === "trip" ? <View style={styles.tripSnapshot}>
          <Text style={styles.snapTitle}>{snapshot.title}</Text>
          {!!snapshot.subtitle && <Text style={styles.muted}>{snapshot.subtitle}</Text>}
          {snapshot.lines.map((line) => <Text key={line.text} style={styles.muted}>{line.text}</Text>)}
        </View> : <LiftedBox outline="none" contentStyle={styles.box}>
          <View style={styles.snapHead}>
            <View style={styles.badge}><SymbolView name={SNAPSHOT_ICON[data.kind]} size={20} tintColor={colors.page} /></View>
            <View style={styles.flex}>
              <Text style={styles.snapTitle} numberOfLines={1}>{snapshot.title}</Text>
              {snapshot.subtitle ? <Text style={styles.muted} numberOfLines={1}>{snapshot.subtitle}</Text> : null}
            </View>
          </View>
          <View style={styles.divider} />
          {!compact && snapshot.lines.map((line) => (
            <View key={line.text} style={styles.line}>
              <SymbolView name={line.icon} size={15} tintColor={colors.goldBright} />
              <Text style={styles.lineText} numberOfLines={1}>{line.text}</Text>
            </View>
          ))}
          <View style={styles.chips}>
            {snapshot.chips.map((chip) => <View key={chip} style={[styles.chip, chip === "Attesting" && styles.chipGold]}><Text style={[styles.chipText, chip === "Attesting" && styles.chipTextGold]} numberOfLines={1}>{chip}</Text></View>)}
          </View>
          {snapshot.band ? <View style={styles.band}><Text style={styles.bandText} numberOfLines={1}>{snapshot.band}</Text></View> : null}
        </LiftedBox>}

        {/* Play: the snapshot already names the course, so no separate Your Round box. */}
        {!play && round.type !== "none" && (
          <>
            <Text style={styles.label}>Your Round</Text>
            <YourRoundBox round={round} />
          </>
        )}

        {/* The cards always sit at the bottom, right above Start Round (owner 2026-12-08); spare room goes above them. */}
        <View style={styles.spacer} />
        <View style={styles.cards}>
          {group ? (
            <>
              {group.scorekeeper ? (
                <>
                  <Text style={styles.label}>Scorekeeper</Text>
                  <PlayerCard player={group.scorekeeper} dense={dense} />
                  {group.players.length ? <View style={styles.gapKeeper} /> : null}
                </>
              ) : null}
              {group.players.map((p, i) => <PlayerCard key={`${p.name}-${i}`} player={p} dense={dense} />)}
            </>
          ) : <PlayerCard player={me} />}
          {!group && marking ? (
            <>
              <Text style={styles.label}>Marking For</Text>
              <PlayerCard player={marking} />
            </>
          ) : null}
          {problem ? <Text style={styles.problem} accessibilityRole="alert" numberOfLines={2}>{problem}</Text> : null}
        </View>
      </View>
      <View style={styles.bottom}>
        <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); onStart(); }}
          style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
          {busy ? <ActivityIndicator color={colors.page} /> : <Text style={styles.startText}>{drill ? "Start Drill" : "Start Round"}</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

/** One side of the match: always room for two players (so 1 v 1 and 2 v 2 are the same size); one player sits in the middle. */
/**
 * The "Your Round" box (stroke: course, tee, round · holes · place; match: the two sides). Exported for the trip Round
 * Setup's Round Preview (owner 2026-12-16): the organizer sees exactly the card players will.
 */
export function YourRoundBox({ round }: { round: Exclude<StartRoundData["round"], { type: "none" }> }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
      <LiftedBox outline="none" contentStyle={styles.box}>
        {round.type === "stroke" ? (
          <>
            <Text style={styles.roundTitle} numberOfLines={1}>{courseDisplayName(round.course)}</Text>
            {round.tee ? (
              <View style={styles.teeRow}>
                <View style={styles.teeSquare}><View style={[styles.teeFill, { backgroundColor: teeColor(round.tee.name) }]} /></View>
                <Text style={styles.lineText} numberOfLines={1}>{[round.tee.name, round.tee.yards ? `${round.tee.yards.toLocaleString()} yds` : null,
                  round.tee.rating != null && round.tee.slope != null ? `${round.tee.rating} / ${round.tee.slope}` : null].filter(Boolean).join(" · ")}</Text>
              </View>
            ) : null}
            <Text style={styles.gold} numberOfLines={1}>{[round.roundLabel, round.holes, round.place].filter(Boolean).join(" · ")}</Text>
          </>
        ) : (
          <>
            {/* The Match Selection match row (owner 2026-12-08): team names on their own side, players in curved boxes with
                the team color glowing in from the outside edge, VS in the middle. Same height for 1 v 1 and 2 v 2. */}
            <Text style={styles.roundTitle} numberOfLines={1}>{round.title}</Text>
            <View style={styles.teamNames}>
              <Text style={styles.teamName} numberOfLines={1}>{round.sides[0].name}</Text>
              <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>{round.sides[1].name}</Text>
            </View>
            <View style={styles.match}>
              <Side side={round.sides[0]} align="left" />
              <GoldBox outline="none" style={styles.vsBox}><View style={styles.vsBoxInside}><Text style={styles.vs}>VS</Text></View></GoldBox>
              <Side side={round.sides[1]} align="right" />
            </View>
          </>
        )}
      </LiftedBox>
  );
}

function Side({ side, align }: { side: StartRoundSide; align: "left" | "right" }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const right = align === "right";
  return (
    <View style={styles.side}>
      {side.players.slice(0, 2).map((p) => (
        <GoldBox key={p.name} outline="none">
          <View style={[styles.player, right && styles.playerRight]}>
            <TeamEdgeGlow color={side.color ?? colors.gold} side={align} />
            <Avatar name={p.name} photoUrl={p.photo ?? null} size={24} />
            <Text style={[styles.playerName, right && styles.playerNameRight]} numberOfLines={1}>{p.name}</Text>
          </View>
        </GoldBox>
      ))}
    </View>
  );
}

export function PlayerCard({ player, dense = false }: { player: StartRoundPlayer; dense?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <LiftedBox outline="none" contentStyle={[styles.box, styles.card, dense && styles.cardDense]}>
      <Avatar name={player.name} photoUrl={player.photo ?? null} size={dense ? 32 : 40} />
      <View style={styles.flex}>
        <Text style={styles.cardName} numberOfLines={1}>{player.name}</Text>
        {player.line ? <Text style={styles.muted} numberOfLines={1}>{player.line}</Text> : null}
      </View>
      {/* A drill has no tee time or hole (both empty): the card is just me. */}
      {player.teeTime || player.hole ? (
        <>
          <View style={styles.stat}><Text style={styles.statValue}>{player.teeTime}</Text><Text style={styles.statLabel}>Tee Time</Text></View>
          <View style={styles.statLine} />
          <View style={styles.stat}><Text style={styles.statValue}>{player.hole}</Text><Text style={styles.statLabel}>Hole</Text></View>
        </>
      ) : null}
    </LiftedBox>
  );
}

// Maroon Masters (owner 2026-12-23): the whole page and its round box take the mod's maroon palette.
const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  playStepHeading: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center", paddingBottom: 4 },
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1, minWidth: 0 },
  // The greeting sits 32pt lower, 32pt type on ONE line (shrinks to fit a long name; owner 2026-12-08); a short phone gets a little less.
  hiRow: { minHeight: 44, justifyContent: "center", marginTop: 38 },
  back: { position: "absolute", left: 0, zIndex: 1, width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine },
  // 32pt between the last card and Start Round (owner 2026-12-08), no line between them.
  body: { flex: 1, paddingHorizontal: gutter, paddingBottom: 32, gap: 8 },
  // A long name shrinks to fit 24pt from each side of the screen (the page gutter is 16, so 8 more; owner 2026-12-08).
  hi: { textAlign: "center", paddingHorizontal: 24 - gutter, fontFamily: fonts.bold, fontSize: 32, lineHeight: 38, color: colors.cream },
  tripHi: { textAlign: "left", paddingHorizontal: 0, paddingLeft: 48 },
  tripSnapshot: { gap: 3 },
  // With the back arrow on the same line, the text keeps clear of it on both sides (stays centered).
  hiWithBack: { paddingHorizontal: 48 },
  hiCompact: { fontSize: 28, lineHeight: 34 },
  hiRowCompact: { marginTop: 14 },
  gap24: { height: 24 - 8 },
  gapKeeper: { height: 4 },
  cardDense: { paddingVertical: 8 },
  label: { marginTop: 6, fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  box: { padding: 12, gap: 6 },
  spacer: { flex: 1, minHeight: 8 },
  cards: { gap: 8 },
  snapHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  snapTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.wizardLine, marginVertical: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 10 },
  lineText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  chip: { flexGrow: 1, minHeight: 32, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine },
  chipGold: { borderColor: colors.gold, backgroundColor: withAlpha(colors.gold, 0.14) },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  chipTextGold: { color: colors.goldBright },
  band: { marginTop: 2, marginHorizontal: -12, marginBottom: -12, paddingVertical: 7, alignItems: "center", backgroundColor: withAlpha(colors.gold, 0.18), borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  bandText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  roundTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  teeRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  teeSquare: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: colors.cream, padding: 3 },
  teeFill: { flex: 1, borderRadius: 2 },
  gold: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  teamNames: { flexDirection: "row", gap: 8 },
  teamName: { flex: 1, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.8, color: colors.wizardMuted, textTransform: "uppercase" },
  teamNameRight: { textAlign: "right" },
  match: { flexDirection: "row", alignItems: "center", gap: 8 },
  // Two 38pt player boxes + the gap, whether 1 or 2 players (1 v 1 centers its one box).
  side: { flex: 1, height: 38 * 2 + 6, justifyContent: "center", gap: 6 },
  player: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, overflow: "hidden" },
  playerRight: { flexDirection: "row-reverse" },
  playerName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  playerNameRight: { textAlign: "right" },
  vsBox: { width: 44, height: 44 },
  vsBoxInside: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  vs: { fontFamily: fonts.bold, fontSize: 13, color: colors.gold },
  card: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  stat: { alignItems: "center", minWidth: 48 },
  statValue: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.wizardMuted },
  statLine: { width: StyleSheet.hairlineWidth, alignSelf: "stretch", backgroundColor: colors.wizardLine },
  problem: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.errorOnMaroon },
  bottom: { paddingHorizontal: gutter, paddingBottom: 6 },
  start: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  startText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.page },
  pressed: { opacity: 0.85 },
});
const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
