import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Polygon } from "react-native-svg";
import { boardHeader, boardPages, type BoardData, type PageId } from "~/lib/boardPages.ts";
import { BoardPage } from "~/components/play/BoardPages.tsx";
import { colors, fonts } from "~/lib/theme.ts";
import { NOON_SHADOW, type Shadow } from "~/lib/sun.ts";

const CENTER_W = 248;
const SCREEN_W = CENTER_W - 12;
const PAGE_MS = 6000;

/**
 * Course video board (project_specs.md "Play box during a round", board design pass, owner 2026-12-08): a tournament-style
 * scoreboard standing on the fairway. Header bar (round title or BALATA, plus a pulsing ● LIVE or gold FINAL), a wide black
 * screen whose pages wipe in left → right every 6 s (see BoardPages / boardPages.ts), blank sponsor panels left and right
 * (angled in for depth), an LED ticker crawling along the bottom banner, on a stand with a shadow on the grass. It rises
 * out of the grass when it first shows. `notice` (loading / error) replaces the pages. `pin` holds one page (simulator).
 * `screen` (a board video, BoardVideo.tsx) also replaces the pages while it's on; header + ticker stay. `sponsors` fill the
 * side panels (blank when missing). Always the same size.
 */
export function GrassLeaderboard({ data, pin = null, notice = null, screen = null, sponsors, far = 1, shadow = NOON_SHADOW, night = 0, still = false, onTickerPass }: { data: BoardData; pin?: PageId | null; notice?: ReactNode;
  /** Told each time the ticker line has crawled all the way off (to reshuffle the next pass). */
  onTickerPass?: () => void;
  /** A video playing on the screen (Maroon Masters board video). */
  screen?: ReactNode;
  /** What's on the left / right sponsor panels. */
  sponsors?: { left?: ReactNode; right?: ReactNode };
  /** Where the sun throws the board's shadow (sun.ts). */
  shadow?: Shadow;
  /** 0 day .. 1 night (sky.ts): the screen glows more as it gets dark. */
  night?: number;
  /** Keep the garland still when motion is reduced or the screen is hidden. */
  still?: boolean;
  /** Draw smaller (e.g. 0.8) so it looks farther down the hole; shrinks around its middle. */
  far?: number }) {
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(rise, { toValue: 1, friction: 7, tension: 55, useNativeDriver: true }).start();
  }, [rise]);
  const pages = boardPages(data);
  const header = boardHeader(data);
  const pinned = pin && pages.includes(pin) ? pin : null;
  const { current, previous, wipe } = usePages(pages, pinned);
  return (
    <Animated.View style={[styles.stand, { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }, { scale: far }] }]}>
      <View style={styles.row}>
        <SponsorPanel side="left">{sponsors?.left}</SponsorPanel>
        <View style={styles.center}>
          <LinearGradient colors={["#2a2e2c", "#151817"]} style={styles.header}>
            <Text style={styles.headerText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{header.title}</Text>
            {header.status && <View style={styles.status}><StatusLight status={header.status} /></View>}
          </LinearGradient>
          <View style={[styles.screen, night > 0.05 && { shadowColor: "#dff3ff", shadowOpacity: 0.55 * night, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, overflow: "visible" }]}>
            <View style={styles.screenClip}>
            {notice ? <View style={styles.notice}>{notice}</View> : screen ? <View style={StyleSheet.absoluteFill}>{screen}</View> : <>
              {previous && <View style={StyleSheet.absoluteFill}><BoardPage id={previous} data={data} /></View>}
              {/* Wipe: the new page is revealed left → right over the old one. */}
              <Animated.View style={[StyleSheet.absoluteFill, styles.clip, { transform: [{ translateX: wipe.interpolate({ inputRange: [0, 1], outputRange: [-SCREEN_W, 0] }) }] }]}>
                <Animated.View style={[styles.full, { transform: [{ translateX: wipe.interpolate({ inputRange: [0, 1], outputRange: [SCREEN_W, 0] }) }] }]}>
                  <BoardPage id={current} data={data} />
                </Animated.View>
              </Animated.View>
              {pages.length > 1 && <View style={styles.dots}>{pages.map(id => <View key={id} style={[styles.dot, id === current && styles.dotOn]} />)}</View>}
            </>}
            {/* Screen sheen: a faint lighter top, like a lit LED panel seen outdoors. */}
            <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0.07)", "rgba(255,255,255,0)"]} locations={[0, 0.5]} style={StyleSheet.absoluteFill} />
            </View>
          </View>
          <Ticker items={data.ticker ?? []} onPass={onTickerPass} />
        </View>
        <SponsorPanel side="right">{sponsors?.right}</SponsorPanel>
      </View>
      {/* The stand: two legs and a cross bar on the turf, and the board's shadow on the grass. */}
      <View style={styles.legs}><View style={styles.leg} /><View style={styles.leg} /></View>
      <View style={styles.crossBar} />
      <BoardGarland still={still} />
      {/* The sun decides it (owner 2026-12-08): it slides away from the sun and stretches when the sun is low; faint at night. */}
      <View style={[styles.shadow, { opacity: Math.min(1, shadow.opacity * 1.6), transform: [
        { translateX: shadow.dx * shadow.length * 30 }, { translateY: -shadow.away * shadow.length * 2 },
        { scaleX: 1 + Math.abs(shadow.dx) * shadow.length * 0.22 }, { scaleY: 1 + shadow.length * 0.5 },
      ] }]} />
    </Animated.View>
  );
}

