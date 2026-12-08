import { useCallback, useState, type ReactNode } from "react";
import { router, useFocusEffect } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { roundStats } from "@/lib/profile/roundStats";
import { formatHandicapIndex } from "@/lib/handicap/format";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { readPhoneRound } from "~/lib/roundStore.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { playBoxLines, type PlayBoxRound } from "~/lib/playBoxLook.ts";
import { GrassLeaderboard } from "~/components/play/GrassLeaderboard.tsx";
import { GrassButton } from "~/components/play/GrassButton.tsx";
import type { BoardData, PageId } from "~/lib/boardPages.ts";
import { colors, fonts, lift } from "~/lib/theme.ts";

// Fairway + green photo (owner 2026-12-08: more grass for On the grass). Old tee box photo kept at assets/images/tee-box.jpg.
const PHOTO = require("../../../assets/images/fairway-green.jpg");
// The photo fills the whole box and melts into the box green only in the last few points, so real grass shows under the
// painted Play + Import buttons (owner 2026-12-08).
const FADE = [0, 0.08, 0.3, 0.62, 0.88, 1].map(a => `${lift.shineBottom}${Math.round(a * 255).toString(16).padStart(2, "0")}`) as [string, string, ...string[]];
const FADE_AT = [0.86, 0.9, 0.93, 0.96, 0.985, 1] as [number, number, ...number[]];

type Active = { id: string; name: string; place: string };
type Look = { status: "loading" } | { status: "active"; round: Active } | { status: "none" } | { status: "error" };

/** What the Play box shows: loading / error / no round / a round at some point (playBoxLook.ts). */
export type PlayBox = { status: "loading" } | { status: "error"; onRetry: () => void } | { status: "none" } | { status: "round"; round: PlayBoxRound };
export type PlayStats = { average: number | null; handicap: number | null | undefined; rounds: number | null };

export function ActiveBoard({ header }: { header: ReactNode }) {
  const [look, setLook] = useState<Look>({ status: "loading" });
  const [profile, setProfile] = useState<ProfileModel | null>(null);
  const load = useCallback(async (live: () => boolean) => {
    const [mine, phone] = await Promise.all([apiJson<{ id?: string | null }>("/api/rounds/shared"), readPhoneRound()]);
    if (!live()) return;
    const phoneRound: Look | null = phone ? { status: "active", round: { id: "phone", name: phone.setup.course.name, place: phone.setup.course.place } } : null;
    if (!mine.ok) { setLook(phoneRound ?? { status: "error" }); return; }
    if (!mine.body.id) { setLook(phoneRound ?? { status: "none" }); return; }
    const id = mine.body.id;
    const detail = await apiJson<{ round?: { status: string; setup: { course: { name: string; place?: string } } } }>(`/api/rounds/shared/${encodeURIComponent(id)}`);
    if (!live()) return;
    if (!detail.ok || !detail.body.round) { setLook({ status: "error" }); return; }
    const round = detail.body.round;
    setLook(round.status === "live" ? { status: "active", round: { id, name: round.setup.course.name, place: round.setup.course.place ?? "" } } : { status: "none" });
  }, []);
  useFocusEffect(useCallback(() => {
    let live = true;
    setLook({ status: "loading" });
    void load(() => live);
    void apiGet<MyProfileReply>("/api/app/profile").then(reply => {
      if (live) setProfile(reply.ok && reply.data.page?.status === "ok" ? reply.data.page.profile : null);
    });
    return () => { live = false; };
  }, [load]));

  const rounds = profile?.rounds.status === "ok" ? profile.rounds.value : null;
  let average: number | null = null;
  try { average = rounds ? roundStats(rounds)?.average18 ?? null : null; } catch { average = null; }
  // Phase 1: only Play rounds are known here, with no live score yet (Phase 2 wires the live-round reply).
  const box: PlayBox = look.status === "active"
    ? { status: "round", round: { kind: "play", event: look.round.name, roundLabel: null, point: "playing", toPar: null, thru: null, hole: null, match: null, place: null } }
    : look.status === "error" ? { status: "error", onRetry: () => { setLook({ status: "loading" }); void load(() => true); } } : look;
  const play = () => {
    if (look.status === "active") router.push({ pathname: "/rounds/[id]", params: { id: look.round.id } });
    else if (look.status === "none") router.push({ pathname: "/courses/search", params: { for: "play" } });
  };
  return (
    <PlayBoardView header={header} stats={{ average, handicap: profile?.modernStats?.handicapIndex, rounds: rounds === null ? null : rounds.length }} box={box}
      onPlay={play} onImport={() => router.push("/rounds/import")} />
  );
}

/**
 * The Play tab's top: the stats box and the tee box Play banner. Draws only: the real tab and the Play tab simulator
 * (/dev/play-tab) both use it.
 */
