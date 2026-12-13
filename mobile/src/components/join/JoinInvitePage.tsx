import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/**
 * The page that opens when you tap someone's invite (owner 2026-12-12): looks like the Start Round page — one static
 * screen, the event in a lifted snapshot box at the top, an optional note box, one big gold button at the bottom.
 * Used by the real Trip join page; Play / Tourney / League are in the Join screen simulator (/dev/join).
 */
export type JoinKind = "play" | "trip" | "tourney" | "league";
export type JoinInvite = { title: string; subtitle?: string | null; lines: { icon: SFSymbol; text: string }[]; chips?: string[] };

const ICON: Record<JoinKind, SFSymbol> = { play: "figure.golf", trip: "suitcase.fill", tourney: "trophy.fill", league: "person.3.fill" };
export const JOIN_NOUN: Record<JoinKind, string> = { play: "Round", trip: "Trip", tourney: "Tourney", league: "League" };

export function JoinInvitePage({ kind, invite, loading = false, notice, action, busy = false, problem, onBack }: {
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
}) {
  const noun = JOIN_NOUN[kind];
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <PageHeader title={`Join a ${noun}`} back onBack={onBack} tone="dark" />
      <Text style={styles.heading}>{noun} Invite</Text>
      <View style={styles.body}>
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
            {invite.lines.map((line) => (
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
            <View style={styles.band}><Text style={styles.bandText} numberOfLines={1}>You&apos;re invited</Text></View>
          </LiftedBox>
        ) : null}

        {notice ? (
          <LiftedBox outline="none" contentStyle={styles.box}>
            <Text style={styles.noticeTitle}>{notice.title}</Text>
            {notice.text ? <Text style={styles.muted}>{notice.text}</Text> : null}
          </LiftedBox>
        ) : null}

        <View style={styles.spacer} />
        {problem ? <Text style={styles.problem} accessibilityRole="alert" numberOfLines={2}>{problem}</Text> : null}
      </View>
      <View style={styles.bottom}>
        {action ? (
          <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); action.onPress(); }}
            style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
            {busy ? <ActivityIndicator color={colors.maroon900} /> : <Text style={styles.startText}>{action.label}</Text>}
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

// Same sizes and colors as StartRoundPage.
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  heading: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center", paddingBottom: 4 },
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
  band: { marginTop: 2, marginHorizontal: -12, marginBottom: -12, paddingVertical: 7, alignItems: "center", backgroundColor: "rgba(201,168,110,0.18)", borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  bandText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  spacer: { flex: 1, minHeight: 8 },
  problem: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: "#ffb4a8" },
  bottom: { paddingHorizontal: gutter, paddingBottom: 6 },
  start: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  startText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
  pressed: { opacity: 0.85 },
});
