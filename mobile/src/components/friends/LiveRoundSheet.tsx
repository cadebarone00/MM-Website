import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { eventPreview, liveStatsRound, profileCard } from "@/lib/platform/liveRoundProfile";
import { PAIR_FORMATS } from "@/lib/platform/leagues";
import { roundCompParts } from "@/lib/platform/tripTeeSheet";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundKey } from "@/lib/platform/liveRoundEngagement";
import type { LiveRound } from "@/lib/platform/liveRounds";
import type { WatchView } from "@/lib/platform/watchView";
import { SlideUp } from "~/components/SlideUp.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { TripPlayerCardBody, type RoundFormats } from "~/components/trips/TripPlayerCard.tsx";
import { GRABBER_SPACE } from "~/components/SheetGrabber.tsx";
import { useEventView } from "~/lib/useEventView.ts";
import { useEngagement, type EngagementControls } from "~/lib/useEngagement.ts";
import { useEngagementUi } from "~/components/friends/useEngagementUi.tsx";
import { useWatchRound, type WatchState } from "~/lib/useWatchRound.ts";
import { useSavedRound } from "~/lib/useSavedRound.ts";
import { SavedRoundSheet } from "~/components/friends/SavedRoundSheet.tsx";
import { showToast } from "~/components/Toast.tsx";
import { useRoundSettingsSheet } from "~/components/friends/RoundSettings.tsx";
import { compactRoundStatus } from "~/lib/compactRoundStatus.ts";
import { useRoundSettings } from "~/lib/useRoundSettings.ts";
import { useRoundTopBar } from "~/components/friends/RoundTopBar.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Someone's live round as a player profile (owner 2026-12-07, project_specs.md "Live round profile"): the Trip player
 * card in the standard 85% slide-up. A Play round (or an event the viewer can't see) = this one round; a Trip / Tourney /
 * League the viewer may see = that event's player profile, every round. LIVE / FINAL · thru · pace under the name.
 * Opened from the Playing tab, the LIVE photo on a profile, and (after landing on their profile) a notification.
 */
export function LiveRoundSheet({ profileId, onClose, expectedKey }: { profileId: string; onClose: () => void; expectedKey?: string }) {
  const state = useWatchRound(profileId);
  const event = useEventView(state.status === "live" ? state.open : null);
  // Reactions + comments on this round (owner 2026-12-07); the server says whether they're on for me.
  const liveKey = state.status === "live" ? roundKey(state.round) : null;
  const engagement = useEngagement(profileId, liveKey);
  // My own round (owner 2026-12-08): the gear with Private round + Comments & reactions. The server only answers me.
  const settings = useRoundSettingsSheet(useRoundSettings(profileId, liveKey, engagement.refresh));
  const shown: WatchState = expectedKey && state.status === "live" && roundKey(state.round) !== expectedKey ? { status: "not-live", lastKey: expectedKey } : state;
  // Never "not live anymore" (owner 2026-12-08): a round that's over opens as its saved round (rounds library); a Private
  // round, one I'm not allowed to see, or one that was never saved closes the sheet with a "This round is private" toast.
  const overKey = shown.status === "not-live" ? expectedKey ?? shown.lastKey ?? null : null;
  const saved = useSavedRound(profileId, overKey);
  // The top bar (owner 2026-12-23): Like, Follow Round / Followers, Share, then my gear.
  const player = state.status === "live" ? state.round.player : null;
  const bar = useRoundTopBar({ profileId, roundKey: liveKey, username: player?.username ?? null, name: player?.name ?? "", live: true });
  const closeQuietly = shown.status === "not-live" && (saved.status === "private" || !overKey);
  const toasted = useRef(false);
  useEffect(() => {
    if (!closeQuietly || toasted.current) return;
    toasted.current = true; // once, even if the screen redraws while the sheet closes
    showToast("This round is private");
    onClose();
  }, [closeQuietly, onClose]);
  if (saved.status === "saved") return <SavedRoundSheet round={saved.round} owner={saved.owner} onClose={onClose} />;
  return <LiveRoundSheetView state={shown} event={event} engagement={engagement} settingsButton={settings.settingsButton} socialRow={bar.socialRow} innerSheet={settings.innerSheet ?? bar.innerSheet} onClose={onClose} />;
}

/** The sheet for a given round + event view (the live sheet above, and the simulators with made-up ones). */
export function LiveRoundSheetView({ state, event, engagement, ownerControls, settingsButton, socialRow, innerSheet, compactTotal, shotKey, onClose }: { state: WatchState; event: WatchView | null; engagement?: EngagementControls;
  /** Like / Follow / Share (RoundTopBar.tsx): on the Comments row in the scorecard box (owner 2026-12-24). */
  socialRow?: ReactNode;
  /** A saved round's page, my own round: Private round + Comments & reactions (round posts, owner 2026-12-07). */
  ownerControls?: ReactNode; settingsButton?: ReactNode; compactTotal?: number;
  /** The round key its GPS shots are saved under. Missing = the round's own; null = not known (yet). */ shotKey?: string | null;
  /** A sheet opened from this one (e.g. Round settings). It must render inside this sheet: iOS won't show a second pop-up beside one that's open. */
  innerSheet?: ReactNode; onClose: () => void }) {
  // Scrolled down to the slim bar (small photo, name, score): the gear is gone until you're back at the top (owner 2026-12-19).
  const [compact, setCompact] = useState(false);
  return (
    <SlideUp onClose={onClose} flushTop>
      {state.status !== "live" ? (
        <View style={styles.state}>
          {/* "not-live" never shows a message: the round's saved page (or the private toast) takes over. */}
          <StateSlot height={240} tone="dark" state={state.status === "loading" || state.status === "not-live" ? { kind: "loading" }
            : { kind: "error", message: state.message }} />
        </View>
      ) : <LiveRoundProfile round={state.round} problem={state.problem} event={state.open ? event : null} engagement={engagement} ownerControls={ownerControls} socialRow={socialRow} compactTotal={compactTotal} shotKey={shotKey} onCompactChange={setCompact} />}
      {settingsButton && !(compact && state.status === "live") && <View style={styles.settingsButton}>{settingsButton}</View>}
      {innerSheet}
    </SlideUp>
  );
}

export function LiveRoundProfile({ round, problem, event, engagement, ownerControls, socialRow, compactTotal, shotKey, onCompactChange }: { shotKey?: string | null; round: LiveRound; problem: string | null; event: WatchView | null; engagement?: EngagementControls; ownerControls?: ReactNode; socialRow?: ReactNode; compactTotal?: number; onCompactChange?: (compact: boolean) => void }) {
  // On and visible to me: the comments box + every reaction spot; off or not for me: none of them (owner 2026-12-07).
  // The comments box is there from the start (owner 2026-12-13: no popping in): empty while they load.
  // The comments page's round graph (owner 2026-12-20) is drawn from this round's holes.
  const commentsRound = useMemo(() => ({ holes: round.holes, final: round.status === "final", parsKnown: round.parsKnown }), [round.holes, round.status, round.parsKnown]);
  const engagementUi = useEngagementUi(engagement, !!engagement && !engagement.engagement, commentsRound, socialRow);
  const date = new Date().toLocaleDateString("en-CA");
  const card = useMemo(() => profileCard(round, event ? eventPreview(event, date) : null), [round, event, date]);
  const roundFormats = useMemo<RoundFormats | null>(() => {
    if (!event || card.solo) return null;
    if (event.kind === "trip") {
      const values = event.trip.setup.values as Record<string, unknown>;
      const slot = tripSchedule(values, event.trip.setup.basis).slots.find((item) => item.number === card.match.round);
      return slot ? roundCompParts(values, slot.key) : null;
    }
    if (event.kind === "league") return { indi: "Stroke Play", team: event.league.pairs.on ? PAIR_FORMATS.find((format) => format.id === event.league.pairs.format)?.name ?? null : null, out: false };
    return { indi: "Stroke Play", team: null, out: false };
  }, [event, card.solo, card.match.round]);
  // A Play round's "Today" column: this round so far (owner 2026-12-07).
  const today = useMemo(() => liveStatsRound(round), [round]);
  const live = round.status === "live";
  const roundDate = new Date(round.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  return (
    <TripPlayerCardBody match={card.match} name={card.name} avatarUrl={round.player.photoUrl} username={round.player.username} net={card.net} stableford={false}
      holes={card.holes} snapshot={card.snapshot} showStats sample={false} solo={card.solo} liveLine={problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null} today={card.solo ? today : undefined} atmosphericStats
      todayLabel={live ? "Today" : "This round"} footer={ownerControls} course={round.course} teeDetails={{ date: roundDate, tee: round.tee, yards: round.totalYards, rating: round.teeRating, slope: round.teeSlope }} roundFormats={roundFormats} holeStats={round.holes} graphParsKnown={round.parsKnown} statsTracking={round.tracked}
      compactStatus={compactRoundStatus({ teeTime: round.teeTime, status: round.status, thru: round.thru, toPar: round.toPar, total: compactTotal ?? (round.thru ? round.holes.reduce((sum, hole) => sum + (hole.strokes ?? 0), 0) : null), hasPar: round.thru > 0 && round.parsKnown })}
      onCompactChange={onCompactChange} shotsOf={(n) => {
        const own = shotKey === undefined ? roundKey(round) : shotKey;
        const key = own && event?.kind === "trip" && round.kind === "trip" ? `trip:${round.sourceId.split(":")[0]}:${n}` : own;
        return key ? { kind: "player", profileId: round.player.profileId, key } : null;
      }} {...engagementUi} />
  );
}

const styles = StyleSheet.create({
  settingsButton: { position: "absolute", top: 4, right: 12, zIndex: 2 },
  state: { paddingTop: GRABBER_SPACE, paddingHorizontal: gutter },
  problem: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 12, color: colors.goldBright },
});
