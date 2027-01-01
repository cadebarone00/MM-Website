import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ShotMap } from "@/lib/platform/golfGps/shots/share";
import { BackButton } from "~/components/BackButton.tsx";
import { useSheetsCovered } from "~/components/dragToClose.ts";
import { Text } from "~/components/Text.tsx";
import { useGlass } from "~/components/Glass.tsx";
import { FlagIcon, gpsLayoutStyles as look, PanelButton, Round } from "~/components/gps/GpsHole3dLayout.tsx";
import { GlassSegments } from "~/components/trips/GlassSegments.tsx";
import { Hole3dView, prefetchCourse3dList } from "~/components/gps/Hole3dView.tsx";
import { crowdOf, crowdShots, crowdState, crowdView, crowdWords, replaySteps, reviewState, scoreChanged, shotHoles, shotLines, shotName, shotScopes, type CrowdPick, type ShotSource } from "~/lib/shotMap.ts";
import { useRoundShots } from "~/lib/useShotMaps.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/** Each replayed shot: drawn (1.3 s on the map page), the view moves on, a beat. */
const STEP_MS = 2500;
/** Everyone's shot at once: the view gets there (0.65 s), they fly (1.3 s), a longer look. */
const CROWD_STEP_MS = 3400;
const SCOPES = { player: "Single", group: "Group", trip: "Trip" };

/**
 * A finished hole in 3D with the shots on it (project_specs.md "Tap a hole to see its shots in 3D", owner 2026-12-31).
 * Laid out like the scoring screen (owner 2026-12-31). Only for looking: move around like Scout, 2D / 3D, Play to watch the shots in order. Opened from any scorecard;
 * `players` = whose shots there are (a match has several, picked at the top). Arrays are by hole, hole 1 = 0.
 * `source` = their round: Group and Trip at the top then show everyone's shots at once, each in their own colour.
 */