export function PlayBoardView({ header, stats, box, onPlay, onImport, board, pin }: {
  header: ReactNode; stats: PlayStats; box: PlayBox; onPlay: () => void; onImport: () => void;
  /** Everything else on the video board (live now, leaderboard, ticker, idle pages…); simulator only until Phase 2. */
  board?: Omit<BoardData, "round">;
  /** Hold one board page (simulator). */
  pin?: PageId | null;
}) {
  const lines = box.status === "round" ? playBoxLines(box.round) : null;
  // Not in a round, the board's Your stats page shows the same numbers as the stats box (unless told otherwise).
  const idleStats = { avg: stats.average === null ? "N/A" : stats.average.toFixed(1), hcp: stats.handicap == null ? "N/A" : formatHandicapIndex(stats.handicap), rounds: stats.rounds === null ? "N/A" : String(stats.rounds) };
  const data: BoardData = { idle: { lastRound: null, upNext: null, stats: idleStats }, ...board, round: box.status === "round" ? box.round : null };
  const notice = box.status === "loading"
    ? <><ActivityIndicator size="small" color={colors.cream} /><Text style={styles.message}>Looking For Your Round…</Text></>
    : box.status === "error"
      ? <Text style={styles.message} numberOfLines={2}>Couldn&apos;t load your active round.{" "}<Text style={styles.link} accessibilityRole="button" onPress={box.onRetry}>Try again</Text></Text>
      : null;
  const disabled = box.status === "loading" || box.status === "error";
  const label = lines?.button ?? "Play";
  return (
    <View style={styles.board}>
      <GoldBox flushTop topGlow={false} outline="none">{header}<View style={styles.summary}>
        {/* Achievements comes later (owner 2026-11-29); Rounds holds its spot until then. */}
        {/* Handicap moved up here from the Play circle (owner 2026-11-30). */}
        {[["AVG Score", stats.average === null ? "N/A" : stats.average.toFixed(1)], ["Handicap", stats.handicap == null ? "N/A" : formatHandicapIndex(stats.handicap)], ["Rounds", stats.rounds === null ? "N/A" : String(stats.rounds)]].map(([name, value]) => (
          <View key={name} style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{name}</Text></View>
        ))}
      </View></GoldBox>
      {/* Tee box Play banner (project_specs.md "Tee box Play banner", owner 2026-12-08): the photo up top fades down into
          the box; Play + Import sit in the fade. One fixed height in every state. */}
      <GoldBox outline="none" style={styles.banner}>
        {/* One flat green behind everything, the exact color the photo fades into, so there is no seam where the photo ends. */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: lift.shineBottom }]} />
        <Image source={PHOTO} contentFit="cover" contentPosition="top" style={styles.photo} accessible={false} />
        <LinearGradient pointerEvents="none" colors={FADE} locations={FADE_AT} style={styles.photo} />
        {/* Course video board (owner 2026-12-08): a tournament-style scoreboard standing on the fairway. It always stands, so
            the box never changes: your round while you're in one, otherwise friends live / last round / up next / stats.
            Loading and errors show on its screen. (The old gold-outlined panel is saved as components/HangingPanel.tsx.) */}
        <View pointerEvents="box-none" style={styles.grass}><GrassLeaderboard data={data} pin={pin} notice={notice} far={0.8} /></View>
        <View pointerEvents="box-none" style={styles.bannerBottom}>
          <View style={styles.buttons}>
            {/* Play + Import painted side by side on the fairway (owner 2026-12-08). */}
            <GrassButton label={label} tone="gold" onPress={onPlay} disabled={disabled} accessibilityLabel={lines ? `${label}: ${lines.title.toLowerCase()}` : "Play a round"} />
            <GrassButton label="Import" tone="white" onPress={onImport} accessibilityLabel="Import a round" />
          </View>
        </View>
      </GoldBox>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { marginBottom: 8, gap: 8 },
  summary: { flexDirection: "row", paddingTop: 4, paddingBottom: 16 }, // 12pt closer to the Balata header (owner 2026-11-30)
  banner: { height: 320 }, // taller for the course video board (owner 2026-12-08)
  photo: { position: "absolute", top: 0, left: 0, right: 0, height: 320 },
  bannerBottom: { flex: 1, justifyContent: "flex-end", paddingHorizontal: 18, paddingBottom: 16, gap: 8 }, // buttons 16pt above the box bottom (owner 2026-12-08)
  // Play + Import share ONE tipped-back patch of grass, so the two painted buttons lie parallel (owner 2026-12-08).
  buttons: { flexDirection: "row", gap: 12, transform: [{ perspective: 420 }, { rotateX: "50deg" }] },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  statValue: { fontFamily: fonts.bold, fontSize: 25, color: colors.cream },
  statLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.boardGold },
  // The video board stands on the fairway, its shadow just above the buttons (they start 248pt down).
  // Farther down the hole (owner 2026-12-08): the board stands higher up the fairway, toward the green, drawn at 80% size
  // (GrassLeaderboard `far`). It shrinks around its middle, so its feet land about 206pt down; the buttons start at 248.
  grass: { position: "absolute", top: 26, left: 8, right: 8, height: 200, alignItems: "center", justifyContent: "flex-end" },
  // Loading / error message on the board screen.
  message: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, textAlign: "center" },
  link: { color: colors.boardLink, textDecorationLine: "underline" },
});

