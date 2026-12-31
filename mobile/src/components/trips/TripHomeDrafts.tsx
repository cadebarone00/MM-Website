import { useEffect, useRef, useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "~/components/Text.tsx";
import { countdownParts } from "@/lib/platform/momNotifications";
import type { DraftCountdown, HomeDrafts } from "@/lib/platform/tripHomeDrafts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";
import { MatchSelectionBoard } from "./MatchSelectionBoard.tsx";

const pad = (n: number) => String(n).padStart(2, "0");
const localStamp = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const zoneName = () => { try { return new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? ""; } catch { return ""; } };

/**
 * Trip Home → Drafts (project_specs.md Golf Trips part 2c): the Team Draft and Match Selection cards from the shared
 * lib/platform/tripHomeDrafts.ts. The Draft / Selection rooms open Golf Trips part 2e; organizer links open Settings (2g).
 */
export function TripHomeDrafts({ drafts, hasTeams, isOrganizer, onSettings, onMatchSettings, onRoom, onGroup }: {
  /** Gear next to Match Selection (owner 2026-12-16, organizer only): group rounds into selections. */ onGroup?: () => void;
  drafts: HomeDrafts; hasTeams: boolean; isOrganizer: boolean; onSettings: () => void; /** Straight to Settings → Match Selection (owner 2026-12-15). */ onMatchSettings?: () => void; onRoom: (which: "draft" | "selection" | "mock", roundKey?: string) => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { team, match } = drafts;
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const cardWidth = width - gutter * 2;
  // Owner 2026-12-16: the cards in round order; the slider opens on the round coming up.
  const ordered = match?.next ? [...match.rounds].sort((a, b) => a.number - b.number) : [];
  // Boxes (2026-12-05 spec): one card per Match Selection box, titled with all of its rounds.
  const seen = new Set<string>();
  const rounds = ordered.filter((r) => !r.box || (!seen.has(r.box) && !!seen.add(r.box)));
  const inBox = (r: (typeof ordered)[number]) => r.box ? (match?.rounds ?? []).filter((x) => x.box === r.box) : [r];
  // Played (owner 2026-12-16: picked or not): greyed out, nothing to open, so what's ahead stands out. Done = picked or played.
  const played = (r: (typeof ordered)[number]) => inBox(r).every((x) => x.played);
  const done = (r: (typeof ordered)[number]) => inBox(r).every((x) => x.locked);
  const upcoming = Math.max(0, rounds.findIndex((r) => !done(r)));
  // Owner 2026-12-16: Match Selection stays on Home until every round's matches are picked (or it's been played).
  const allDone = rounds.length > 0 && rounds.every(done);
  const slider = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { slider.current?.scrollTo({ x: upcoming * cardWidth, animated: false }); setPage(upcoming); }, [upcoming, cardWidth]);
  const boxTitle = (r: (typeof ordered)[number]) => { const all = inBox(r).map((x) => x.number).sort((a, b) => a - b); return all.length > 1 ? `Rounds ${all.slice(0, -1).join(", ")} & ${all[all.length - 1]}` : undefined; };
  return (
    <View accessibilityLabel="Drafts">
      {team && <Block title="Team Draft">
        {team.kind === "board"
          ? <DraftStrip countdown={team.countdown} canSchedule={isOrganizer} onSettings={onSettings} room="Draft Room" onRoom={() => onRoom("draft")} />
          : <Status text={team.text} action={isOrganizer ? team.action : undefined} onPress={onSettings} />}
      </Block>}
      {match && !allDone && <Block title="Match Selection" onPress={isOrganizer ? onMatchSettings ?? onSettings : undefined} onGear={isOrganizer && match.next ? onGroup : undefined}>
        {match.noRounds && <Status text="Add match-play rounds to set up match selection." action={isOrganizer ? "Set up rounds" : undefined} onPress={onMatchSettings ?? onSettings} />}
        {match.next && <View>
          <ScrollView ref={slider} contentOffset={{ x: upcoming * cardWidth, y: 0 }} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / cardWidth))} accessibilityLabel="Match selection rounds">
            {rounds.map((round) => {
              const canOpen = !played(round) && (round.key !== match.next?.key || match.next.canOpen);
              const all = inBox(round);
              if (played(round)) return <View key={round.key} style={{ width: cardWidth, gap: 8, opacity: 0.4 }} accessibilityLabel={`Round ${round.number}, played`}>
                <View style={styles.boardInset}><MatchSelectionBoard outlined title={boxTitle(round)} number={round.number} course={round.course} format={round.format} when={null} target={null} /></View>
              </View>;
              return <View key={round.key} style={{ width: cardWidth, gap: 8 }}>
                <View style={styles.boardInset}><MatchSelectionBoard outlined title={boxTitle(round)} number={round.number} course={round.course} format={round.format} when={null} target={null} onOpen={canOpen ? () => onRoom("selection", round.key) : undefined} /></View>
                {round.key === match.next?.key && !!match.next.blocked && <Text style={styles.muted}>{match.next.blocked}</Text>}
                {/* Owner 2026-12-16: picked → a plain "Matches Selected" note; the organizer started it → one gold "Match Selection Starting" button for everyone. */}
                {all.every((r) => r.selected) ? <Text style={styles.selectedNote}>Matches Selected</Text>
                  : all.some((r) => r.live) ? <Pressable accessibilityRole="button" onPress={() => onRoom("selection", round.key)} style={({ pressed }) => [styles.room, styles.liveRoom, pressed && { opacity: 0.8 }]}><Text style={[styles.roomText, { color: colors.page }]}>Match Selection Starting</Text></Pressable>
                  : !all.every((r) => r.locked) && <View style={styles.rooms}><Room label="Mock Selection" onPress={() => onRoom("mock", round.key)} /><Room label="Selection Room" onPress={() => onRoom("selection", round.key)} disabled={!canOpen} /></View>}
              </View>;
            })}
          </ScrollView>
          {rounds.length > 1 && <View style={styles.dots}>{rounds.map((round, index) => <View key={round.key} accessibilityLabel={`Round ${round.number}${index === page ? ", selected" : ""}`} style={[styles.dot, index === page && styles.dotOn]} />)}</View>}
        </View>}
        {match.status && <Status text={match.status.text} action={isOrganizer ? "Match settings" : undefined} onPress={onMatchSettings ?? onSettings} />}
      </Block>}
      {drafts.noDrafts && !hasTeams && <Block title="Drafts"><Text style={styles.muted}>No drafts coming up</Text></Block>}
    </View>
  );
}