/** A fixed top holds two independently springing ends, with their pivots at the corners. */
function BoardGarland({ still }: { still: boolean }) {
  const left = useRef(new Animated.Value(0)).current;
  const right = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) { left.setValue(0); right.setValue(0); return; }
    const sway = (value: Animated.Value, amount: number, delay: number) => Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.spring(value, { toValue: amount, stiffness: 3, damping: 5, mass: 2, useNativeDriver: true }),
      Animated.spring(value, { toValue: -amount * 0.55, stiffness: 3, damping: 5, mass: 2, useNativeDriver: true }),
      Animated.spring(value, { toValue: 0, stiffness: 3, damping: 5, mass: 2, useNativeDriver: true }),
    ]));
    const a = sway(left, 1, 2400), b = sway(right, -0.7, 4100);
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [left, right, still]);
  return <>
  <View pointerEvents="none" style={[styles.garland, styles.garlandBehind]}>
    <Animated.Image source={require("../../../assets/garland-left.png")} resizeMode="stretch" style={[styles.garlandEnd, styles.garlandLeft, { transform: [{ rotate: left.interpolate({ inputRange: [-1, 1], outputRange: ["-2deg", "2deg"] }) }] }]} />
    <Animated.Image source={require("../../../assets/garland-right.png")} resizeMode="stretch" style={[styles.garlandEnd, styles.garlandRight, { transform: [{ rotate: right.interpolate({ inputRange: [-1, 1], outputRange: ["-2deg", "2deg"] }) }] }]} />
  </View>
  <View pointerEvents="none" style={[styles.garland, styles.garlandFront]}>
    <Image source={require("../../../assets/garland-top.png")} resizeMode="stretch" style={styles.garlandTop} />
  </View>
  </>;
}

/** Draw the panel edges as vector paths instead of rotating a rasterized view. */
function SponsorPanel({ side, children }: { side: "left" | "right"; children?: ReactNode }) {
  const left = side === "left";
  return (
    <View style={[styles.side, left ? styles.leftSide : styles.rightSide]}>
      <Svg pointerEvents="none" width={50} height="100%" viewBox="0 0 50 176" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Polygon points={left ? "0.5,0.5 49.5,4 49.5,175.5 0.5,172" : "0.5,4 49.5,0.5 49.5,172 0.5,175.5"} fill={FRAME} stroke="#59605b" strokeWidth="1" />
        <Polygon points={left ? "4.5,5 45.5,8 45.5,171 4.5,168" : "4.5,8 45.5,5 45.5,168 4.5,171"} fill="#111413" stroke="#343a36" strokeWidth="1" />
      </Svg>
      <View style={styles.sponsor}>{children}</View>

    </View>
  );
}

/** Turns pages every 6 s (or holds `pin`), starting over when the set of pages changes; `wipe` runs 0 → 1 on each change. */
function usePages(pages: PageId[], pin: PageId | null) {
  const key = pages.join(",");
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<PageId | null>(null);
  const wipe = useRef(new Animated.Value(1)).current;
  const shown = useRef<PageId | null>(null);
  useEffect(() => { setIndex(0); }, [key]);
  useEffect(() => {
    if (pin || pages.length < 2) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % pages.length), PAGE_MS);
    return () => clearInterval(timer);
  }, [key, pin, pages.length]);
  const current = pin ?? pages[index % pages.length] ?? pages[0];
  // Before paint, so the new page never flashes in full before its wipe starts.
  useLayoutEffect(() => {
    if (shown.current === current) return;
    setPrevious(shown.current);
    shown.current = current;
    wipe.setValue(0);
    Animated.timing(wipe, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => setPrevious(null));
  }, [current, wipe]);
  return { current, previous, wipe };
}

/** ● LIVE pulses red while a round is live; FINAL is a steady gold. */
function StatusLight({ status }: { status: "live" | "final" }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (status !== "live") return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 0.3, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [status, pulse]);
  if (status === "final") return <Text style={[styles.statusText, styles.final]}>FINAL</Text>;
  return <View style={styles.liveRow}><Animated.View style={[styles.liveDot, { opacity: pulse }]} /><Text style={[styles.statusText, styles.live]}>LIVE</Text></View>;
}