export function ShotMapSheet({ hole: first, par, players, onClose }: {
  hole: number; par: (number | null)[];
  players: { name: string | null; map: ShotMap; scores: (number | null)[]; source?: ShotSource | null }[]; onClose: () => void;
}) {
  const insets = useSafeAreaInsets(), glass = useGlass();
  const [listing, setListing] = useState(false);
  useSheetsCovered();
  useEffect(prefetchCourse3dList, []);
  const [hole, setHole] = useState(first);
  const has = (p: (typeof players)[number], n: number) => shotHoles(p.map.holes, p.scores).includes(n);
  const [picked, setPicked] = useState(() => Math.max(0, players.findIndex((p) => has(p, first))));
  // The player picked, or the first one with shots here when they have none on this hole.
  const who = players[picked] && has(players[picked], hole) ? picked : players.findIndex((p) => has(p, hole));
  const player = players[who], shared = player?.map.holes.find((h) => h.hole === hole);
  const [tilt, setTilt] = useState(true);
  const [view, setView] = useState<"hole" | "green">("hole");
  const [viewReset, setViewReset] = useState(1);
  const [played, setPlayed] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [tryAgain, setTryAgain] = useState(0);
  const [cover, setCover] = useState({ top: 0, bottom: 0 });

  const holes = useMemo(() => [...new Set(players.flatMap((p) => shotHoles(p.map.holes, p.scores)))].sort((a, b) => a - b), [players]);
  const at = holes.indexOf(hole);
  const show = (next: "hole" | "green") => { setView(next); setViewReset((n) => n + 1); };
  const open = (n: number | undefined) => { if (n === undefined) return; still(); setPick(null); setAsked(0); setFailed(false); show("hole"); setHole(n); };

  // Group and Trip: everyone's shots at once, starting with the tee shots.
  const round = useRoundShots(player?.source ?? null);
  const scopes = useMemo(() => shotScopes(round), [round]);
  const [wanted, setWanted] = useState<"player" | "group" | "trip">("player");
  const scope = scopes.includes(wanted) ? wanted : "player";
  const crowd = useMemo(() => (round && scope !== "player" ? crowdOf(round, scope, hole) : []), [round, scope, hole]);
  const many = crowd.length > 0;
  const [asked, setAsked] = useState<CrowdPick>(0);
  const count = crowdShots(crowd), shot: CrowdPick = asked !== "all" && asked >= count ? 0 : asked;
  const [fly, setFly] = useState<number | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const still = () => { setPlayed(null); setFly(null); };
  const showShot = (next: CrowdPick) => { still(); setAsked(next); show(crowdView(crowd, next)); };
  const showScope = (next: typeof wanted) => { still(); setPick(null); setAsked(0); setWanted(next); show("hole"); };
  useEffect(() => {
    if (fly === null) return;
    const timer = setTimeout(() => {
      const next = shot === "all" && fly + 1 < count ? fly + 1 : null;
      setFly(next); setView(crowdView(crowd, next ?? shot)); setViewReset((n) => n + 1);
    }, CROWD_STEP_MS);
    return () => clearTimeout(timer);
  }, [fly, shot, count, crowd]);
  const playCrowd = () => { if (fly !== null) { setFly(null); show(crowdView(crowd, shot)); return; } const first = shot === "all" ? 0 : shot; setFly(first); show(crowdView(crowd, first)); };
  const found = crowd.find((p) => p.player === pick), words = found && crowdWords(found, fly ?? shot);

  const steps = shared ? replaySteps(shared) : 0;
  useEffect(() => {
    if (played === null) return;
    const timer = setTimeout(() => {
      if (played < steps) setPlayed(played + 1);
      else { setPlayed(null); setView("hole"); setViewReset((n) => n + 1); }
    }, played === 0 ? 900 : STEP_MS);
    return () => clearTimeout(timer);
  }, [played, steps]);
  const play = () => { if (played !== null) { setPlayed(null); show("hole"); return; } show("hole"); setPlayed(0); };

  const state = useMemo(() => !shared ? null : many ? crowdState(crowd, { shot, fly, pick, tilt, view, viewReset, inset: cover })
    : reviewState(shared, { played, tilt, view, viewReset, inset: cover }), [shared, many, crowd, shot, fly, pick, played, tilt, view, viewReset, cover]);
  if (!player || !shared || !state) return null;
  const score = player.scores[hole - 1], lines = shotLines(shared), playing = played !== null || fly !== null;
  const message = many ? (found ? [found.name, words].filter(Boolean).join("   ") : "Tap a ball to see whose it is.") : scoreChanged(shared, score) ? "Score edited after the shots." : null;
  // As on the scoring screen: clear of the bar's buttons.
  const aboveBar = insets.bottom + 92;
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={styles.page}>
        {failed ? <View style={styles.failed}>
          <Text style={styles.failedText}>Couldn't load the 3D hole.</Text>
          <Pressable accessibilityRole="button" onPress={() => { setFailed(false); setTryAgain((n) => n + 1); }} style={styles.play}><Text style={styles.playText}>Try Again</Text></Pressable>
        </View> : <Hole3dView key={tryAgain} folder={player.map.course} hole={hole} state={state} onMessage={(m) => { if (m.t === "pick") setPick((was) => (m.player === was ? null : m.player)); }} onFailed={() => setFailed(true)} />}

        <View pointerEvents="box-none" style={styles.above} onLayout={(e) => { const { height } = e.nativeEvent.layout; setCover((c) => c.top === height ? c : { ...c, top: height }); }}>
          <View style={[look.top, styles.bar, { paddingTop: insets.top + 2 }]}>
            <BackButton onPress={onClose} tone="dark" />
            <Text style={look.heading} numberOfLines={1} accessibilityRole="header">{[`Hole ${hole}`, par[hole - 1] ? `Par ${par[hole - 1]}` : null].filter(Boolean).join(" · ")}</Text>
            {!many && score != null && <Text style={look.live} numberOfLines={1}>Score {score}</Text>}
            <Step label="Previous hole" text="‹" disabled={at <= 0} onPress={() => open(holes[at - 1])} />
            <Step label="Next hole" text="›" disabled={at < 0 || at === holes.length - 1} onPress={() => open(holes[at + 1])} />
          </View>
          {scopes.length > 1 && <GlassSegments label="Whose shots" value={scope} onPress={showScope} style={[styles.segments, !glass && styles.plain]} items={scopes.map((s) => ({ id: s, text: SCOPES[s] }))} />}
          {!many && players.length > 1 && <GlassSegments label="Player" value={String(who)} onPress={(id) => { setPicked(Number(id)); still(); show("hole"); }} style={[styles.segments, !glass && styles.plain]}
            items={players.flatMap((p, i) => (has(p, hole) ? [{ id: String(i), text: p.name ?? `Player ${i + 1}` }] : []))} />}
        </View>

        {!failed && !listing && <View pointerEvents="box-none" style={[look.tools, { bottom: aboveBar }]}>
          <Round label={tilt ? "Switch to 2D view" : "Switch to 3D view"} onPress={() => setTilt(!tilt)}><Text style={look.roundText}>{tilt ? "2D" : "3D"}</Text></Round>
          <Round label={view === "green" ? "Show the whole hole" : "Zoom to the green"} on={view === "green"} disabled={playing} onPress={() => show(view === "green" ? "hole" : "green")}><FlagIcon /></Round>
        </View>}

        {message && !listing ? <View pointerEvents="none" style={[look.over, { bottom: aboveBar }]}><Text style={look.note} numberOfLines={3} accessibilityLiveRegion="polite">{message}</Text></View> : null}

        <View style={[look.bottom, { paddingBottom: insets.bottom + 12 }]} onLayout={(e) => { const { height } = e.nativeEvent.layout; setCover((c) => c.bottom === height ? c : { ...c, bottom: height }); }}>
          <View style={look.row}>
            <PanelButton primary label={playing ? "Stop" : "Play"} disabled={failed} onPress={many ? playCrowd : play} />
            <View style={look.side}><PanelButton label={many ? shotName(fly ?? shot) : "Shots"} onPress={() => setListing(true)} /></View>
          </View>
        </View>

        {listing && <>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setListing(false)} style={look.scrim} />
          <View style={[look.bottom, look.sheet, { maxHeight: "60%", paddingBottom: insets.bottom + 12 }]}>
            <ScrollView>
              {many ? [...Array.from({ length: count }, (_, i): CrowdPick => i), "all" as const].map((s) => <Pressable key={s} accessibilityRole="button" accessibilityState={{ selected: s === shot }}
                onPress={() => { setListing(false); showShot(s); }} style={({ pressed }) => [look.item, pressed && look.pressed]}><Text style={[look.itemText, s === shot && { color: colors.goldBright }]}>{shotName(s)}</Text></Pressable>)
                : lines.map((line, i) => <View key={line.key} style={[look.item, styles.line]} accessible accessibilityLabel={`Shot ${i + 1}: ${line.title}, ${line.detail}`}>
                  <Text style={look.itemText}>{i + 1}   {line.title}</Text><Text style={[look.itemText, line.penalty && styles.penalty]}>{line.detail}</Text></View>)}
            </ScrollView>
          </View>
        </>}
      </View>
    </Modal>
  );
}

/** Hole to hole, in the top bar. */
function Step({ label, text, disabled, onPress }: { label: string; text: string; disabled: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={4}
    style={({ pressed }) => [styles.step, (disabled || pressed) && styles.off]}><Text style={styles.stepText}>{text}</Text></Pressable>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  above: { position: "absolute", top: 0, left: 0, right: 0, gap: 8 },
  bar: { position: "relative" },
  segments: { marginHorizontal: gutter },
  // Phones without Liquid Glass: dark behind the words, or they get lost in the sky.
  plain: { backgroundColor: "rgba(15,42,30,0.92)" },
  step: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  stepText: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 32, color: colors.cream },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  penalty: { color: colors.lossOnDark },
  play: { minWidth: 140, height: 50, borderRadius: radius.control, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  playText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  failed: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  failedText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  off: { opacity: 0.4 },
});
