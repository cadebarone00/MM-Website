import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { Text } from "~/components/Text.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { golfBoxDateLabel, type GolfBox, type GolfBoxSection } from "@/lib/platform/golfBox";
import { countdownParts } from "@/lib/platform/momNotifications";
import { matchBoxSummary } from "@/lib/platform/matchBoxView";
import { matchDraftCountdown } from "@/lib/platform/matchDraftStatus";
import { teeTimeLabel } from "@/lib/platform/golfTab";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { localStamp } from "~/lib/useDraftClock.ts";
import { colors as defaultColors, maroonMastersColors, fonts, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { MATCH_GLASS_CORNER, MatchCardHalf } from "./TripGolf.tsx";
import type { TeamPaint } from "./teamPaint.ts";

/**
 * Trip Home → the golf box at the top (project_specs.md "Trip Home — the golf box at the top", owner 2026-12-16): the Golf
 * tab match box's glass look. ROUND n + the course on the left, TEE TIME + the countdown under it on the right, then one
 * section per competition I'm in (a match with each side's players stacked; "Round n/N of … Comp"), then Start Round.
 * Never "·" between pieces (owner rule).
 */
export function TripGolfBox({ box, paint, startRound, startReady, onStartRound, scoringRound, onOpenScoring, onOpenMatch, now, suspended = null, gear = null }: {
  /** The organizer's own row (owner 2026-12-31), under Start Round: Turn On / End for each round today and the small
   *  settings wheel (LiveRoundSettings). Start Round keeps its own full row: that one is for playing. */ gear?: ReactNode;
  box: GolfBox; paint?: [TeamPaint, TeamPaint];
  /** Play suspended (Round Moments Step 5a): "Rain delay" etc.; shown in the note line under the button. */ suspended?: string | null;
  /** A simulator's clock ("YYYY-MM-DDTHH:mm"): the countdown uses it instead of the phone's. */ now?: string;
  startRound: number | null; startReady: boolean; onStartRound?: () => void;
  scoringRound: number | null; onOpenScoring?: () => void;
  onOpenMatch: (round: number, matchIndex: number) => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const match = box.sections.find((s) => s.kind === "match");
  // Like the match box: the leading team's corner glows in its color (none before it starts or when level).
  const leader = match?.kind === "match" ? match.view.leader : null;
  const glow = paint && leader ? { color: paint[leader === "left" ? 0 : 1].glow, corner: leader } : null;
  // Fits what it shows (owner 2026-12-21: no empty space; it was one fixed size by what's played, from 2026-12-16).
  const tee = box.teeTime ? teeTimeLabel(box.teeTime) : "TBD";
  const countdown = box.phase === "before" && box.teeTime && box.date ? <Countdown target={`${box.date}T${box.teeTime}:00`} now={now} /> : null;
  if (box.state === "none") return (
    <LiftedBox glass corner={MATCH_GLASS_CORNER} contentStyle={styles.inside}>
      <Text style={styles.label}>GOLF</Text>
      <Text style={styles.empty}>No rounds scheduled yet</Text>
      <View style={styles.line} />
      <GoldButton label="Start Round" accessibilityLabel="Start Round. No rounds scheduled yet" />
    </LiftedBox>
  );
  return (
    <LiftedBox glass corner={MATCH_GLASS_CORNER} glow={glow} contentStyle={styles.inside}>
      <View style={styles.head}>
        <View style={{ flex: 1, minWidth: 0 }}>
          {/* Owner 2026-12-29: the top is only the course and the time; the round number sits in the comp section below. */}
          {/* No comp that round = no section below, so the round number stays up here. */}
          <Text style={styles.label}>{box.sections.length ? (box.state === "next" ? "NEXT UP" : "TODAY") : box.state === "next" ? `NEXT UP  ROUND ${box.round}` : `ROUND ${box.round}`}</Text>
          {/* Owner 2026-12-29: every word shows in this box; nothing is cut off with "...", long text wraps. */}
          <Text style={styles.course}>{courseDisplayName(box.course)}</Text>
        </View>
        {/* The tee time is always up here (owner 2026-12-29; it sat inside the match from 2026-12-20). */}
        {/* No tee time yet on a round still days out: its date instead of "TBD" (owner 2026-12-24). */}
        {(!box.teeTime && box.state === "next" && box.date ? <View style={styles.teeSide}>
          <Text style={styles.label}>DATE</Text>
          <Text style={styles.tee}>{golfBoxDateLabel(box.date)}</Text>
        </View> : <View style={styles.teeSide}>
          <Text style={styles.label}>{box.teeIsFirst ? "FIRST TEE TIME" : "TEE TIME"}</Text>
          <Text style={styles.tee}>{tee}</Text>
          {countdown}
        </View>)}
      </View>
      {/* COMPETITION, left, under the course (owner 2026-12-30): it parts the course info from the comp info. */}
      {box.sections.length > 0 && <><View style={styles.line} /><Text style={styles.label} accessibilityRole="header">COMPETITION</Text></>}
      {/* One section per comp, team above individual. */}
      {box.sections.map((section, i) => <View key={i}>
        <View style={i === 0 ? styles.underTitle : styles.line} />
        <Section section={section} onOpenMatch={box.round ? (index) => onOpenMatch(box.round!, index) : undefined} />
      </View>)}
      {<StartRow gear={gear} box={box} startRound={startRound} startReady={startReady} onStartRound={onStartRound} scoringRound={scoringRound} onOpenScoring={onOpenScoring} suspended={suspended} />}
    </LiftedBox>
  );
}

/** Time to the tee: "2d 4h" a day or more out, else "2:14:33"; "Teeing off" once it's time. Ticks every second. */
function Countdown({ target, now: fixed }: { target: string; now?: string }) {
  const styles = useTripColors() === defaultColors ? defaultStyles : modStyles;
  const [ticking, setNow] = useState(() => localStamp());
  useEffect(() => { if (fixed) return; const timer = setInterval(() => setNow(localStamp()), 1000); return () => clearInterval(timer); }, [fixed]);
  const parts = countdownParts(target, fixed ? `${fixed}:00` : ticking);
  const text = !parts ? "Teeing off" : parts.days ? `${parts.days}d ${parts.hours}h` : `${parts.hours}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
  return <Text style={styles.countdown} accessibilityRole="timer">{text}</Text>;
}
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * One comp's section (owner 2026-12-30): TEAM or INDIVIDUAL top left, "ROUND n/N" in the middle, the format top right,
 * then what's in it: "Matches not selected yet" or my match for the team comp; nothing more for the individual.
 */
function Section({ section, onOpenMatch }: { section: GolfBoxSection; onOpenMatch?: (matchIndex: number) => void }) {
  const styles = useTripColors() === defaultColors ? defaultStyles : modStyles;
  const format = section.kind === "team" ? section.title : section.format;
  // Equal sides keep the round dead centre whatever the format's length; a long format wraps, never "...".
  const head = <View style={styles.sectionHead}>
    <Text style={[styles.label, { flex: 1 }]}>{section.kind === "indi" ? "INDIVIDUAL" : "TEAM"}</Text>
    <Text style={styles.label}>{section.round.toUpperCase()}</Text>
    <Text style={[styles.label, { flex: 1, textAlign: "right" }]}>{format.toUpperCase()}</Text>
  </View>;
  // A picked match = the Golf tab match box (owner 2026-12-16): MATCH n, THRU n while playing, F when done, the match
  // score on the leading side. Before the first score the middle is empty (the tee time is at the top of the box).
  if (section.kind === "match") {
    const { view } = section;
    const scored = view.status.kind === "final" || (view.status.kind === "thru" && view.status.holes > 0);
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`Open match ${section.number}. ${matchBoxSummary(view, section.number)}`}
        onPress={() => onOpenMatch?.(section.matchIndex)} disabled={!onOpenMatch} style={({ pressed }) => [styles.section, pressed && { opacity: 0.75 }]}>
        {head}
        <Text style={[styles.label, { alignSelf: "center" }]}>MATCH {section.number}</Text>
        <View style={styles.matchRow}>
          <MatchCardHalf side={view.left} align="left" leading={view.leader === "left"} wrap size={BOX_TEXT} />
          <View style={styles.middle}>
            {!scored ? null
              : view.status.kind === "final" ? <Text style={styles.middleMain}>F</Text>
              : <><Text style={styles.middleSub}>THRU</Text><Text style={styles.middleMain}>{view.status.kind === "thru" ? view.status.holes : ""}</Text></>}
          </View>
          <MatchCardHalf side={view.right} align="right" leading={view.leader === "right"} wrap size={BOX_TEXT} />
        </View>
      </Pressable>
    );
  }
  if (section.kind === "awaiting") return (
    <View style={styles.section}>
      {head}
      <View style={{ alignItems: "center" }}>
        <Text style={styles.text}>Matches not selected yet</Text>
        {section.target !== null && <DraftCountdown target={section.target} />}
      </View>
    </View>
  );
  // A team format without matches (Counting Scores): my team in the middle.
  if (section.kind === "team") return <View style={styles.section}>{head}{!!section.team && <Text style={[styles.text, { textAlign: "center" }]}>{section.team}</Text>}</View>;
  // The individual: just the head row.
  return head;
}

/** Time to Match Selection ("1d 2h 3m 4s"), ticking every second. */
function DraftCountdown({ target }: { target: number }) {
  const styles = useTripColors() === defaultColors ? defaultStyles : modStyles;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return <Text style={styles.countdown} accessibilityRole="timer">{matchDraftCountdown(target, now)}</Text>;
}

/**
 * The golf box's bottom button (owner 2026-12-16: "gold but give it some depth"): our gold with light across the top,
 * shade at the bottom, a thin bright top edge and a soft shadow under it; pressing pushes it down a little. Off = the
 * same gold, faded (waiting for the organizer).
 */
export function GoldButton({ label, onPress, accessibilityLabel, icon, busy = false }: { label: string; onPress?: () => void; accessibilityLabel?: string;
  /** Draws this symbol in place of the words (the organizer's small settings button; `label` is then what it's called). */ icon?: SFSymbol; /** A spinner in place of the symbol / words; can't be pressed. */ busy?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const off = !onPress || busy;
  const face = (pressed: boolean) => <View style={[styles.buttonFace, off && styles.buttonOff]}>
    <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0.42)", "rgba(255,255,255,0.08)", "rgba(0,0,0,0)", "rgba(0,0,0,0.22)"]} locations={[0, 0.45, 0.55, 1]} style={StyleSheet.absoluteFill} />
    <View pointerEvents="none" style={styles.buttonEdge} />
    {busy ? <ActivityIndicator color={colors.page} /> : icon ? <SymbolView name={icon} size={20} tintColor={colors.page} /> : <Text style={[styles.buttonText, pressed && { opacity: 0.9 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>}
  </View>;
  if (off && !busy) return <View accessibilityRole="button" accessibilityState={{ disabled: true }} accessibilityLabel={accessibilityLabel ?? label} style={[styles.button, styles.buttonShadowOff]}>{face(false)}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ busy }} disabled={busy} onPress={onPress}
    style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>{({ pressed }) => face(pressed)}</Pressable>;
}

function StartRow({ box, startRound, startReady, onStartRound, scoringRound, onOpenScoring, suspended, gear }: { gear?: ReactNode; box: GolfBox; startRound: number | null; startReady: boolean; onStartRound?: () => void; scoringRound: number | null; onOpenScoring?: () => void; suspended: string | null }) {
  const styles = useTripColors() === defaultColors ? defaultStyles : modStyles;
  // A button, and a note line under it only when there is something to say (owner 2026-12-31: no empty room under the
  // button; it used to keep that line's space even when empty so the box never changed height).
  // Play suspended (Step 5a) takes the note line on round day, in gold.
  // The organizer's row sits under it (owner 2026-12-31): running the rounds is kept apart from playing one.
  const row = (button: ReactNode, note = "") => <><View style={styles.line} />{button}{gear ? <View style={styles.organizerRow}>{gear}</View> : null}
    {suspended && box.state === "today" ? <Text style={[styles.waiting, styles.suspended]} accessibilityLiveRegion="polite">{`Play suspended: ${suspended}`}</Text>
      : box.note ? <Text style={[styles.waiting, styles.suspended]} accessibilityLiveRegion="polite">{box.note}</Text>
      : note ? <Text style={styles.waiting}>{note}</Text> : null}</>;
  if (box.state === "today" && onOpenScoring && scoringRound === box.round) return row(<GoldButton label="Open Scorecard" onPress={onOpenScoring} />);
  if (box.state === "today" && startReady && onStartRound && startRound === box.round) return row(<GoldButton label="Start Round" accessibilityLabel={`Start round ${box.round}`} onPress={onStartRound} />);
  // Two rounds in one day (owner 2026-12-24): my finished round is still showing, and the next one is ready to start.
  if (box.state === "today" && box.phase === "final" && startReady && onStartRound && startRound !== null && startRound !== box.round) return row(<GoldButton label={`Start Round ${startRound}`} onPress={onStartRound} />);
  if (box.state === "next") return row(<GoldButton label="Start Round" accessibilityLabel="Start Round. Opens on round day" />); // no "Opens on round day" words under it (owner 2026-12-30)
  if (box.phase === "final") return row(<GoldButton label="Round Complete" />);
  if (box.phase === "live") return row(<GoldButton label="Round in Progress" />);
  return row(<GoldButton label="Start Round" accessibilityLabel="Start Round. Waiting for the organizer to start" />, "Waiting for the organizer to start");
}

/** The golf box has two text sizes (owner 2026-12-31): its small gold labels (NEXT UP, FIRST TEE TIME, TEAM, THRU…) and
 *  one size for everything else, so the box reads as one piece but stays easy to read. */
const BOX_LABEL = 11;
const BOX_TEXT = 15;

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  inside: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  // The box's fixed sizes (owner 2026-12-16): no comp < one comp < team + individual.
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  // Spectral, our font (owner 2026-12-16), like the Golf tab's "MATCH n".
  label: { fontFamily: fonts.bold, fontSize: BOX_LABEL, letterSpacing: 0.6, color: colors.tripGold },
  course: { marginTop: 4, fontFamily: fonts.bold, fontSize: BOX_TEXT, lineHeight: 20, color: colors.cream },
  teeSide: { alignItems: "flex-end" },
  tee: { marginTop: 4, fontFamily: fonts.bold, fontSize: BOX_TEXT, lineHeight: 20, color: colors.cream },
  countdown: { marginTop: 2, fontFamily: fonts.semibold, fontSize: BOX_TEXT, color: colors.tripLabel, fontVariant: ["tabular-nums"] },
  // No line drawn between the sections (owner 2026-12-30): only the same space it took, so the box keeps its size.
  line: { height: StyleSheet.hairlineWidth, marginVertical: 12 },
  // The room between COMPETITION and the first comp under it.
  underTitle: { height: 8 },
  section: { gap: 8 },
  matchRow: { flexDirection: "row", alignItems: "center", minHeight: 41 },
  middle: { width: 72, alignItems: "center" },
  middleMain: { fontFamily: fonts.bold, fontSize: BOX_TEXT, color: colors.white },
  middleSub: { fontFamily: fonts.bold, fontSize: BOX_LABEL, letterSpacing: 1, color: colors.white },
  sectionHead: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  text: { fontFamily: fonts.semibold, fontSize: BOX_TEXT, color: colors.cream },
  empty: { marginTop: 6, fontFamily: fonts.semibold, fontSize: BOX_TEXT, color: colors.tripLabel },
  // Gold with depth (owner 2026-12-16): see GoldButton.
  // Outside = the shadow (iOS drops shadows on clipped views); inside (buttonFace) = the gold, clipped to the pill.
  button: { borderRadius: radius.pill, backgroundColor: colors.tripGold, shadowColor: colors.black, shadowOpacity: 0.45, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  buttonFace: { minHeight: minTap, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, overflow: "hidden", backgroundColor: colors.tripGold,
    borderWidth: StyleSheet.hairlineWidth * 2, borderColor: withAlpha(colors.black, 0.28) },
  buttonPressed: { transform: [{ translateY: 2 }], shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
  buttonEdge: { position: "absolute", top: 1, left: 14, right: 14, height: StyleSheet.hairlineWidth * 2, borderRadius: 1, backgroundColor: withAlpha(colors.white, 0.65) },
  buttonText: { fontFamily: fonts.bold, fontSize: BOX_TEXT, color: colors.page, textShadowColor: withAlpha(colors.white, 0.35), textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 },
  buttonOff: { opacity: 0.45 },
  organizerRow: { marginTop: 10 },
  buttonShadowOff: { backgroundColor: "transparent", shadowOpacity: 0.15, elevation: 0 },
  waiting: { marginTop: 8, textAlign: "center", fontFamily: fonts.regular, fontSize: BOX_TEXT, color: colors.tripLabel },
  suspended: { fontFamily: fonts.bold, color: colors.tripGold },
});
const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
