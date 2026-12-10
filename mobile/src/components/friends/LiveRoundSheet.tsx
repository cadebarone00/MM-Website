import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { eventPreview, liveStatsRound, profileCard } from "@/lib/platform/liveRoundProfile";
import { roundKey } from "@/lib/platform/liveRoundEngagement";
import type { LiveRound } from "@/lib/platform/liveRounds";
import { dayLine } from "@/lib/platform/liveRoundDay";
import type { WatchView } from "@/lib/platform/watchView";
import { SlideUp } from "~/components/SlideUp.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { TripPlayerCardBody } from "~/components/trips/TripPlayerCard.tsx";
import { GRABBER_SPACE } from "~/components/SheetGrabber.tsx";
import { useEventView } from "~/lib/useEventView.ts";
import { useEngagement, type EngagementControls } from "~/lib/useEngagement.ts";
import { CommentsBox, CommentsSheet, ReactionSpot } from "~/components/friends/LiveEngagement.tsx";
import { useWatchRound, type WatchState } from "~/lib/useWatchRound.ts";
import { useSavedRound } from "~/lib/useSavedRound.ts";
import { SavedRoundSheet } from "~/components/friends/SavedRoundSheet.tsx";
import { showToast } from "~/components/Toast.tsx";
import { useRoundSettingsSheet } from "~/components/friends/RoundSettings.tsx";
import { useRoundSettings } from "~/lib/useRoundSettings.ts";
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
  const closeQuietly = shown.status === "not-live" && (saved.status === "private" || !overKey);
  const toasted = useRef(false);
  useEffect(() => {
    if (!closeQuietly || toasted.current) return;
    toasted.current = true; // once, even if the screen redraws while the sheet closes
    showToast("This round is private");
    onClose();
  }, [closeQuietly, onClose]);
  if (saved.status === "saved") return <SavedRoundSheet round={saved.round} owner={saved.owner} onClose={onClose} />;
  return <LiveRoundSheetView state={shown} event={event} engagement={engagement} settingsButton={settings.settingsButton} innerSheet={settings.innerSheet} onClose={onClose} />;
}

/** The sheet for a given round + event view (the live sheet above, and the simulators with made-up ones). */
export function LiveRoundSheetView({ state, event, engagement, ownerControls, settingsButton, innerSheet, onClose }: { state: WatchState; event: WatchView | null; engagement?: EngagementControls;
  /** A saved round's page, my own round: Private round + Comments & reactions (round posts, owner 2026-12-07). */
  ownerControls?: ReactNode; settingsButton?: ReactNode;
  /** A sheet opened from this one (e.g. Round settings). It must render inside this sheet: iOS won't show a second pop-up beside one that's open. */
  innerSheet?: ReactNode; onClose: () => void }) {
  return (
    <SlideUp onClose={onClose} flushTop>
      {state.status !== "live" ? (
        <View style={styles.state}>
          {/* "not-live" never shows a message: the round's saved page (or the private toast) takes over. */}
          <StateSlot height={240} tone="dark" state={state.status === "loading" || state.status === "not-live" ? { kind: "loading" }
            : { kind: "error", message: state.message }} />
        </View>
      ) : <LiveRoundProfile round={state.round} problem={state.problem} event={state.open ? event : null} engagement={engagement} ownerControls={ownerControls} />}
      {settingsButton && <View style={styles.settingsButton}>{settingsButton}</View>}
      {innerSheet}
    </SlideUp>
  );
}

export function LiveRoundProfile({ round, problem, event, engagement, ownerControls }: { round: LiveRound; problem: string | null; event: WatchView | null; engagement?: EngagementControls; ownerControls?: ReactNode }) {
  const [thread, setThread] = useState(false);
  // On and visible to me: the comments box + every reaction spot; off or not for me: none of them (owner 2026-12-07).
  const on = engagement?.engagement?.on ? engagement : null;
  const date = new Date().toLocaleDateString("en-CA");
  const card = useMemo(() => profileCard(round, event ? eventPreview(event, date) : null), [round, event, date]);
  // A Play round's "Today" column: this round so far (owner 2026-12-07).
  const today = useMemo(() => liveStatsRound(round), [round]);
  const live = round.status === "live";
  const bits = [round.thru === 0 ? "Teeing off" : live ? `Thru ${round.thru}` : null, live && round.pace !== null ? `${round.pace} pace` : null,
    live && round.currentHole && round.thru > 0 ? `Now on ${round.currentHole.hole}` : null,
    // A finished round: its total and the day it was played.
    !live ? `${round.holes.reduce((t, h) => t + (h.strokes ?? 0), 0)} (${round.toPar === 0 ? "E" : round.toPar > 0 ? `+${round.toPar}` : round.toPar})` : null,
    !live && round.finishedAt ? new Date(round.finishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : null].filter(Boolean).join(" · ");
  // Their day (spec 2026-12-07 live final day status): between two rounds it stays red LIVE with "Round 3 Final, Round 4
  // Upcoming"; done for the day = gold FINAL (+ that day's rounds). While a round is being played: the Thru · pace line.
  const red = round.day ? round.day.state !== "final" : live;
  const daySummary = dayLine(round.day);
  const liveLine = (
    <View style={styles.liveLine}>
      <Text style={[styles.status, red ? styles.live : round.day && styles.final]}>{red ? "● LIVE" : "FINAL"}</Text>
      {daySummary ?? bits ? <Text style={styles.bits} numberOfLines={1}>{daySummary ?? bits}</Text> : null}
      {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
    </View>
  );
  return (
    <TripPlayerCardBody match={card.match} name={card.name} avatarUrl={round.player.photoUrl} username={round.player.username} net={card.net} stableford={false}
      holes={card.holes} snapshot={card.snapshot} showStats sample={false} solo={card.solo} liveLine={liveLine} today={card.solo ? today : undefined} atmosphericStats
      todayLabel={live ? "Today" : "This round"} footer={ownerControls}
      aboveScorecard={on ? <>
        <CommentsBox comments={on.engagement!.comments} onOpen={() => setThread(true)} />
        {thread && <CommentsSheet comments={on.engagement!.comments} problem={on.problem} onClose={() => setThread(false)} onSend={on.comment} onDelete={on.remove} onReport={on.report} />}
      </> : undefined}
      cardReaction={on ? <ReactionSpot label="the round" summary={on.engagement!.reactions.card} onPick={(emoji) => on.react("card", emoji)} /> : undefined}
      statReaction={on ? (id, label) => <ReactionSpot label={label} summary={on.engagement!.reactions[`stat:${id}`]} onPick={(emoji) => on.react(`stat:${id}`, emoji)} /> : undefined} />
  );
}

const styles = StyleSheet.create({
  settingsButton: { position: "absolute", top: 4, right: 12, zIndex: 2 },
  state: { paddingTop: GRABBER_SPACE, paddingHorizontal: gutter },
  liveLine: { marginTop: 10, alignItems: "center", gap: 2 },
  status: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.searchMuted },
  live: { color: colors.liveRed },
  final: { color: colors.goldBright },
  bits: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  problem: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 12, color: colors.goldBright },
});
