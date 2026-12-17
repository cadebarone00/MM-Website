import { useState } from "react";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";
import { DestinationSnapshot, type JoinDestination } from "./DestinationSnapshot.tsx";

/**
 * The page that opens when you're invited (link, Messages invite, Activity; spec "Join pages for Trips, Tourneys and
 * Leagues", owner 2026-12-16): the Start Round look. One static screen: "You've been invited to" · the event box · Who's in (the match
 * box's faces + "+N" row; tap = everyone in a slide-up) · spare room · my card · Join. Play keeps the old top row.
 */
export type JoinKind = "play" | "trip" | "tourney" | "league";
export type JoinInvite = { title: string; subtitle?: string | null; lines: { icon: SFSymbol; text: string }[]; chips?: string[] };
export type JoinPlayer = { id: string; name: string; photo?: string | null; organizer?: boolean; username?: string | null };
export type JoinMe = { name: string; photo?: string | null; line?: string | null };

const ICON: Record<JoinKind, SFSymbol> = { play: "figure.golf", trip: "suitcase.fill", tourney: "trophy.fill", league: "person.3.fill" };
export const JOIN_NOUN: Record<JoinKind, string> = { play: "Round", trip: "Trip", tourney: "Tourney", league: "League" };
/** Faces shown before the "+N" circle (same as the match box). */
const FACES = 4;

