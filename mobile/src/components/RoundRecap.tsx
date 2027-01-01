import { ShotMapSheet } from "~/components/gps/ShotMapSheet.tsx";
import { useShotMaps } from "~/lib/useShotMaps.ts";
import { shotHoles } from "~/lib/shotMap.ts";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import * as Sharing from "expo-sharing";
import { AppState, Platform, Pressable, Share, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { captureRef } from "react-native-view-shot";
import { useStoryShare } from "~/components/share/useStoryShare.tsx";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import type { League } from "@/lib/platform/leagues";
import { leagueGameRecap, leagueMatchRecap, playGamesRecap, playMatchRecap, recapCaption, recapPlace, recapSummary, parAverages, recapHighlights, toParText, toParTimeline, type GameRecap, type MatchOutcome, type RecapSummary, type RecapWinCurve } from "@/lib/platform/roundRecap";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { ScoreMark } from "~/components/round/Leaderboard.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import type { MyProfileReply, ProfileHistoryRound } from "~/lib/profileTypes.ts";
import { catchUpRound, parseSeen, recentEnough, sourceOf, withSeen } from "~/lib/roundRecap.ts";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";
import { SymbolView } from "expo-symbols";
import { SHARE_ICON } from "~/lib/shareLink.ts";

/**
 * The after-round recap (project_specs.md "After-round recap", approved 2026-11-29): full screen as soon as a round of
 * Play, a Golf Trip, a League or a Tourney is in. Score with to par (and a match result opposite it), the scorecard
 * with circles and boxes, stats, and for trips with Predict on, the chance-to-win graph.
 */

export type RecapRound = Pick<ProfileHistoryRound, "id" | "source" | "sourceLabel" | "datePlayed" | "course" | "holes" | "total"> & { format?: string };
export interface RecapExtra {
  match?: MatchOutcome | null; curve?: RecapWinCurve | null;
  /** The format played, when the saved round doesn't know it (trips save every card as "Stroke play"). */ format?: string;
  /** Any group game played (Play, League, Golf Trip): the GAME page. */ games?: GameRecap[];
}

const seenKey = (account: string) => `balata-round-recaps-seen:${account}`;
async function readSeen(account: string): Promise<string[]> {
  try { return parseSeen(await AsyncStorage.getItem(seenKey(account))); } catch { return []; }
}
async function markSeen(account: string, id: string) {
  try { await AsyncStorage.setItem(seenKey(account), JSON.stringify(withSeen(await readSeen(account), id))); } catch { /* never blocks the app */ }
}

/** The saved round from Profile → Rounds (tries a few times: the save can land a moment after the submit reply). */
async function loadSavedRound(id: string, tries = 3): Promise<ProfileHistoryRound | null> {
  for (let i = 0; i < tries; i++) {
    try {
      const reply = await apiGet<MyProfileReply>("/api/app/profile");
      if (reply.ok && reply.data?.page?.status === "ok" && reply.data.page.profile.rounds.status === "ok") {
        const found = reply.data.page.profile.rounds.value.find((r) => r.id === id);
        if (found) return found;
      }
    } catch { /* try again */ }
    if (i < tries - 1) await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return null;
}

/**
 * Shows the recap for one saved round once `roundId` is set (after a submit, or when the group's card comes in).
 * `onlyIfUnseen`: skip it if this phone already showed it (group members); the submitter always sees theirs.
 */
export function RoundRecapFor({ roundId, saved, extra, onlyIfUnseen = false, onClose }: {
  roundId: string | null; saved?: RecapRound | null; extra?: RecapExtra; onlyIfUnseen?: boolean; onClose?: () => void;
}) {
  const { session } = useAuth();
  const account = session?.user.id;
  const [round, setRound] = useState<RecapRound | null>(null);
  useEffect(() => {
    const id = saved?.id ?? roundId;
    if (!id || !account) return;
    let active = true;
    void (async () => {
      if (onlyIfUnseen && (await readSeen(account)).includes(id)) return;
      // The submitter's own round can come straight from the submit reply; otherwise it's read from Profile → Rounds.
      const found = saved ?? await loadSavedRound(id);
      if (!active || !found || (onlyIfUnseen && !recentEnough(found.datePlayed, new Date()))) return;
      void markSeen(account, id);
      setRound(found);
    })();
    return () => { active = false; };
  }, [roundId, saved, account, onlyIfUnseen]);
  const close = (openRounds: boolean) => {
    setRound(null);
    onClose?.();
    if (openRounds) router.push({ pathname: "/profile", params: { tab: "rounds" } });
  };
  return <RoundRecapView shots round={round} extra={extra} onContinue={() => close(false)} onViewRounds={() => close(true)} />;
}

/**
 * The Play tab's catch-up: a Play or League round someone else submitted for this player, shown the next time they
 * open the app (if they weren't on the round screen when it came in). Once per round per phone.
 */
export function RoundRecap() {
  const { session } = useAuth();
  const account = session?.user.id;
  const [shown, setShown] = useState<{ round: ProfileHistoryRound; extra: RecapExtra } | null>(null);
  useFocusEffect(useCallback(() => {
    if (!account) return;
    let active = true;
    let checking = false;
    const check = async () => {
      if (checking || AppState.currentState !== "active") return;
      checking = true;
      try {
        const reply = await apiGet<MyProfileReply>("/api/app/profile");
        if (!active || !reply.ok || reply.data?.page?.status !== "ok") return;
        const rounds = reply.data.page.profile.rounds;
        if (rounds.status !== "ok") return;
        const round = catchUpRound(rounds.value, new Date(), await readSeen(account));
        if (!round || !active) return;
        const extra = await catchUpExtra(round.id);
        if (!active) return;
        void markSeen(account, round.id);
        setShown({ round, extra });
      } catch { /* a missing recap must never block the app */ }
      finally { checking = false; }
    };
    void check();
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") void check(); });
    return () => { active = false; subscription.remove(); };
  }, [account]));
  const close = (openRounds: boolean) => {
    setShown(null);
    if (openRounds) router.push({ pathname: "/profile", params: { tab: "rounds" } });
  };
  return <RoundRecapView shots round={shown?.round ?? null} extra={shown?.extra} onContinue={() => close(false)} onViewRounds={() => close(true)} />;
}

/** The match result for a caught-up round, from the round or league it came from (nothing if that can't load). */
async function catchUpExtra(id: string): Promise<RecapExtra> {
  const source = sourceOf(id);
  try {
    if (source?.kind === "personal") {
      const reply = await apiJson<{ round?: SharedRound; me?: string }>(`/api/rounds/shared/${encodeURIComponent(source.roundId)}`);
      if (reply.ok && reply.body.round && reply.body.me) {
        return { match: playMatchRecap(reply.body.round, reply.body.me), games: playGamesRecap(reply.body.round, reply.body.me) };
      }
    }
    if (source?.kind === "league") {
      const reply = await apiJson<{ league?: League; me?: string }>(`/api/leagues/${encodeURIComponent(source.leagueId)}`);
      if (reply.ok && reply.body.league && reply.body.me) {
        const game = leagueGameRecap(reply.body.league, reply.body.me);
        return { match: leagueMatchRecap(reply.body.league, reply.body.me), games: game ? [game] : [] };
      }
    }
  } catch { /* shown without the match line */ }
  return {};
}

const dateLabel = (datePlayed: string) => {
  const [y, m, d] = datePlayed.slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "";
};

/** The recap screen itself (also the dev Building blocks sample). */
export function RoundRecapView({ round, extra, shots = false, onContinue, onViewRounds }: { round: RecapRound | null; extra?: RecapExtra; /** A real saved round: its GPS holes open in 3D. */ shots?: boolean; onContinue: () => void; onViewRounds: () => void }) {
  const summary = useMemo(() => (round ? recapSummary(round.holes) : null), [round]);
  const map = useShotMaps([shots && round ? { kind: "saved", roundId: round.id } : null])[0];
  const [shotHole, setShotHole] = useState<number | null>(null);
  const eighteen = (pick: (h: RecapRound["holes"][number]) => number) => Array.from({ length: 18 }, (_, i) => { const h = round?.holes.find((x) => x.number === i + 1); return h ? pick(h) : null; });
  const match = extra?.match ?? null;
  const curve = extra?.curve ?? null;
  // Share: a picture of the recap (Instagram, Snapchat… need an image) plus a one-line caption (Messages shows both).
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [capturing, setCapturing] = useState(false);
  // Share button: the Scorecard card to "Instagram Story" (the whole story) or "More…" (share sheet), spec "Integrations pack"
  // Part 1b. If the card can't be drawn, this whole recap as a picture (share, below) instead.
  const story = useStoryShare();
  const shareMenu = () => {
    if (!round || !summary) return;
    story.share({
      kind: "round", eyebrow: round.source !== "personal" ? recapPlace(round.source, round.sourceLabel) : null, course: courseDisplayName(round.course.name),
      date: dateLabel(round.datePlayed), format: extra?.format ?? round.format ?? null, total: round.total, toPar: summary.toParLabel,
      match: match ? { label: match.label, result: match.result } : null, holes: round.holes,
    }, share);
  };
  const share = async () => {
    if (!round || !summary) return;
    const message = recapCaption(round.total, courseDisplayName(round.course.name));
    try {
      setCapturing(true);
      // Two frames and a beat so the picture-only layout (solid background, single stats page, logo) is drawn first.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60))));
      const uri = await captureRef(cardRef, { format: "png", quality: 1 });
      setCapturing(false);
      if (Platform.OS === "ios") await Share.share({ url: uri, message });
      else if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share your round" });
      else await Share.share({ message });
    } catch {
      setCapturing(false);
      // No picture (or the share sheet failed): still let them send the line.
      try { await Share.share({ message }); } catch { /* they closed it */ }
    }
  };
  return (
    <Modal visible={!!round && !!summary} animationType="fade" onRequestClose={onContinue}>
      {/* A Modal needs its own provider, or the safe area reads as zero and the top hides under the Dynamic Island (as in PlayMenu). */}
      <SafeAreaProvider>
      <LinearGradient colors={["#5b222a", colors.page, "#160307"]} locations={[0, 0.52, 1]} style={styles.page}>
        <SafeAreaView style={styles.safe}>
          {round && summary && <>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
              <View ref={cardRef} collapsable={false} style={capturing && styles.capture}>
              {round.source !== "personal" && <Text style={[styles.eyebrow, capturing && styles.cEyebrow]}>{recapPlace(round.source, round.sourceLabel).toUpperCase()}</Text>}
              <Text style={[styles.course, capturing && styles.cCourse]} accessibilityRole="header">{courseDisplayName(round.course.name)}</Text>
              {/* Date · format played (e.g. "Sat, Nov 28 · Alternate Shot"). */}
              <Text style={[styles.date, capturing && styles.cDate]}>{[dateLabel(round.datePlayed), extra?.format ?? round.format].filter(Boolean).join(" · ")}</Text>

              <View style={[styles.scoreBlock, capturing && styles.cScoreBlock]} accessible accessibilityLabel={`Score ${round.total}, ${summary.toParLabel} to par`}>
                {/* To par tucked in at the number's lower right; a match result mirrors it at the lower left. */}
                <View style={[styles.side, capturing && styles.cSide]} />
                <Text style={[styles.total, capturing && styles.cTotal]}>{round.total}</Text>
                <View style={[styles.side, capturing && styles.cSide]}><Text style={[styles.toPar, capturing && styles.cToPar]}>{summary.toParLabel}</Text></View>
              </View>

              {/* Match play: the result sits just above the scorecard, over "Out" and hole 1 (green won, red lost). */}
              {match && <Text style={[styles.match, capturing && styles.cMatch, match.result === "won" && styles.won, match.result === "lost" && styles.lost]}>{match.label}</Text>}
              <Scorecard holes={round.holes} compact={capturing} shotHoles={capturing ? undefined : shotHoles(map?.holes, eighteen((h) => h.strokes))} onShotHole={setShotHole} />

              <StatsSlider summary={summary} holes={round.holes} seed={round.id} hideDots={capturing} curve={curve} games={extra?.games ?? []} match={match} />

              {capturing && <View style={styles.shareFooter}>
                <Text style={styles.shareWords}>scored on the</Text>
                <BalataLogo light style={styles.shareLogo} />
                <Text style={styles.shareWords}>app</Text>
              </View>}
              </View>
            </ScrollView>
            {shotHole !== null && map && <ShotMapSheet hole={shotHole} par={eighteen((h) => h.par)} players={[{ name: null, map, scores: eighteen((h) => h.strokes), source: round ? { kind: "saved", roundId: round.id } : null }]} onClose={() => setShotHole(null)} />}
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" accessibilityHint="Send a picture of this recap by text or to social media" disabled={capturing || story.busy} onPress={shareMenu}
                style={({ pressed }) => [styles.primary, styles.shareRow, pressed && styles.pressed]}><SymbolView name={SHARE_ICON} size={17} weight="semibold" tintColor={colors.cream} /><Text style={styles.primaryText}>SHARE ROUND</Text></Pressable>
              <View style={styles.secondaryRow}>
                <Pressable accessibilityRole="button" onPress={onViewRounds} style={({ pressed }) => [styles.skip, pressed && styles.pressed]}><Text style={styles.skipText}>VIEW YOUR ROUNDS</Text></Pressable>
                <Pressable accessibilityRole="button" onPress={onContinue} style={({ pressed }) => [styles.skip, pressed && styles.pressed]}><Text style={styles.skipText}>CONTINUE</Text></Pressable>
              </View>
            </View>
          </>}
          {story.element}
        </SafeAreaView>
      </LinearGradient>
      </SafeAreaProvider>
    </Modal>
  );
}

/** Front and back nine: Hole / Par / Score, circles for birdies, boxes for bogeys (doubled for eagles / doubles). */
export function Scorecard({ holes, compact = false, shotHoles: withShots, onShotHole }: { holes: RecapRound["holes"]; /** Share picture: tighter rows. */ compact?: boolean;
  /** Hole numbers with GPS shots with a score; tapping one opens them. */ shotHoles?: number[]; onShotHole?: (hole: number) => void }) {
  const nines = [holes.filter((h) => h.number <= 9), holes.filter((h) => h.number >= 10)].filter((n) => n.length);
  return (
    <View style={[styles.card, compact && styles.cCard]} accessibilityLabel="Scorecard">
      {nines.map((nine, i) => (
        <View key={i} style={styles.nine}>
          <View style={styles.row}>
            <Text style={[styles.head, compact && styles.cCellPad, styles.faint]}>{nine[0].number <= 9 ? "Out" : "In"}</Text>
            {nine.map((h) => withShots?.includes(h.number) && onShotHole
              ? <Pressable key={h.number} accessibilityRole="button" accessibilityLabel={`Hole ${h.number}. See the shots.`} hitSlop={{ top: 8, bottom: 20 }} onPress={() => onShotHole(h.number)} style={styles.shotCell}>
                  <Text style={[styles.cell, compact && styles.cCellPad, styles.faint]}>{h.number}</Text></Pressable>
              : <Text key={h.number} style={[styles.cell, compact && styles.cCellPad, styles.faint]}>{h.number}</Text>)}
            <Text style={[styles.cell, styles.sum, compact && styles.cCellPad, styles.faint]}>Tot</Text>
          </View>
          <View style={styles.row}>
            <Text style={[styles.head, compact && styles.cCellPad, styles.faint]}>Par</Text>
            {nine.map((h) => <Text key={h.number} style={[styles.cell, compact && styles.cCellPad, styles.faint]}>{h.par}</Text>)}
            <Text style={[styles.cell, styles.sum, compact && styles.cCellPad, styles.faint]}>{nine.reduce((t, h) => t + h.par, 0)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={[styles.head, compact && styles.cCellPad]}>Score</Text>
            {nine.map((h) => <Pressable key={h.number} disabled={!onShotHole || !withShots?.includes(h.number)} onPress={() => onShotHole?.(h.number)} style={[styles.markCell, compact && styles.cMarkCell]}><ScoreMark value={h.strokes} par={h.par} /></Pressable>)}
            <Text style={[styles.cell, styles.sum, compact && styles.cCellPad]}>{nine.reduce((t, h) => t + h.strokes, 0)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Golf Trip match play + Predict on (a slider page): the viewer's chance to win after each hole (same model as Predict), then where it ended. */
function WinGraph({ curve, width, compact = false }: { curve: RecapWinCurve; width: number; compact?: boolean }) {
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  // A line of my chance after each hole (0% bottom, 100% top, the gold line at 50%), drawn like the to par graph:
  // a dot per hole and a thin turned bar between dots. Kept 10pt in from the sides so nothing spills onto the next page.
  const H = compact ? 64 : 100, side = 34, pad = 10, w = Math.max(0, width - side);
  const n = curve.points.length;
  const x = (i: number) => pad + (n > 1 ? (i / (n - 1)) * (w - pad * 2) : (w - pad * 2) / 2);
  const y = (p: number) => 5 + (1 - p) * (H - 10);
  return (
    <View accessibilityLabel={`Chance to win: ${curve.mine} ${pct(curve.final.me)}, ${curve.theirs} ${pct(curve.final.them)}`}>
      <View style={{ height: H, flexDirection: "row" }}>
        <View style={{ width: w, height: H }}>
          <View style={[styles.zero, { top: y(0.5) }]} />
          {curve.points.slice(1).map((_, i) => {
            const x1 = x(i), y1 = y(curve.points[i]), x2 = x(i + 1), y2 = y(curve.points[i + 1]);
            const len = Math.hypot(x2 - x1, y2 - y1);
            return <View key={`l${i}`} style={[styles.segment, { left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1, width: len, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }]} />;
          })}
          {curve.points.map((p, i) => <View key={`d${i}`} style={[styles.point, { left: x(i) - 3.5, top: y(p) - 3.5 }, p >= 0.5 ? styles.pointUnder : styles.pointOver]} />)}
        </View>
        <View style={{ width: side, height: H }}>
          <Text style={[styles.axis, { position: "absolute", top: y(1) - 6, left: 4 }]}>100%</Text>
          <Text style={[styles.axis, { position: "absolute", top: y(0.5) - 7, left: 4 }]}>50%</Text>
          <Text style={[styles.axis, { position: "absolute", top: y(0) - 9, left: 4 }]}>0%</Text>
        </View>
      </View>
    </View>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return <View style={styles.tile}><Text style={styles.tileValue}>{value}</Text><Text style={styles.tileLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{label.toUpperCase()}</Text></View>;
}
/**
 * The stats as swipeable pages with dots under them: score counts, ball striking (only when the round recorded stats)
 * and the to par by hole graph.
 */
/**
 * The recap's stat pages, live on the Play leaderboard (owner 2026-11-30): the same GAME · SCORING · STATS · TO PAR BY
 * HOLE · BY PAR · HIGHLIGHTS pages, from my holes so far. Hidden until a hole is in.
 */
export function LiveRecap({ holes, seed, games, match }: { holes: RecapRound["holes"]; seed: string; games: GameRecap[]; match: MatchOutcome | null }) {
  const summary = useMemo(() => (holes.length ? recapSummary(holes) : null), [holes]);
  if (!summary) return null;
  return <StatsSlider summary={summary} holes={holes} seed={seed} curve={null} games={games} match={match} live />;
}

/**
 * Profile → a round's sheet (owner 2026-12-02): the same dot slider, two pages: STATS (Fairways, Greens, Putts,
 * Penalties; only when the round took stats) and the TO PAR BY HOLE graph. One page = no dots.
 */
export function RoundSheetSlider({ holes }: { holes: RecapRound["holes"] }) {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const stats = useMemo(() => (holes.length ? recapSummary(holes).stats : null), [holes]);
  if (!holes.length) return null;
  const pages = [
    ...(stats ? [{ title: "STATS", body: (
      <View style={styles.gauges}>
        {stats.fairways.of > 0 && <Gauge label="FAIRWAYS" hit={stats.fairways.hit} of={stats.fairways.of} />}
        <Gauge label="GREENS" hit={stats.greens.hit} of={stats.greens.of} />
        <View style={styles.gauge} accessibilityLabel={`${stats.putts} putts`}><Text style={styles.gaugeLabel}>PUTTS</Text><Text style={styles.gaugeValue}>{stats.putts}</Text></View>
        <View style={styles.gauge} accessibilityLabel={`${stats.penalties} penalties`}><Text style={styles.gaugeLabel}>PENALTIES</Text><Text style={styles.gaugeValue}>{stats.penalties}</Text></View>
      </View>
    ) }] : []),
    { title: "TO PAR BY HOLE", body: <ToParGraph holes={holes} width={width} /> },
  ];
  return (
    <View style={styles.section} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
          {pages.map((p) => <View key={p.title} style={[styles.slide, { width }]}><Text style={styles.sectionTitle}>{p.title}</Text>{p.body}</View>)}
        </ScrollView>
      )}
      {pages.length > 1 && <View style={styles.dots} accessibilityLabel={`Page ${page + 1} of ${pages.length}`}>
        {pages.map((p, i) => <View key={p.title} style={[styles.dot, i === page && styles.dotOn]} />)}
      </View>}
    </View>
  );
}

function StatsSlider({ summary, holes, seed, hideDots = false, curve, games, match, live = false }: {
  summary: RecapSummary; holes: RecapRound["holes"]; seed: string; /** While taking the share picture. */ hideDots?: boolean;
  /** Golf Trip match play with Predict on: the CHANCE TO WIN page, first. */ curve: RecapWinCurve | null; games: GameRecap[];
  /** Match play: adds match highlights ("Won the match handily", "Won 3 straight holes"…). */ match: MatchOutcome | null;
  /** The live leaderboard: highlights worded "so far". */ live?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const stats = summary.stats;
  const highlights = useMemo(() => recapHighlights(holes, seed, 3, match, live), [holes, seed, match, live]);
  const pages = [
    ...(curve ? [{ title: "CHANCE TO WIN", body: <WinGraph curve={curve} width={width} compact={hideDots} /> }] : []),
    ...(games.length ? [{ title: games.length > 1 ? "GAMES" : "GAME", body: <GamePage games={games} /> }] : []),
    { title: "SCORING", body: (
      <View style={styles.tiles}>
        <Tile label="Eagles+" value={summary.counts.eagles} />
        <Tile label="Birdies" value={summary.counts.birdies} />
        <Tile label="Pars" value={summary.counts.pars} />
        <Tile label="Bogeys" value={summary.counts.bogeys} />
        <Tile label="Doubles+" value={summary.counts.doubles} />
      </View>
    ) },
    ...(stats ? [{ title: "STATS", body: (
      <>
        <View style={styles.gauges}>
          {stats.fairways.of > 0 && <Gauge label="FIR" hit={stats.fairways.hit} of={stats.fairways.of} />}
          <Gauge label="GIR" hit={stats.greens.hit} of={stats.greens.of} />
          <View style={styles.gauge} accessibilityLabel={`${stats.putts} putts`}>
            <Text style={styles.gaugeLabel}>PUTTS</Text>
            <Text style={styles.gaugeValue}>{stats.putts}</Text>
          </View>
        </View>
        {stats.penalties > 0 && <Text style={styles.penalties}>{stats.penalties} {stats.penalties === 1 ? "penalty" : "penalties"}</Text>}
      </>
    ) }] : []),
    { title: "TO PAR BY HOLE", body: <ToParGraph holes={holes} width={width} compact={hideDots} /> },
    { title: "BY PAR", body: (
      <View style={styles.tiles}>
        {parAverages(holes).filter((a) => a.average !== null).map((a) => (
          <View key={a.par} style={styles.tile} accessibilityLabel={`Par ${a.par}s: ${a.average} average over ${a.holes} holes`}>
            <Text style={styles.gaugeValue}>{a.average!.toFixed(1)}</Text>
            <Text style={styles.tileLabel}>PAR {a.par}S</Text>
          </View>
        ))}
      </View>
    ) },
    ...(highlights.length ? [{ title: "HIGHLIGHTS", body: (
      <View style={styles.highlights}>
        {highlights.map((h) => <Text key={h} style={styles.highlight}>{h}</Text>)}
      </View>
    ) }] : []),
  ];
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width) setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };
  return (
    <View style={[styles.section, hideDots && styles.cSection]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        // While the share picture is taken the slider stays put (so you're still on the same page after) but invisible,
        // and a plain copy of just the page showing takes its place: one page, only as tall as it needs to be.
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} scrollEventThrottle={16}
          style={hideDots ? styles.sliderHidden : undefined}>
          {pages.map((p) => (
            <View key={p.title} style={[styles.slide, { width }]}>
              <Text style={styles.sectionTitle}>{p.title}</Text>
              {p.body}
            </View>
          ))}
        </ScrollView>
      )}
      {hideDots && pages[page] && <View>
        <Text style={styles.sectionTitle}>{pages[page].title}</Text>
        {pages[page].body}
      </View>}
      {!hideDots && <View style={styles.dots} accessibilityLabel={`Stats page ${page + 1} of ${pages.length}`}>
        {pages.map((p, i) => <View key={p.title} style={[styles.dot, i === page && styles.dotOn]} />)}
      </View>}
    </View>
  );
}

/**
 * Money like "+$15" / "−$5" / "$0". The "$" is drawn in the iPhone's own font: the app's font (Spectral) draws it
 * with two lines through it, and the owner wants the single-line one.
 */
function Money({ n }: { n: number }) {
  const abs = Math.abs(n);
  const amount = abs % 1 ? abs.toFixed(2) : String(abs);
  return <>{n > 0 ? "+" : n < 0 ? "−" : ""}<Text style={styles.dollar}>$</Text>{amount}</>;
}

/** Group games: holes won, P&L and the biggest money hole (money lines only when the game had money). */
function GamePage({ games }: { games: GameRecap[] }) {
  return (
    <View style={styles.gamesList}>
      {games.slice(0, 2).map((g, i) => (
        <View key={`${g.name}-${i}`}>
          <View style={styles.gameHead}>
            <Text style={styles.gameName}>{g.name}</Text>
          </View>
          <View style={styles.gauges}>
            <View style={styles.gauge}><Text style={styles.gaugeLabel}>{g.wonLabel ?? "HOLES WON"}</Text><Text style={styles.gaugeValue}>{g.holesWon}</Text></View>
            {g.pnl !== null && <View style={styles.gauge}><Text style={styles.gaugeLabel}>P&amp;L</Text>
              <Text style={[styles.gaugeValue, g.pnl > 0 && styles.won, g.pnl < 0 && styles.lost]}><Money n={g.pnl} /></Text></View>}
            {g.pnl !== null && <View style={styles.gauge}><Text style={styles.gaugeLabel}>BEST HOLE</Text>
              <Text style={styles.gaugeValue}>{g.bestHole ? <Money n={g.bestHole.amount} /> : "—"}</Text>
              {g.bestHole && <Text style={styles.gaugeSub}>Hole {g.bestHole.hole}</Text>}</View>}
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * The running score to par after each hole as a line: over par rises above the "E" line, under par drops below it.
 * Drawn with plain views (a dot per hole, a thin turned bar between dots), so no extra drawing library is needed.
 */
function ToParGraph({ holes, width, compact = false }: { holes: RecapRound["holes"]; width: number; compact?: boolean }) {
  const points = toParTimeline(holes);
  // Kept inside its page: 10pt in from each side so the first / last dot and hole number never hang over the next page.
  const H = compact ? 64 : 96, side = 28, pad = 10, w = Math.max(0, width - side);
  if (points.length < 2 || w <= pad * 2) return <Text style={styles.chartNote}>Not enough holes to draw.</Text>;
  const good = points.map((p) => p.toPar);
  const hi = Math.max(0, ...good), lo = Math.min(0, ...good), span = hi - lo || 1;
  const x = (i: number) => pad + (i / (points.length - 1)) * (w - pad * 2);
  const y = (g: number) => 6 + ((hi - g) / span) * (H - 12);
  const final = points[points.length - 1].toPar;
  return (
    <View accessibilityLabel={`To par by hole, finishing ${toParText(final)}`}>
      <View style={{ height: H, flexDirection: "row" }}>
        <View style={{ width: w, height: H }}>
          <View style={[styles.zero, { top: y(0) }]} />
          {points.slice(1).map((_, i) => {
            const x1 = x(i), y1 = y(good[i]), x2 = x(i + 1), y2 = y(good[i + 1]);
            const len = Math.hypot(x2 - x1, y2 - y1);
            return <View key={`l${i}`} style={[styles.segment, { left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1, width: len, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }]} />;
          })}
          {points.map((p, i) => <View key={`d${i}`} style={[styles.point, { left: x(i) - 3.5, top: y(good[i]) - 3.5 }, p.toPar < 0 ? styles.pointUnder : p.toPar > 0 ? styles.pointOver : null]} />)}
        </View>
        <View style={{ width: side, height: H }}>
          <Text style={[styles.axis, { position: "absolute", top: y(0) - 8, left: 6 }]}>E</Text>
        </View>
      </View>
      <View style={{ width: w, height: 16 }}>
        {points.map((p, i) => (i === 0 || i === points.length - 1)
          ? <Text key={p.hole} style={[styles.axis, { position: "absolute", left: x(i) - 10, width: 20, textAlign: "center" }]}>{p.hole}</Text> : null)}
      </View>
    </View>
  );
}

/** A hit rate: the % big and a thin bar filled to it (the count is read out for VoiceOver). */
function Gauge({ label, hit, of }: { label: string; hit: number; of: number }) {
  const pct = of ? Math.round((hit / of) * 100) : 0;
  return (
    <View style={styles.gauge} accessibilityLabel={`${label} ${hit} of ${of}, ${pct} percent`}>
      <Text style={styles.gaugeLabel}>{label}</Text>
      <Text style={styles.gaugeValue}>{pct}%</Text>
      <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  shareRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  page: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: gutter },
  scroll: { paddingTop: 32, paddingBottom: 16, alignItems: "stretch" },
  eyebrow: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 3, textAlign: "center" },
  course: { color: colors.cream, fontFamily: fonts.regular, fontSize: 28, textAlign: "center", marginTop: 6 },
  date: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 15, textAlign: "center", marginTop: 2, opacity: 0.8 },
  scoreBlock: { flexDirection: "row", alignItems: "flex-end", marginTop: 8 },
  // Tall line height + top padding so the big number's top never gets cut off.
  total: { color: colors.cream, fontFamily: fonts.regular, fontSize: 88, lineHeight: 112, paddingTop: 8 },
  side: { flex: 1, paddingBottom: 20 },
  // Match result: above the scorecard on the left, same size as the to par.
  match: { textAlign: "left", marginTop: 4, marginBottom: 2, color: colors.cream, fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 },
  won: { color: colors.tripPlayInk },
  lost: { color: colors.tripSit },
  toPar: { textAlign: "left", marginLeft: 6, color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 },
  card: { marginTop: 6, gap: 10 },
  nine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.gold },
  row: { flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.white, 0.12) },
  head: { width: 42, paddingVertical: 6, fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  faint: { opacity: 0.6 },
  cell: { flex: 1, paddingVertical: 6, textAlign: "center", fontFamily: fonts.regular, fontSize: 12, color: colors.white },
  sum: { flex: 1.3, fontFamily: fonts.semibold },
  shotCell: { flex: 1 },
  markCell: { flex: 1, height: 32, alignItems: "center", justifyContent: "center" },
  section: { marginTop: 26 },
  sectionTitle: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2.5, marginBottom: 10 },
  tiles: { flexDirection: "row", gap: 6 },
  slide: { minHeight: 150, overflow: "hidden" },
  sliderHidden: { position: "absolute", top: 0, left: 0, right: 0, opacity: 0 },
  highlights: { gap: 8 },
  highlight: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 10 },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: withAlpha(colors.white, 0.25) },
  dotOn: { backgroundColor: colors.white },
  zero: { position: "absolute", left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.gold },
  segment: { position: "absolute", height: 2, borderRadius: 1, backgroundColor: colors.cream, opacity: 0.85 },
  point: { position: "absolute", width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.cream },
  pointUnder: { backgroundColor: colors.goldBright },
  pointOver: { backgroundColor: colors.errorOnMaroon },
  axis: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 11, opacity: 0.7 },
  tile: { flex: 1, alignItems: "center", paddingVertical: 6 },
  tileValue: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 22 },
  tileLabel: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, marginTop: 2 },
  gauges: { flexDirection: "row", gap: 8, marginTop: 4 },
  gaugeSub: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 11, opacity: 0.75 },
  gamesList: { gap: 14 },
  gameHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 },
  gameName: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 },
  dollar: { fontFamily: fonts.semibold },
  gauge: { flex: 1, alignItems: "center", paddingHorizontal: 10 },
  gaugeLabel: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.5 },
  gaugeValue: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 28, marginTop: 2 },
  track: { alignSelf: "stretch", height: 4, borderRadius: 2, backgroundColor: withAlpha(colors.white, 0.12), marginTop: 8, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2, backgroundColor: colors.goldBright },
  penalties: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 12, opacity: 0.75, textAlign: "center", marginTop: 8 },
  chartNote: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 12, opacity: 0.75, marginTop: 6 },
  actions: { paddingTop: 8, paddingBottom: 8 },
  // Share: a smaller, centered button (44pt tall keeps it easy to tap).
  primary: { alignSelf: "center", minHeight: 44, paddingHorizontal: 36, borderWidth: 1, borderColor: colors.cream, alignItems: "center", justifyContent: "center" },
  primaryText: { color: colors.cream, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 2 },
  skip: { flex: 1, minHeight: 50, alignItems: "center", justifyContent: "center" },
  secondaryRow: { flexDirection: "row" },
  // Only while taking the share picture: a solid background (the page gradient isn't part of the card) and room around it.
  // The side room reaches out into the page's own margin (−gutter / +gutter), so the content keeps its exact width and
  // the stats slider shows only its current page in the picture (a narrower card let the next page peek in).
  capture: { backgroundColor: colors.page, marginHorizontal: -gutter, paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 12 },
  // Share picture only: a small Balata mark at the bottom (the logo file is 280 × 94).
  // "scored on the [Balata logo] app": small lowercase words either side of the logo, all on one line.
  // The logo picture has a little empty room on its sides, so it's pulled in (−6) to sit snug against the words.
  shareFooter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2, marginTop: 12 },
  shareLogo: { width: 60, height: 20, marginHorizontal: -6, opacity: 0.85 },
  shareWords: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 11, opacity: 0.75 },
  // Share picture only ("c" = compact): everything a bit smaller and tighter, so the whole picture fits in an iMessage
  // bubble without opening it. The screen itself keeps the full sizes.
  cEyebrow: { fontSize: 11 },
  cCourse: { fontSize: 20, marginTop: 2 },
  cDate: { fontSize: 12 },
  cScoreBlock: { marginTop: 0 },
  cTotal: { fontSize: 56, lineHeight: 68, paddingTop: 4 },
  cSide: { paddingBottom: 12 },
  cMatch: { fontSize: 14, lineHeight: 18 },
  cToPar: { fontSize: 14, lineHeight: 18 },
  cCard: { marginTop: 2, gap: 4 },
  cCellPad: { paddingVertical: 3 },
  cMarkCell: { height: 25 },
  cSection: { marginTop: 12 },
  skipText: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 2 },
  pressed: { opacity: 0.7 },
});
