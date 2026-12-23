import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useState } from "react";
import { Pressable, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { leaderboard, PAIR_FORMATS, skins, toParLabel, type League } from "@/lib/platform/leagues";
import { tapInPath } from "@/lib/platform/tapIn";
import { Avatar } from "~/components/Avatar.tsx";
import { CodeCard } from "~/components/CodeCard.tsx";
import { InviteFriends } from "~/components/InviteFriendsSheet.tsx";
import { FadeLine, GoldBox } from "~/components/trips/GoldBox.tsx";
import { LiveCard } from "~/components/trips/TripHome.tsx";
import { dayLabel, firstName, placeLabel } from "~/lib/leaguesUi.ts";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

export type LeagueSection = "Leaderboard" | "Skins" | "Pairs" | "Group" | "Tee Times";
type Slide = { key: string; kind: string; status?: string; when: string; detail: string; opens: LeagueSection };

/** "13:05" → "1:05 PM". */
export function clock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "Starts in 2h 15m" for a tee time later today, else null. */
function startsIn(date: string, time: string, now: Date): string | null {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m) || date !== now.toLocaleDateString("en-CA")) return null;
  const minutes = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
  if (minutes <= 0) return null;
  return `Starts in ${minutes >= 60 ? `${Math.floor(minutes / 60)}h ` : ""}${minutes % 60}m`;
}

/**
 * League Home (owner 2026-12-12: leagues look exactly like trips): the trip Home's head (Your league at … + the date),
 * the Big Board (leader + where I stand on top; my tee time, skins, my pair as slides underneath), Balata Live, Players
 * with Invite + the code, then the league's details in the trip Competition card look. Today's league data only.
 */
export function LeagueHome({ league, meId, onOpen, onOpenLive }: { league: League; meId: string; onOpen: (section: LeagueSection) => void; onOpenLive: () => void }) {
  const live = league.status === "live";
  const livePath = tapInPath(league.watchCode);
  const pairs = league.pairs.on ? PAIR_FORMATS.find((f) => f.id === league.pairs.format)?.name ?? "On" : "Off";
  const facts: [string, string][] = [
    ["Course", courseDisplayName(league.course.name)],
    ...(league.course.tee ? [["Tees", league.course.tee.name] as [string, string]] : []),
    ["Date", dayLabel(league.date)],
    ["Leaderboard", league.scoring],
    ["Skins", league.skins.on ? `${league.skins.net ? "Net" : "Gross"} · ${league.skins.carryover ? "Carry over" : "No carry"}` : "Off"],
    ["Pairs", pairs],
    ["Holes", String(league.course.par.length || 18)],
  ];
  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.label} accessibilityRole="header">Your league at</Text>
        <Text style={styles.label} numberOfLines={1}>{courseDisplayName(league.course.name)}</Text>
        <Text style={styles.dates}>{`${dayLabel(league.date)}${live ? "" : " · Ended"}`}</Text>
      </View>
      <LeagueBoard league={league} meId={meId} onOpen={onOpen} />
      {livePath && <LiveCard path={livePath} tripName={league.name} onView={onOpenLive} />}
      <Section title="Players" right={<Text style={styles.count}>{league.players.length}</Text>}>
        {live && <View style={styles.invite}><InviteFriends kind="league" id={league.id} /></View>}
        {live && <View style={styles.invite}><CodeCard kind="league" code={league.code} name={league.name} /></View>}
        {league.players.length ? <View style={{ marginTop: 10 }}>
          {league.players.map((p, n) => <View key={p.profileId} style={styles.player}>
            <Text style={styles.playerNumber}>{n + 1}</Text>
            <Avatar name={p.name} size={26} />
            <View style={{ flex: 1 }}><Text style={styles.playerName} numberOfLines={1}>{p.name}{p.profileId === meId ? " (you)" : ""}</Text></View>
            <Text style={styles.handicap}>{p.handicap == null ? "–" : `HCP ${p.handicap}`}</Text>
          </View>)}
        </View> : <Text style={styles.muted}>Players show up here as they join the league.</Text>}
      </Section>
      <Section title="League">
        <View style={styles.compCard} accessibilityLabel="League details">
          {facts.map(([label, value]) => <View key={label} style={styles.fact}><Text style={styles.factLabel}>{label}</Text><Text style={styles.factValue} numberOfLines={1}>{value}</Text></View>)}
        </View>
      </Section>
    </View>
  );
}