export function JoinInvitePage({ kind, invite, loading = false, notice, action, busy = false, problem, onBack, invited = false, me, players, onOpenPlayer, handicap, decline, destination, onOpenDestination }: {
  kind: JoinKind;
  /** The event; null = nothing to show (a broken link). */
  invite: JoinInvite | null;
  loading?: boolean;
  /** A note under the event for every state that isn't "join" (already in, closed, broken link). */
  notice?: { title: string; text?: string | null } | null;
  /** The gold button; null = no button (still loading). */
  action: { label: string; onPress: () => void } | null;
  busy?: boolean;
  problem?: string | null;
  onBack?: () => void;
  /** The new Start Round top ("You've been invited to"); false = the old "Join a Trip" top row (Play). */
  invited?: boolean;
  /** My card at the bottom, right above the button. */
  me?: JoinMe | null;
  /** Who's in (organizer first). Missing = no Who's in row. */
  players?: JoinPlayer[] | null;
  onOpenPlayer?: (player: JoinPlayer) => void;
  /** A Net event and I have no handicap: the box to type it in, above the button. */
  handicap?: { value: string; onChange: (value: string) => void; note?: string | null } | null;
  /** A friend's invite: a small Decline under the gold button. */
  decline?: { onPress: () => void } | null;
  /** A trip in (or near) one of our golf places: the photo + Top 10 snapshot under Who's in (spec "Destination snapshots"). */
  destination?: JoinDestination | null;
  onOpenDestination?: () => void;
}) {
  const noun = JOIN_NOUN[kind];
  const compact = useWindowDimensions().height < 760;
  const [listOpen, setListOpen] = useState(false);
  const greet = invited;
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      {greet ? (
        <>
        {/* The back arrow in its normal top-left spot (owner 2026-12-16), "You've been invited to" below it (owner 2026-12-16). */}
        <View style={styles.topRow}><PageHeader title="" back={!!onBack} onBack={onBack} tone="dark" /></View>
        <View style={[styles.hiRow, compact && styles.hiRowCompact]}>
          <Text style={[styles.hi, compact && styles.hiCompact]} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            You&apos;ve been invited to
          </Text>
        </View>
        </>
      ) : (
        <>
          <PageHeader title={`Join a ${noun}`} back onBack={onBack} tone="dark" />
          <Text style={styles.heading}>{noun} Invite</Text>
        </>
      )}
      <View style={styles.body}>
        {greet ? <View style={styles.gap24} /> : null}
        {loading ? (
          <LiftedBox outline="none" contentStyle={[styles.box, styles.loading]}><ActivityIndicator color={colors.goldBright} /></LiftedBox>
        ) : invite ? (
          <LiftedBox outline="none" contentStyle={styles.box}>
            <View style={styles.snapHead}>
              <View style={styles.badge}><SymbolView name={ICON[kind]} size={20} tintColor={colors.maroon900} /></View>
              <View style={styles.flex}>
                <Text style={styles.snapTitle} numberOfLines={1}>{invite.title}</Text>
                {invite.subtitle ? <Text style={styles.muted} numberOfLines={1}>{invite.subtitle}</Text> : null}
              </View>
            </View>
            {invite.lines.length ? <View style={styles.divider} /> : null}
            {!compact && invite.lines.map((line) => (
              <View key={line.text} style={styles.line}>
                <SymbolView name={line.icon} size={15} tintColor={colors.goldBright} />
                <Text style={styles.lineText} numberOfLines={1}>{line.text}</Text>
              </View>
            ))}
            {invite.chips?.length ? (
              <View style={styles.chips}>
                {invite.chips.map((chip) => <View key={chip} style={styles.chip}><Text style={styles.chipText} numberOfLines={1}>{chip}</Text></View>)}
              </View>
            ) : null}
          </LiftedBox>
        ) : null}

        {!loading && invite && players?.length ? <WhosIn players={players} onPress={() => setListOpen(true)} /> : null}

        {!loading && invite && destination ? <DestinationSnapshot destination={destination} compact={compact || !!handicap}onOpen={() => onOpenDestination?.()} /> : null}

        {notice ? (
          <LiftedBox outline="none" contentStyle={styles.box}>
            <Text style={styles.noticeTitle}>{notice.title}</Text>
            {notice.text ? <Text style={styles.muted}>{notice.text}</Text> : null}
          </LiftedBox>
        ) : null}

        {/* Spare room sits above my card (Start Round, owner 2026-12-08). */}
        <View style={styles.spacer} />
        <View style={styles.cards}>
          {me && !loading ? (
            <LiftedBox outline="none" contentStyle={[styles.box, styles.card]}>
              <Avatar name={me.name} photoUrl={me.photo ?? null} size={40} />
              <View style={styles.flex}>
                <Text style={styles.cardName} numberOfLines={1}>{me.name}</Text>
                {me.line ? <Text style={styles.muted} numberOfLines={1}>{me.line}</Text> : null}
              </View>
            </LiftedBox>
          ) : null}
          {handicap ? (
            <LiftedBox outline="none" contentStyle={styles.box}>
              <Text style={styles.fieldLabel}>Your handicap index</Text>
              <TextInput accessibilityLabel="Your handicap index" value={handicap.value} onChangeText={handicap.onChange} keyboardType="numbers-and-punctuation"
                placeholder="e.g. 12.3" placeholderTextColor={colors.wizardMuted} maxLength={5} style={styles.input} />
              {handicap.note ? <Text style={styles.muted}>{handicap.note}</Text> : null}
            </LiftedBox>
          ) : null}
          {problem ? <Text style={styles.problem} accessibilityRole="alert" numberOfLines={2}>{problem}</Text> : null}
        </View>
      </View>
      <View style={styles.bottom}>
        {action ? (
          <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); action.onPress(); }}
            style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
            {busy ? <ActivityIndicator color={colors.maroon900} /> : <Text style={styles.startText}>{action.label}</Text>}
          </Pressable>
        ) : null}
        {decline && action ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={decline.onPress} hitSlop={8} style={({ pressed }) => [styles.decline, pressed && styles.pressed]}>
            <Text style={styles.declineText}>Decline</Text>
          </Pressable>
        ) : null}
      </View>
      {listOpen && players ? <PlayersSheet players={players} noun={noun} onClose={() => setListOpen(false)} onOpenPlayer={onOpenPlayer} /> : null}
    </SafeAreaView>
  );
}

const playersLabel = (n: number) => `${n} ${n === 1 ? "PLAYER" : "PLAYERS"}`;

/** The match box's bottom-left look (owner 2026-12-16): up to 4 overlapping faces, "+N", then how many are in. */
function WhosIn({ players, onPress }: { players: JoinPlayer[]; onPress: () => void }) {
  const faces = players.slice(0, FACES);
  const more = players.length - faces.length;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`See who's in: ${players.length} ${players.length === 1 ? "player" : "players"}`} onPress={onPress}
      style={({ pressed }) => [styles.whosIn, pressed && styles.pressed]}>
      <View style={styles.faces}>
        {faces.map((p, i) => <View key={p.id} style={[styles.face, i > 0 && styles.faceOverlap]}><Avatar name={p.name} photoUrl={p.photo ?? null} size={26} /></View>)}
        {more > 0 ? <View style={[styles.face, styles.faceOverlap, styles.more]}><Text style={styles.moreText} numberOfLines={1} adjustsFontSizeToFit>{`+${more}`}</Text></View> : null}
      </View>
      <Text style={styles.count} numberOfLines={1}>{playersLabel(players.length)}</Text>
      <SymbolView name="chevron.right" size={12} tintColor={colors.wizardMuted} />
    </Pressable>
  );
}