/** Between ticker items: a wide gap, no dots or symbols (owner 2026-12-08). */
const TICKER_GAP = " ".repeat(14);

/**
 * The bottom banner's LED ticker: items crawl right → left, over and over. No items = a blank strip. `onPass` is told each
 * time the line has fully crawled off, so the board can hand it a freshly shuffled set for the next pass.
 */
function Ticker({ items, onPass }: { items: string[]; onPass?: () => void }) {
  const text = items.join(TICKER_GAP);
  const [width, setWidth] = useState(0);
  const [pass, setPass] = useState(0);
  const x = useRef(new Animated.Value(CENTER_W)).current;
  const passed = useRef(onPass);
  passed.current = onPass;
  useEffect(() => {
    if (!text || !width) return;
    x.setValue(CENTER_W);
    const run = Animated.timing(x, { toValue: -width, duration: ((CENTER_W + width) / 38) * 1000, easing: Easing.linear, useNativeDriver: true });
    run.start(({ finished }) => { if (!finished) return; passed.current?.(); setPass(p => p + 1); });
    return () => run.stop();
  }, [text, width, x, pass]);
  return (
    <View style={styles.banner}>
      {/* A wide track so the line is never squeezed to the banner's width. */}
      {!!text && <View style={styles.track}>
        <Animated.Text numberOfLines={1} onLayout={e => setWidth(e.nativeEvent.layout.width)} style={[styles.tickerText, { transform: [{ translateX: x }] }]}>{text}</Animated.Text>
      </View>}
    </View>
  );
}

const FRAME = "#1b1e1d";
const styles = StyleSheet.create({
  stand: { alignItems: "center" },
  garland: { position: "absolute", width: 346, height: 97, top: -16 },
  garlandBehind: { zIndex: 0 },
  garlandFront: { zIndex: 2 },
  garlandTop: { position: "absolute", width: 346, height: 33.2, top: 0 },
  garlandEnd: { position: "absolute", width: 41.8, height: 66.3, top: 30.3, transformOrigin: "top center" },
  garlandLeft: { left: -20 },
  garlandRight: { right: -20 },
  row: { flexDirection: "row", alignItems: "stretch", zIndex: 1 },
  side: { width: 50 },
  leftSide: { marginRight: -1 },
  rightSide: { marginLeft: -1 },
  sponsor: { flex: 1, marginHorizontal: 5, marginVertical: 5, overflow: "hidden" },
  sponsorLight: { position: "absolute", left: 5, right: 5, top: 9, bottom: 9 },
  center: { width: CENTER_W, backgroundColor: FRAME, borderWidth: 1, borderColor: "#59605b",
    shadowColor: "#000", shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  header: { height: 24, alignItems: "center", justifyContent: "center", paddingHorizontal: 58, borderBottomWidth: 1, borderBottomColor: "#525b54" },
  headerText: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1.5, color: "#f2f2ee" },
  status: { position: "absolute", right: 8, top: 0, bottom: 0, justifyContent: "center" },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#ff3b3b" },
  statusText: { fontFamily: fonts.capsBold, fontSize: 9, letterSpacing: 1.5 },
  live: { color: "#ff5a5a" },
  final: { color: colors.goldBright },
  screen: { height: 128, marginHorizontal: 5, backgroundColor: "#060807" },
  // The pages clip inside here, so the screen itself can glow at night (a glow needs an unclipped view).
  screenClip: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" },
  clip: { overflow: "hidden" },
  full: { width: SCREEN_W, flex: 1 },
  notice: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, gap: 6 },
  dots: { position: "absolute", bottom: 4, alignSelf: "center", flexDirection: "row", gap: 4 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.22)" },
  dotOn: { backgroundColor: "rgba(255,255,255,0.8)" },
  banner: { height: 18, marginTop: 4, backgroundColor: "#0b0d0c", borderTopWidth: 1, borderTopColor: "#525b54", overflow: "hidden", justifyContent: "center" },
  track: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4000, flexDirection: "row", alignItems: "center" },
  tickerText: { fontFamily: fonts.capsBold, fontSize: 10, letterSpacing: 1.2, color: "#ffb547", textShadowColor: "rgba(255,181,71,0.55)", textShadowRadius: 4 },
  legs: { width: 200, height: 16, flexDirection: "row", justifyContent: "space-between" },
  leg: { width: 6, height: 16, backgroundColor: "#101310" },
  crossBar: { width: 220, height: 4, marginTop: -6, backgroundColor: "#151915" },
  shadow: { width: 290, height: 10, marginTop: -4, borderRadius: 100, backgroundColor: "#000", zIndex: -1 },
});