/** The trip's Big Board, for a league: the leader on top, then swipeable slides (my tee time, skins, my pair). */
function LeagueBoard({ league, meId, onOpen }: { league: League; meId: string; onOpen: (section: LeagueSection) => void }) {
  const [now] = useState(() => new Date());
  const rows = leaderboard(league, league.scoring);
  const all = rows.map((r) => r.position);
  const leader = rows[0]?.toPar != null ? rows[0] : null;
  const me = rows.find((r) => r.profileId === meId);
  const myGroup = league.groups.find((g) => g.players.includes(meId)) ?? null;
  const nameOf = (id: string) => league.players.find((p) => p.profileId === id)?.name ?? "Player";
  const slides: Slide[] = [];
  if (myGroup) slides.push({ key: "tee", kind: "Your tee time", status: myGroup.submitted ? "Card in" : undefined, when: `${clock(myGroup.time)} · Hole ${myGroup.hole}`,
    detail: `${myGroup.players.map((id) => firstName(nameOf(id))).join(", ")} · ${myGroup.scorer === meId ? "You keep" : `${firstName(nameOf(myGroup.scorer))} keeps`} the card`, opens: "Group" });
  else slides.push({ key: "tee", kind: "Tee times", when: league.groups.length ? "You're not in a group yet" : "Not set yet", detail: "The organizer makes the tee times.", opens: "Tee Times" });
  if (league.skins.on) {
    const result = skins(league);
    const won = result.holes.filter((h) => h.status === "won").length;
    const mine = result.totals.find((t) => t.profileId === meId)?.skins ?? 0;
    slides.push({ key: "skins", kind: "Skins", status: league.skins.net ? "Net" : "Gross", when: won ? `${won} won so far` : "None won yet", detail: `You have ${mine}${result.carried ? ` · ${result.carried} carrying` : ""}`, opens: "Skins" });
  }
  if (league.pairs.on) {
    const team = league.pairs.teams.find((t) => t.includes(meId));
    const partner = team?.find((id) => id !== meId);
    slides.push({ key: "pairs", kind: "Pairs", status: PAIR_FORMATS.find((f) => f.id === league.pairs.format)?.name, when: partner ? `With ${nameOf(partner)}` : league.pairs.teams.length ? "You're not in a pair" : "Pairs not drawn yet", detail: league.pairs.locked ? "Locked" : "Can still change", opens: "Pairs" });
  }
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => width && setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  const until = myGroup ? startsIn(league.date, myGroup.time, now) : null;

  return (
    <View style={styles.boardWrap}>
      <GoldBox accessibilityLabel="Big Board">
        <Pressable accessibilityRole="button" onPress={() => onOpen("Leaderboard")} style={[styles.boardTop, styles.center]}>
          {leader ? <>
            <Text style={styles.leaderName} numberOfLines={1}>{leader.name} {toParLabel(leader.toPar)}</Text>
            <Text style={styles.thru}>{leader.thru === 18 ? "Final" : `Thru ${leader.thru}`}</Text>
            {me && me.toPar != null && me.profileId !== leader.profileId && <Text style={styles.scoreLine}>{`You: ${placeLabel(me.position, all)} · ${toParLabel(me.toPar)}`}</Text>}
          </> : <>
            <Text style={styles.momLine}>{until ?? (league.status === "live" ? "No scores yet" : "No scores were posted")}</Text>
            <Text style={styles.momSub}>{myGroup ? `Tee time ${clock(myGroup.time)}` : `${league.players.length} ${league.players.length === 1 ? "player" : "players"} in`}</Text>
          </>}
        </Pressable>
        <FadeLine style={styles.divider} />
        <View style={styles.boardBottom} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} accessibilityLabel="League slides">
            {slides.map((slide) => (
              <Pressable key={slide.key} accessibilityRole="button" onPress={() => onOpen(slide.opens)} style={[styles.slide, { width: width || 1 }]}>
                <View style={styles.slideHead}>
                  <Text style={styles.slideKind} numberOfLines={1}>{slide.kind}</Text>
                  {slide.status ? <Text style={styles.slideStatus}>{slide.status}</Text> : null}
                </View>
                <Text style={styles.slideWhen} numberOfLines={1}>{slide.when}</Text>
                <Text style={styles.slideDetail} numberOfLines={1}>{slide.detail}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.dots}>{slides.length > 1 && slides.map((s, i) => <View key={s.key} style={[styles.dot, i === index && styles.dotOn]} />)}</View>
        </View>
      </GoldBox>
    </View>
  );
}

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTop}><Text style={styles.heading} accessibilityRole="header">{title}</Text>{right}</View>
      {children}
    </View>
  );
}

// The trip Home's sizes and colors (components/trips/TripHome.tsx), so the two pages match.
const styles = StyleSheet.create({
  head: { paddingHorizontal: gutter, paddingTop: 23 },
  label: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 31, color: colors.cream },
  dates: { marginTop: 4, fontFamily: fonts.semibold, fontSize: 15, color: colors.avatarGold },
  boardWrap: { paddingHorizontal: gutter, marginTop: 23 },
  boardTop: { height: 92, overflow: "hidden", paddingHorizontal: 14 },
  center: { alignItems: "center", justifyContent: "center" },
  divider: { marginHorizontal: 14 },
  boardBottom: { height: 110 },
  slide: { height: 74, paddingHorizontal: 14, justifyContent: "center", gap: 4 },
  slideHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  slideKind: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", color: colors.tripLabel },
  slideStatus: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", color: colors.tripGold },
  slideWhen: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 19, color: colors.cream },
  slideDetail: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.cream, 0.7) },
  dots: { height: 16, marginTop: 8, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.tripDotOff },
  dotOn: { width: 18, backgroundColor: colors.tripGold },
  leaderName: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  thru: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  scoreLine: { marginTop: 6, fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, textAlign: "center" },
  momLine: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, color: colors.cream, textAlign: "center" },
  momSub: { marginTop: 4, fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, textAlign: "center" },
  section: { paddingHorizontal: gutter, marginTop: 28 },
  sectionTop: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  heading: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  count: { fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  invite: { marginTop: 10 },
  muted: { marginTop: 8, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  player: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  playerNumber: { width: 18, fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  playerName: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  handicap: { fontFamily: fonts.semibold, fontSize: 12, color: withAlpha(colors.white, 0.7) },
  compCard: { marginTop: 12, gap: 8 },
  fact: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
  factLabel: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 1.4, textTransform: "uppercase", color: colors.tripLabel },
  factValue: { flexShrink: 1, textAlign: "right", fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: colors.tripInk },
});