/** Everyone in, in the standard 85% slide-up (X bottom-right). Tap a person = their profile. */
function PlayersSheet({ players, noun, onClose, onOpenPlayer }: { players: JoinPlayer[]; noun: string; onClose: () => void; onOpenPlayer?: (player: JoinPlayer) => void }) {
  return (
    <SlideUp onClose={onClose}>
      <Text style={styles.sheetTitle} accessibilityRole="header">Who&apos;s In</Text>
      <Text style={styles.sheetSub}>{`${players.length} ${players.length === 1 ? "player" : "players"} in this ${noun.toLowerCase()}`}</Text>
      <ScrollView contentContainerStyle={styles.sheetList}>
        {players.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" disabled={!onOpenPlayer || p.username === null}
            // The sheet slides away first, then their profile opens (a page can't open over a slide-up).
            onPress={() => { onClose(); setTimeout(() => onOpenPlayer?.(p), 350); }} style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
            <Avatar name={p.name} photoUrl={p.photo ?? null} size={40} />
            <Text style={[styles.cardName, styles.flex]} numberOfLines={1}>{p.name}</Text>
            {p.organizer ? <View style={styles.tag}><Text style={styles.tagText}>Organizer</Text></View> : null}
          </Pressable>
        ))}
      </ScrollView>
      <SheetClose corner onPress={onClose} />
    </SlideUp>
  );
}

// Same sizes and colors as StartRoundPage.
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  heading: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center", paddingBottom: 4 },
  topRow: { paddingHorizontal: gutter },
  // The top row is 52pt, so the greeting lands where Start Round's does (38pt down); a short phone gets a little less.
  hiRow: { minHeight: 44, justifyContent: "center", marginTop: 38 - 52, paddingHorizontal: gutter },
  hiRowCompact: { marginTop: 0 },
  hi: { textAlign: "center", paddingHorizontal: 24 - gutter, fontFamily: fonts.bold, fontSize: 32, lineHeight: 38, color: colors.cream },
  hiCompact: { fontSize: 28, lineHeight: 34 },
  gap24: { height: 24 - 8 },
  body: { flex: 1, paddingHorizontal: gutter, paddingBottom: 32, gap: 8 },
  flex: { flex: 1, minWidth: 0 },
  box: { padding: 12, gap: 6 },
  loading: { minHeight: 120, alignItems: "center", justifyContent: "center" },
  snapHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  snapTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.wizardMuted },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.wizardLine, marginVertical: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 10 },
  lineText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  chip: { flexGrow: 1, minHeight: 32, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  // Who's in: the match box's commenters row (TripGolf MatchCommentsRow), fixed 44pt tall.
  whosIn: { height: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 4 },
  faces: { flexDirection: "row", alignItems: "center" },
  face: { borderRadius: 15, borderWidth: 2, borderColor: "rgba(0,0,0,0.35)" },
  faceOverlap: { marginLeft: -10 },
  more: { width: 30, height: 30, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(20,4,6,0.85)", paddingHorizontal: 3 },
  moreText: { fontFamily: fonts.bold, fontSize: 10, color: colors.white },
  count: { flex: 1, fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 0.8, color: colors.white },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  spacer: { flex: 1, minHeight: 8 },
  cards: { gap: 8 },
  card: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  input: { minHeight: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine, fontFamily: fonts.regular, fontSize: 17, color: colors.cream },
  problem: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: "#ffb4a8" },
  bottom: { paddingHorizontal: gutter, paddingBottom: 6 },
  start: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  startText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
  decline: { minHeight: 40, alignItems: "center", justifyContent: "center", marginTop: 4 },
  declineText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted },
  pressed: { opacity: 0.85 },
  sheetTitle: { paddingHorizontal: gutter, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sheetSub: { paddingHorizontal: gutter, marginTop: 2, fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  sheetList: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 96, gap: 8 },
  person: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, backgroundColor: "rgba(201,168,110,0.14)" },
  tagText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.goldBright },
});