/**
 * Home's Match Selection look for one round, used by the Golf tab (owner 2026-12-30: "have it match the look of the one
 * on home"): the gold-outlined round box, then the two cream buttons. Same styles as Home's cards. The "Match Selection"
 * title sits centered inside the box here (owner 2026-12-31), and the box sits right under the round's course name and format.
 */
export function MatchSelectionCard({ number, course, onOpen, onMock }: { number: number; course: string; onOpen?: () => void; onMock?: () => void }) {
  const styles = useTripColors() === defaultColors ? defaultStyles : modStyles;
  return <View style={[styles.block, styles.blockGolfTab]}>
    <View style={{ gap: 8 }}>
      <View style={styles.boardInset}><MatchSelectionBoard outlined compact heading="Match Selection" number={number} course={course} when={null} target={null} onOpen={onOpen} /></View>
      <View style={styles.rooms}><Room label="Mock Selection" onPress={() => onMock?.()} disabled={!onMock} /><Room label="Selection Room" onPress={() => onOpen?.()} disabled={!onOpen} /></View>
    </View>
  </View>;
}

function Block({ title, children, onPress, onGear }: { title: string; children: React.ReactNode; onPress?: () => void; onGear?: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  // `onPress` (Match Selection, organizer): tapping the title opens that menu in Settings.
  const heading = onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${title} settings`} onPress={onPress} hitSlop={8}><Text style={styles.blockTitle}>{title}</Text></Pressable>
    : <Text style={styles.blockTitle} accessibilityRole="header">{title}</Text>;
  return <View style={styles.block}>
    {onGear ? <View style={styles.blockHead}>{heading}
      <Pressable accessibilityRole="button" accessibilityLabel="Group rounds" onPress={onGear} hitSlop={10}><SymbolView name="gearshape" size={18} tintColor={colors.goldBright} /></Pressable>
    </View> : heading}
    <View style={{ gap: 10, marginTop: 10 }}>{children}</View></View>;
}

/** TestFlight look: the gold box with the message centered in gold and a gold outlined pill under it. */
function Status({ text, action, onPress }: { text: string; action?: string; onPress: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <GoldBox>
      <View style={styles.status}>
        <Text style={styles.statusText}>{text}</Text>
        {action && <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.statusPill, pressed && { opacity: 0.8 }]}><Text style={styles.statusPillText}>{action}</Text></Pressable>}
      </View>
    </GoldBox>
  );
}

function Room({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.room, disabled && { opacity: 0.45 }]}>
      <Text style={styles.roomText}>{label}</Text>
    </Pressable>
  );
}

/** A draft's date, a Days · Hrs · Mins · Secs countdown (00 once it's time: "Waiting To Start" in the room), and the room buttons. */
function DraftStrip({ heading, format, countdown, selected = false, blocked = null, canOpen, canSchedule, onSettings, room, onRoom }: {
  heading?: string; format?: string; countdown: DraftCountdown; selected?: boolean; blocked?: string | null; canOpen?: boolean;
  canSchedule: boolean; onSettings: () => void; room: "Draft Room" | "Selection Room"; onRoom: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [now, setNow] = useState(() => localStamp(new Date()));
  useEffect(() => { const t = setInterval(() => setNow(localStamp(new Date())), 1000); return () => clearInterval(t); }, []);
  const [zone] = useState(zoneName);
  const reached = !!(countdown.scheduled && countdown.target && now >= countdown.target);
  const parts = reached ? { days: 0, hours: 0, minutes: 0, seconds: 0 } : countdown.scheduled && countdown.target ? countdownParts(countdown.target, now) : null;
  const units = [["Days", parts?.days], ["Hrs", parts?.hours], ["Mins", parts?.minutes], ["Secs", parts?.seconds]] as const;
  return (
    <GoldBox style={styles.card}>
      {heading && <Text style={styles.heading}>{heading}</Text>}
      {heading && !!format && <Text style={styles.muted}>{format}</Text>}
      {!countdown.scheduled && canSchedule
        ? <Pressable accessibilityRole="button" accessibilityLabel={heading ? "Set match selection date and time" : "Set team draft date and time"} onPress={onSettings} style={styles.action}><Text style={styles.actionText}>No Date Set</Text></Pressable>
        : <Text style={styles.when} accessibilityLiveRegion="polite">{countdown.scheduled && countdown.when ? `${countdown.when}${zone ? ` ${zone}` : ""}` : "No Date Set"}</Text>}
      {selected ? <Text style={styles.when}>Matches Selected</Text> : (
        <View style={styles.countdown} accessibilityRole="timer" accessibilityLabel={parts ? `${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes until ${heading ? "match selection" : "the draft"}` : `Countdown to ${heading ? "match selection" : "the draft"}`}>
          {units.map(([label, value], i) => <View key={label} style={styles.unitWrap}>
            {i > 0 && <Text style={styles.colon}>:</Text>}
            <View style={styles.unit}><Text style={styles.digits}>{value === undefined ? "--" : pad(value)}</Text><Text style={styles.unitLabel}>{label}</Text></View>
          </View>)}
        </View>
      )}
      {!!blocked && <Text style={styles.muted} accessibilityLiveRegion="polite">{blocked}</Text>}
      <View style={styles.rooms}>
        <Room label={heading ? "Mock Selection" : "Mock Draft"} onPress={() => {}} disabled />
        <Room label={room} onPress={onRoom} disabled={canOpen === undefined ? !!blocked : !canOpen} />
      </View>
    </GoldBox>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  blockHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  block: { paddingHorizontal: gutter, marginTop: 28 },
  // On the Golf tab the card sits right under the round's course name and format (owner 2026-12-31): the list's own
  // 12pt top gap is the only space above it.
  // 16pt more under it too, so the buttons don't crowd the round's match boxes.
  blockGolfTab: { marginTop: 0, marginBottom: 16 },
  blockTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  card: { padding: 14, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorder, backgroundColor: colors.boardTop, gap: 6 },
  status: { alignItems: "center", gap: 10, paddingTop: 18, paddingBottom: 18, paddingHorizontal: 14 },
  statusText: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: colors.tripGold },
  statusPill: { minHeight: 30, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine, backgroundColor: colors.tripPillFill, justifyContent: "center" },
  statusPillText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.tripGold },
  heading: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  line: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  when: { fontFamily: fonts.semibold, fontSize: 15, color: colors.avatarGold },
  action: { minHeight: minTap, justifyContent: "center", paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorder, alignSelf: "flex-start" },
  actionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardLink },
  countdown: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginVertical: 4 },
  unitWrap: { flexDirection: "row", alignItems: "center" },
  colon: { fontFamily: fonts.bold, fontSize: 22, color: colors.boardGold, marginHorizontal: 4, marginBottom: 14 },
  unit: { alignItems: "center", minWidth: 50 },
  digits: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream, fontVariant: ["tabular-nums"] },
  unitLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.8, color: colors.boardGold, textTransform: "uppercase" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.boardInk },
  dotOn: { width: 16, backgroundColor: colors.avatarGold },
  boardInset: { marginHorizontal: 10 },
  // Inset from the card edges (owner 2026-12-16): side by side cards no longer touch while sliding.
  rooms: { flexDirection: "row", gap: 10, marginTop: 4, marginHorizontal: 18 },
  room: { flex: 1, minHeight: minTap, borderRadius: radius.control, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center" },
  roomText: { fontFamily: fonts.bold, fontSize: 14, color: colors.page },
  selectedNote: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold, textAlign: "center", marginTop: 4 },
  liveRoom: { flex: 0, marginTop: 4, marginHorizontal: 18, backgroundColor: colors.goldBright, borderColor: colors.goldBright },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
