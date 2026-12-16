import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { matchLeader, scoreMark, type BoardData, type PageId } from "~/lib/boardPages.ts";
import { formatMatchStatus, formatMatchup, playBoxLines } from "~/lib/playBoxLook.ts";
import { colors, fonts } from "~/lib/theme.ts";
import { useReduceMotion } from "~/lib/motion.ts";
import { DAILY_HOLD_MS, DAILY_ROW_H, DAILY_VISIBLE_ROWS, dailyScroll, type DailyRow } from "@/lib/platform/dailyBoard";

/** Normal time each page stays up. */
export const PAGE_MS = 6000;
/** How long a page stays up: the Daily Leaderboard stays until its slow scroll is done (owner 2026-12-13). */
export function pageMs(id: PageId, data: BoardData): number {
  return id === "daily" ? dailyScroll(data.daily?.length ?? 0, PAGE_MS).totalMs : PAGE_MS;
}

/**
 * The pages on the course video board's screen (project_specs.md "Play box during a round", board design pass, owner
 * 2026-12-08). Each page fills the screen (about 236 × 128) in an LED look: bright text with a soft glow on black.
 */
export function BoardPage({ id, data }: { id: PageId; data: BoardData }) {
  const r = data.round;
  const lines = r ? playBoxLines(r) : null;
  switch (id) {
    case "round":
      return (
        <View style={styles.page}>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{lines?.big ?? "—"}</Text>
          <Text style={styles.detail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{lines?.detail ?? " "}</Text>
          {data.nine && <NineStrip nine={data.nine} />}
        </View>
      );
    case "match":
      return r?.match ? <MatchPage match={r.match} thru={r.point === "playing" ? r.thru : null} final={r.point === "final"} holes={data.matchHoles ?? null} colors={data.teamColors ?? null} /> : null;
    case "leaderboard": {
      const board = data.leaderboard;
      return (
        <View style={[styles.page, styles.list, styles.standings]}>
          <Text style={[styles.label, styles.standingsLabel]}>{board?.team ? "TEAM STANDINGS" : "LEADERBOARD"}</Text>
          {(board?.rows ?? []).slice(0, 3).map(row => (
            <View key={`${row.place}-${row.name}`} style={[styles.row, styles.standingsRow, row.me && styles.meRow]}>
              <Text style={styles.place}>{row.place}</Text>
              <Text style={[styles.name, row.me && styles.meText]} numberOfLines={1}>{row.me ? `${row.name} (You)` : row.name}</Text>
              <Text style={[styles.score, row.me && styles.meText]}>{row.score}</Text>
            </View>
          ))}
        </View>
      );
    }
    case "live":
      return (
        <View style={[styles.page, styles.list]}>
          <Text style={[styles.label, styles.liveLabel]}>LIVE NOW</Text>
          {(data.liveNow ?? []).slice(0, 3).map(row => (
            <View key={row.name} style={styles.row}>
              <Text style={styles.name} numberOfLines={1}>{row.name}</Text>
              <Text style={styles.score}>{row.score}</Text>
              <Text style={styles.thru}>{row.thru}</Text>
            </View>
          ))}
        </View>
      );
    case "teeoff":
      return (
        <View style={styles.page}>
          <Text style={styles.label}>UP NEXT</Text>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{lines?.big ?? "Ready"}</Text>
          <Text style={styles.detail} numberOfLines={1}>{data.teeOff?.countdown ?? lines?.detail ?? " "}</Text>
          {!!data.teeOff?.group.length && <Text style={styles.small} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{data.teeOff.group.join(" · ")}</Text>}
        </View>
      );
    case "attest":
      return (
        <View style={styles.page}>
          <Text style={[styles.big, styles.done]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{"✓ SUBMITTED"}</Text>
          <Text style={styles.detail} numberOfLines={1}>{lines?.detail ?? " "}</Text>
          {!!data.attest?.length && (
            <View style={styles.chips}>
              {data.attest.slice(0, 4).map(person => (
                <Text key={person.name} style={[styles.chip, person.done && styles.done]}>{person.done ? "✓ " : "• "}{person.name}</Text>
              ))}
            </View>
          )}
        </View>
      );
    case "final":
      return (
        <View style={styles.page}>
          <Text style={[styles.label, styles.finalLabel]}>FINAL</Text>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{lines?.big ?? " "}</Text>
          <Text style={styles.detail} numberOfLines={1}>{(lines?.detail ?? "").replace(/^FINAL( · )?/, "") || " "}</Text>
          {!!data.next && <Text style={styles.small} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Up next: {data.next}</Text>}
        </View>
      );
    case "last": {
      const last = data.idle?.lastRound;
      return (
        <View style={styles.page}>
          <Text style={styles.label}>LAST ROUND</Text>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{last?.score ?? " "}</Text>
          <Text style={styles.detail} numberOfLines={1}>{last ? `${courseDisplayName(last.course)} · ${last.when}` : " "}</Text>
        </View>
      );
    }
    case "daily":
      return <DailyPage rows={data.daily ?? []} />;
    case "upnext": {
      const next = data.idle?.upNext;
      return (
        <View style={styles.page}>
          <Text style={styles.label}>COMING UP</Text>
          <Text style={styles.mid} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{next?.name ?? " "}</Text>
          <Text style={styles.detail} numberOfLines={1}>{next?.when ?? " "}</Text>
        </View>
      );
    }
    case "stats": {
      const stats = data.idle?.stats;
      return (
        <View style={styles.page}>
          <Text style={styles.label}>YOUR STATS</Text>
          <View style={styles.statsRow}>
            {[["AVG", stats?.avg], ["HCP", stats?.hcp], ["ROUNDS", stats?.rounds]].map(([name, value]) => (
              <View key={name} style={styles.stat}><Text style={styles.statValue}>{value ?? "N/A"}</Text><Text style={styles.statName}>{name}</Text></View>
            ))}
          </View>
        </View>
      );
    }
    case "christmas":
      return (
        <View style={styles.page} accessible accessibilityLabel="Merry Christmas from Balata">
          <ChristmasLights />
          <Text style={styles.christmas} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>Merry Christmas</Text>
          <Text style={styles.label}>FROM BALATA</Text>
          <ChristmasLights offset />
        </View>
      );
    case "welcome":
      return (
        <View style={styles.page}>
          <Text style={styles.label}>WELCOME TO BALATA</Text>
          <Text style={styles.mid} numberOfLines={2}>Tap Play to start your first round</Text>
        </View>
      );
  }
}

/**
 * Daily Leaderboard (owner 2026-12-13): `POS  PLAYER  TOT  +/-`, today's rounds by me + friends. More rows than fit: holds
 * 5 s at the top, scrolls slowly to the bottom, holds 5 s (the board's page timer waits for it, see pageMs).
 */
function DailyPage({ rows }: { rows: DailyRow[] }) {
  const y = useRef(new Animated.Value(0)).current;
  const { distance, scrollMs } = dailyScroll(rows.length, PAGE_MS);
  useEffect(() => {
    y.setValue(0);
    if (!distance) return;
    const run = Animated.sequence([Animated.delay(DAILY_HOLD_MS), Animated.timing(y, { toValue: -distance, duration: scrollMs, easing: Easing.linear, useNativeDriver: true })]);
    run.start();
    return () => run.stop();
  }, [y, distance, scrollMs]);
  return (
    <View style={[styles.page, styles.list, styles.daily]} accessible accessibilityLabel={`Today's leaderboard. ${rows.map(r => `${r.place}, ${r.name}, ${r.total}, ${r.toPar}`).join(". ")}`}>
      <Text style={[styles.label, styles.dailyLabel]}>TODAY&apos;S LEADERBOARD</Text>
      <View style={[styles.row, styles.dailyHead]}>
        <Text style={[styles.headText, styles.dailyPos]}>POS</Text>
        <Text style={[styles.headText, { flex: 1 }]}>PLAYER</Text>
        <Text style={[styles.headText, styles.dailyNum]}>TOT</Text>
        <Text style={[styles.headText, styles.dailyNum]}>+/-</Text>
      </View>
      <View style={styles.dailyWindow}>
        <Animated.View style={{ transform: [{ translateY: y }] }}>
          {rows.map((row, i) => (
            <View key={`${i}-${row.name}`} style={[styles.row, styles.dailyRow, row.me && styles.meRow]}>
              <Text style={[styles.place, styles.dailyPos]}>{row.place}</Text>
              <Text style={[styles.name, styles.dailyText, row.me && styles.meText]} numberOfLines={1}>{row.name}</Text>
              <Text style={[styles.name, styles.dailyText, styles.dailyNum, row.me && styles.meText]}>{row.total}</Text>
              <Text style={[styles.score, styles.dailyText, styles.dailyNum]}>{row.toPar}</Text>
            </View>
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

const LIGHT_COLORS = ["#ff4d4d", "#4fd47a", colors.goldBright, "#ffffff"];

/** A string of LED holiday lights; every other bulb twinkles (held still with Reduce Motion on). */
function ChristmasLights({ offset = false }: { offset?: boolean }) {
  const reduceMotion = useReduceMotion();
  const glow = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) { glow.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 0.25, duration: 700, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [glow, reduceMotion]);
  return (
    <View style={styles.lights}>
      {Array.from({ length: 11 }, (_, i) => {
        const color = LIGHT_COLORS[(i + (offset ? 2 : 0)) % LIGHT_COLORS.length];
        const bulb = { backgroundColor: color, shadowColor: color };
        return (i + (offset ? 1 : 0)) % 2 === 0
          ? <Animated.View key={i} style={[styles.bulb, bulb, { opacity: glow }]} />
          : <View key={i} style={[styles.bulb, bulb]} />;
      })}
    </View>
  );
}

/** The current nine: hole numbers over my scores, marked like our scorecard (birdie circle, bogey square, …). */
function NineStrip({ nine }: { nine: NonNullable<BoardData["nine"]> }) {
  return (
    <View style={styles.nine}>
      {nine.map(h => {
        const mark = h.strokes === null ? null : scoreMark(h.strokes, h.par);
        return (
          <View key={h.hole} style={styles.cell}>
            <Text style={styles.cellHole}>{h.hole}</Text>
            <View style={[styles.cellScore, mark && MARKS[mark]]}>
              {mark === "eagle" || mark === "double" ? <View style={[styles.inner, mark === "eagle" ? styles.innerCircle : styles.innerSquare]}><Text style={styles.cellText}>{h.strokes}</Text></View>
                : <Text style={[styles.cellText, h.strokes === null && styles.cellEmpty]}>{h.strokes ?? "·"}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function MatchPage({ match, thru, final, holes, colors: team }: { match: NonNullable<NonNullable<BoardData["round"]>["match"]>; thru: number | null; final: boolean; holes: BoardData["matchHoles"]; colors: BoardData["teamColors"] }) {
  const us = team?.us ?? colors.goldBright;
  const them = team?.them ?? "#8fb4ff";
  const leader = matchLeader(match.up);
  const statusColor = leader === "us" ? us : leader === "them" ? them : "#ffffff";
  return (
    <View style={[styles.page, styles.matchPage]}>
      <View style={styles.matchTop}>
        <View style={styles.sides}>
          <View style={styles.side}><View style={[styles.bar, { backgroundColor: us }]} /><Text style={styles.sideName} numberOfLines={1}>{match.us.join(" & ")}</Text></View>
          <View style={styles.side}><View style={[styles.bar, { backgroundColor: them }]} /><Text style={styles.sideName} numberOfLines={1}>{match.them.join(" & ")}</Text></View>
        </View>
        <View style={styles.status}>
          <Text style={[styles.statusText, { color: statusColor, textShadowColor: statusColor }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{formatMatchStatus(match.up)}</Text>
          <Text style={styles.small}>{final ? "FINAL" : thru !== null ? `thru ${thru}` : " "}</Text>
        </View>
      </View>
      <View accessibilityLabel={`${formatMatchup(match)}, hole by hole`} style={styles.holes}>
        {Array.from({ length: 18 }, (_, i) => holes?.[i] ?? null).map((won, i) => (
          <View key={i} style={[styles.hole, won === "us" && { backgroundColor: us, borderColor: us }, won === "them" && { backgroundColor: them, borderColor: them }, won === "halved" && styles.halved]} />
        ))}
      </View>
    </View>
  );
}

const GLOW = { textShadowColor: "rgba(255,255,255,0.45)", textShadowRadius: 6 } as const;
const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, paddingHorizontal: 10 },
  label: { fontFamily: fonts.capsBold, fontSize: 10, letterSpacing: 2, color: colors.goldBright, textShadowColor: "rgba(241,231,168,0.6)", textShadowRadius: 5 },
  liveLabel: { color: "#ff4d4d", textShadowColor: "rgba(255,77,77,0.6)", textAlign: "center" },
  finalLabel: { color: colors.goldBright },
  big: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 40, color: "#ffffff", ...GLOW },
  mid: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 27, color: "#ffffff", textAlign: "center", ...GLOW },
  detail: { fontFamily: fonts.semibold, fontSize: 13, color: "#e8efe9", textShadowColor: "rgba(255,255,255,0.3)", textShadowRadius: 4 },
  small: { fontFamily: fonts.semibold, fontSize: 11, color: "#c9d3cc" },
  done: { color: "#9be7a5", textShadowColor: "rgba(155,231,165,0.5)" },
  // Lists (leaderboard, live now)
  list: { alignItems: "stretch", gap: 5, paddingHorizontal: 12 },
  standings: { gap: 0 },
  standingsLabel: { paddingBottom: 5, borderBottomWidth: 1, borderBottomColor: "#9b8752" },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 4, borderRadius: 3 },
  standingsRow: { minHeight: 24, borderRadius: 0, borderBottomWidth: 1, borderBottomColor: "#303a34" },
  meRow: { backgroundColor: "rgba(241,231,168,0.14)" },
  meText: { color: colors.goldBright },
  place: { width: 22, fontFamily: fonts.bold, fontSize: 13, color: "#c9d3cc" },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: "#ffffff" },
  score: { width: 38, textAlign: "right", fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  thru: { width: 50, textAlign: "right", fontFamily: fonts.semibold, fontSize: 12, color: "#c9d3cc" },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 10 },
  chip: { fontFamily: fonts.semibold, fontSize: 12, color: "#c9d3cc" },
  // Daily Leaderboard
  daily: { gap: 0, justifyContent: "flex-start", paddingTop: 6 },
  dailyLabel: { textAlign: "center", paddingBottom: 3 },
  dailyHead: { height: 13, borderBottomWidth: 1, borderBottomColor: "#9b8752", borderRadius: 0 },
  headText: { fontFamily: fonts.capsBold, fontSize: 8, letterSpacing: 1, color: "#c9d3cc" },
  dailyWindow: { height: DAILY_ROW_H * DAILY_VISIBLE_ROWS, overflow: "hidden" },
  dailyRow: { height: DAILY_ROW_H, borderRadius: 0, borderBottomWidth: 1, borderBottomColor: "#303a34" },
  dailyPos: { width: 26 },
  dailyNum: { width: 34, flex: 0, textAlign: "right" },
  dailyText: { fontSize: 13 },
  // Mini scorecard
  nine: { flexDirection: "row", gap: 2, marginTop: 4 },
  cell: { width: 22, alignItems: "center", gap: 1 },
  cellHole: { fontFamily: fonts.semibold, fontSize: 8, color: "#8a958e" },
  cellScore: { width: 19, height: 19, alignItems: "center", justifyContent: "center" },
  cellText: { fontFamily: fonts.bold, fontSize: 11, color: "#ffffff" },
  cellEmpty: { color: "#5d6862" },
  inner: { width: 14, height: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#ffffff" },
  innerCircle: { borderRadius: 7 },
  innerSquare: { borderRadius: 1 },
  // Christmas
  christmas: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, color: "#ff5a5a", textShadowColor: "rgba(255,77,77,0.7)", textShadowRadius: 10 },
  lights: { flexDirection: "row", gap: 13, marginVertical: 4 },
  bulb: { width: 6, height: 6, borderRadius: 3, shadowOpacity: 0.9, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  // Stats
  statsRow: { flexDirection: "row", alignSelf: "stretch", marginTop: 4 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontFamily: fonts.bold, fontSize: 24, color: "#ffffff", ...GLOW },
  statName: { fontFamily: fonts.capsBold, fontSize: 9, letterSpacing: 1.5, color: "#c9d3cc" },
  // Match
  matchPage: { alignItems: "stretch", gap: 8, paddingHorizontal: 12 },
  matchTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  sides: { flex: 1, gap: 6 },
  side: { flexDirection: "row", alignItems: "center", gap: 6 },
  bar: { width: 4, height: 16, borderRadius: 1 },
  sideName: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: "#ffffff" },
  status: { alignItems: "flex-end", minWidth: 84 },
  statusText: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 30, textShadowRadius: 8 },
  holes: { flexDirection: "row", justifyContent: "space-between" },
  hole: { width: 10, height: 10, borderRadius: 2, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  halved: { backgroundColor: "rgba(255,255,255,0.35)", borderColor: "rgba(255,255,255,0.35)" },
});

/** Scorecard marks: circle for birdie / eagle (eagle adds an inner circle), square for bogey / double+. */
const MARKS = StyleSheet.create({
  eagle: { borderWidth: 1, borderColor: "#ffffff", borderRadius: 10 },
  birdie: { borderWidth: 1, borderColor: "#ffffff", borderRadius: 10 },
  par: {},
  bogey: { borderWidth: 1, borderColor: "#ffffff", borderRadius: 1 },
  double: { borderWidth: 1, borderColor: "#ffffff", borderRadius: 1 },
});
