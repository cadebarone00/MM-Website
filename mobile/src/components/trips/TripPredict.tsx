import { useFocusEffect } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { Text } from "~/components/Text.tsx";
import { worseForMe } from "@/lib/platform/predictSelf";
import { PredictTicker, TICKER_HEIGHT, type TickerItem } from "./PredictTicker.tsx";
import { PredictLeaderboardSheet } from "./PredictLeaderboardSheet.tsx";
import * as SecureStore from "expo-secure-store";
import { dueItems, legNow, pickIdOf, poolOfPick, positionValue } from "@/lib/platform/predictPicks";
import { betDef, BETS, marketKey, marketRound, TEAM_SCORING_LABEL, toParText, type BetId, type Market, type SpreadLine, type PlayerLine, type TeamStrokesSetup, type TripMatch, type TripSetup } from "@/lib/platform/predictBets";
import { parseBook, type Book, type Position, type Trade } from "@/lib/platform/predictBook";
import { tripSetupFromPreview } from "@/lib/platform/predictFromPreview";
import { predictProfilesFromJson, type PredictProfiles } from "@/lib/platform/predictProfiles";
import { roundDay, teeMinutes } from "@/lib/platform/golfTab";
import { BOTTOM_THREE, bottomThreeKey, endsByLabel, headlineKeys, headToHeadKey, matchupWinPool, noKey, periodOf, poolByKey, poolsFor, rowLines, splitNoKey, statRound, yesNoPool, type Pool } from "@/lib/platform/predictPools";
import { LEG_MAX, LEG_MIN, legsConflict, namesIn, PARLAY_MAX_LEGS, PARLAY_MIN_LEGS, parlayPrice, type LegInfo } from "@/lib/platform/predictParlay";
import { buyShares, canBuy, pricedPool } from "@/lib/platform/predictMarket";
import { runPredictServer } from "@/lib/platform/predictRun";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STAT_LABELS, type StatKey } from "@/lib/platform/predictStats";
import type { CompetitionStructure } from "@/lib/platform/golfTripNavigation";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { loadingWallet, openWallet, walletTrade, type DeviceWallet, type WalletRequest, type WalletState } from "@/lib/platform/predictWalletClient";
import { apiRaw } from "~/lib/api.ts";
import { useTripSignal } from "~/lib/tripLive.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { GlassGlowBox } from "~/components/GlassGlowBox.tsx";
import { accentFor } from "~/lib/paperAccent.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { BallMarker } from "~/components/BallMarker.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { GlassSegments } from "./GlassSegments.tsx";
import { LineWheel } from "./LineWheel.tsx";
import { bestFirst, groupBets, openPeriod, periodLabel, periodTag, startsText, tagLabel, type BetGroup, type PeriodMarket, type PeriodScope } from "~/lib/predictPeriods.ts";
import { BIRDIES_BOX, boxesOf, familiesOf, familyWith } from "~/lib/predictFamilies.ts";
import type { HeadToHeadInfo, SheetExtra, SheetPeriod, TotalInfo } from "./PredictBetSheet.tsx";
import { moveLabel, notePrices, PredictBetSheet } from "./PredictBetSheet.tsx";
import { PredictHoleBets, type HolesMarket } from "./PredictHoleBets.tsx";
import { holeKeyParts } from "@/lib/platform/predictHoles";
import { PredictSlipsSheet, type Slip } from "./PredictSlipsSheet.tsx";
import type { PnlRow } from "@/lib/platform/predictLeaderboard";
import { PredictKeypadSheet } from "./PredictKeypadSheet.tsx";
import { PredictParlayBar, useParlayBarHeight } from "./PredictParlayBar.tsx";
import { PredictPlayerSheet } from "./PredictPlayerSheet.tsx";
import { PredictIntro } from "./PredictIntro.tsx";
import { usePredictMoney } from "~/lib/predictMoney.ts";
import { placeText } from "~/lib/predictPlace.ts";
import { showToast } from "~/components/Toast.tsx";

/**
 * Golf → Predict in the app (website GolfTripPredict, project_specs.md Golf Trips part 2d slice 2 + "Predict follows the
 * account"): a play-only prediction market in Balata Coins. Odds come from the same shared model and seed as the website
 * (the server's odds), so the numbers match. My wallet is saved on my account for this trip, so the website and the phone show
 * the same coins and picks; before the account table is installed it stays on this phone.
 */

/** Website GolfTripPredict colors: tan accent, green "up" / yes, red "down" / no. */
const TAN = defaultColors.avatarGold, UP = defaultColors.gainOnDark, DOWN = defaultColors.lossOnDark;
const white = (alpha: number) => `rgba(255,255,255,${alpha})`;
// Never "0%" / "100%" for something that can still happen (owner 2026-12-03): tiny chances read "<1%".
const pct = (p: number) => p > 0 && p < 0.005 ? "<1%" : p < 1 && p > 0.995 ? ">99%" : `${Math.round(p * 100)}%`;
/** What a winning contract multiplies your coins by: 1 ÷ price (29% → 3.4×). */
const times = (p: number) => p <= 0 ? "—" : `${(1 / p).toFixed(1)}×`; // always one decimal (owner 2026-12-04)
/** The ¢ / × switch on the Predict screen (owner 2026-12-04): every price in Predict shows as a percent or a multiplier. */
const PriceFormat = createContext<(p: number) => string>(pct);
/** true while something covers Predict (owner 2026-12-15: the slide-over menu): the ticker and parlay bar hide. */
export const PredictCovered = createContext(false);
const coins = (n: number) => Math.round(n).toLocaleString();

/** This phone's wallet, per trip: only used before the account table is installed (the app never had a device wallet to move). */
const deviceFor = (tripId: string): DeviceWallet => {
  const key = `golfTripPredictBook.${tripId.replace(/[^A-Za-z0-9_-]/g, "")}`;
  return {
    read: () => { try { return parseBook(JSON.parse(SecureStore.getItem(key) ?? "null")); } catch { return null; } },
    write: (book: Book) => { try { SecureStore.setItem(key, JSON.stringify(book)); } catch { /* too big for the keychain: kept for this visit */ } },
    moved: () => true,
    markMoved: () => {},
  };
};

/**
 * Everyone's real handicap + profile and every trip round's scores (owner 2026-12-02), from the server; refreshed each
 * minute. Null until loaded (or offline / a sample trip): the odds then use the page's numbers.
 */
/** How often an open Predict checks anyway, in case a live signal was missed (owner 2026-12-16: was every 20–60 seconds). */
const SAFETY_CHECK_MS = 5 * 60_000;
/**
 * Runs `load` when the server says the trip's odds ("odds") or bets ("market") changed, when the app comes back to the
 * front, and every 5 minutes as a safety net (owner 2026-12-16: phones get told instead of asking on a timer, to save
 * server time). Null trip = off.
 */
function useWhenChanged(tripId: string | null, on: { odds?: boolean; market?: boolean }, load: () => void) {
  const latest = useRef(load);
  latest.current = load;
  useTripSignal(on.odds ? tripId : null, "odds", () => latest.current());
  useTripSignal(on.market ? tripId : null, "market", () => latest.current());
  useEffect(() => {
    if (!tripId) return;
    const timer = setInterval(() => { if (AppState.currentState === "active") latest.current(); }, SAFETY_CHECK_MS);
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") latest.current(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [tripId]);
}

function usePredictProfiles(tripId: string, sample: boolean): { profiles: PredictProfiles | null; settled: boolean; loadedAt: number } {
  const [profiles, setProfiles] = useState<PredictProfiles | null>(null);
  const [loadedAt, setLoadedAt] = useState(() => Date.now()); // when the odds' data was last fetched (sent with trades)
  // Settled = the first load answered (or failed / took over 5s). The odds wait for it, so the phone works them out
  // once instead of twice in a row (owner 2026-12-02: Expo closed itself in Predict).
  const [settled, setSettled] = useState(sample);
  const reload = useRef<() => void>(() => undefined);
  useWhenChanged(sample ? null : tripId, { odds: true }, () => reload.current());
  useEffect(() => {
    if (sample) return;
    let live = true;
    const load = async () => {
      const { status, body } = await apiRaw<unknown>(`/api/golf-trips/${tripId}/predict-profiles`);
      const parsed = status === 200 ? predictProfilesFromJson(body) : null;
      if (!live) return;
      // Only a real change re-runs the odds (a fresh but identical reply keeps the same object).
      if (parsed) { setProfiles((old) => (old && JSON.stringify(old) === JSON.stringify(parsed) ? old : parsed)); setLoadedAt(Date.now()); }
      setSettled(true);
    };
    void load();
    reload.current = () => void load(); // new odds / a round saved (players' form), not every 30 seconds (owner 2026-12-16)
    const giveUp = setTimeout(() => { if (live) setSettled(true); }, 5_000);
    return () => { live = false; reload.current = () => undefined; clearTimeout(giveUp); };
  }, [tripId, sample]);
  return { profiles, settled, loadedAt };
}

/**
 * The trip's odds, worked out once after the screen has drawn (the simulation takes a moment), re-run only when their
 * inputs change: a new round or a live score from someone on the trip, or a profile change (owner 2026-12-07). The last
 * odds are kept in memory and saved on the phone per trip, so opening Predict again shows them at once without working
 * them out again.
 */
const oddsCache = new Map<string, Market[]>();
const oddsStore = (tripId: string) => `predict-odds:${tripId}`;
/** The scores and players' form behind a set of odds (from its inputs), to tell a real change from a layout difference. */
const scoresOf = (key: string) => { try { const setup = JSON.parse(key) as TripSetup; return JSON.stringify([setup.live ?? null, setup.players.map((p) => [p.id, p.handicapIndex, p.model ?? null])]); } catch { return key; } };
/** The server's odds snapshot (GET predict-odds). */
type OddsSnap = { stamp: string; markets: Market[]; computedAt: string };
/** How long Predict waits for the server's first answer before showing this phone's last saved odds, and how often it asks
 *  again while the server has none or can't be reached. (Newer odds come when the server says so: useWhenChanged.) */
const SNAP_FIRST_MS = 4_000, SNAP_RETRY_MS = 8_000;

/**
 * The odds on screen (owner 2026-12-08: "fastest, most reliable during a trip, most accurate"): the server's (worked out
 * once for everyone after every score), shown once on opening (no saved odds first), then downloaded again whenever the
 * server says it saved new ones (owner 2026-12-16). A real trip is never worked out on the phone (owner 2026-12-20: Predict
 * closed the app; a 16-player trip took 11 s and 160 MB on a fast Mac): with no answer it shows the last saved odds and
 * keeps asking. Only the sample trip, which isn't on the server, is worked out here.
 */
function useMarkets(tripId: string, match: GolfMatchPreview, structure: CompetitionStructure, profiles: PredictProfiles | null, settled: boolean, saved: Record<number, TripMatch[]> | null, sample: boolean, roundDays?: number[], teamStrokes: TeamStrokesSetup | null = null): { markets: Market[] | null; changedAt: { current: number } } {
  const setup = useMemo(() => settled ? tripSetupFromPreview(match, structure, {}, profiles, saved, roundDays ?? null, teamStrokes) : null, [match, structure, profiles, settled, saved, roundDays, teamStrokes]);
  const key = useMemo(() => setup ? JSON.stringify(setup) : "", [setup]);
  const [result, setResult] = useState<{ key: string; markets: Market[] } | null>(null);
  // When the odds' inputs last changed while Predict was open (a score, a round, a profile): the price reports that follow
  // count as real moves for Biggest Movers (owner 2026-12-07). The first odds after opening don't.
  const lastKey = useRef<string | null>(null);
  const changedAt = useRef(0);
  // The phone's saved odds for this trip (null = none / not read yet).
  const [stored, setStored] = useState<{ key: string; markets: Market[] } | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void AsyncStorage.getItem(oddsStore(tripId)).then((text) => {
      if (!live) return;
      const parsed = text ? JSON.parse(text) as { key: string; markets: Market[] } : null;
      setStored(parsed); // not shown on its own (owner 2026-12-08: open once with the newest odds, no switching a second later)
    }).catch(() => { if (live) setStored(null); });
    return () => { live = false; };
  }, [tripId]);
  // The server's odds: undefined = not answered yet, "none" = it has none yet, "error" = can't reach it.
  const [snap, setSnap] = useState<OddsSnap | "none" | "error" | undefined>(undefined);
  const reloadSnap = useRef<() => void>(() => undefined);
  useWhenChanged(sample ? null : tripId, { odds: true }, () => reloadSnap.current());
  useEffect(() => {
    if (sample) { setSnap("error"); return; } // the sample trip isn't on the server
    let live = true, have: string | null = null;
    const ask = async () => {
      const r = await apiRaw<{ same?: boolean; snapshot?: OddsSnap | null }>(`/api/golf-trips/${tripId}/predict-odds?bets=2${have ? `&have=${encodeURIComponent(have)}` : ""}`);
      if (!live || (r.status === 200 && r.body?.same)) return;
      const got = r.status === 200 && r.body && "snapshot" in r.body ? r.body.snapshot : undefined;
      if (got && Array.isArray(got.markets) && typeof got.stamp === "string") { have = got.computedAt; setSnap(got); return; }
      // No snapshot / no answer: keep one we already have (a dead spot on the course keeps the last odds).
      setSnap((now) => now && typeof now === "object" ? now : got === null ? "none" : "error");
    };
    void ask();
    reloadSnap.current = () => void ask();
    return () => { live = false; reloadSnap.current = () => undefined; };
  }, [tripId, sample]);
  // No odds from the server yet: ask again until it has them (opening Predict asks it to work them out).
  const waiting = !sample && (snap === "none" || snap === "error");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => { if (AppState.currentState === "active") reloadSnap.current(); }, SNAP_RETRY_MS);
    return () => clearInterval(timer);
  }, [waiting]);
  useEffect(() => {
    if (!key || stored === undefined) return;
    if (lastKey.current && lastKey.current !== key) changedAt.current = Date.now();
    // Opening Predict after scores came in (owner 2026-12-07: "rounds were entered" but Biggest Movers was empty): new scores
    // or rounds since this phone's saved odds count as a real change too. Only the scores and players are compared, so a
    // different app version's layout doesn't count.
    else if (!lastKey.current && stored && stored.key !== key && scoresOf(stored.key) !== scoresOf(key)) changedAt.current = Date.now();
    lastKey.current = key;
    const show = (markets: Market[]) => {
      oddsCache.clear(); oddsCache.set(key, markets); setResult({ key, markets });
      void AsyncStorage.setItem(oddsStore(tripId), JSON.stringify({ key, markets })).catch(() => { /* not saved: fetched again next time */ });
    };
    // The server's newest odds, always (a score it hasn't counted yet arrives with its next odds).
    if (snap && typeof snap === "object") { if (oddsCache.get(key) !== snap.markets) show(snap.markets); else setResult({ key, markets: snap.markets }); return; }
    // Already shown in this session for these inputs.
    const shown = oddsCache.get(key);
    if (shown) { setResult({ key, markets: shown }); return; }
    // Opening (owner 2026-12-08: "just open with the most recent odds"): wait a few seconds for the server's answer instead
    // of showing the last saved odds and switching a second later.
    if (snap === undefined) { const t = setTimeout(() => setSnap((now) => now === undefined ? "error" : now), SNAP_FIRST_MS); return () => clearTimeout(t); }
    if (!sample) { if (stored) setResult((now) => now ?? { key, markets: stored.markets }); return; }
    const timer = setTimeout(() => {
      try { show(runPredictServer(JSON.parse(key))); } catch { /* keep the last odds */ }
    }, 50);
    return () => clearTimeout(timer);
  }, [key, stored, snap, sample, tripId]);
  return { markets: result?.markets ?? null, changedAt };
}

/** My wallet for this trip (lib/platform/predictWalletClient.ts does the work). `device` must be the same object every render. */
function usePredictWallet(tripId: string | null, request: WalletRequest | null, device: DeviceWallet) {
  const [state, setState] = useState<WalletState>(loadingWallet);
  const [busy, setBusy] = useState(false);
  const reload = useRef<() => void>(() => undefined);
  // Reload the trip's Volume (coins bet) when someone bets (owner 2026-12-16: was
  // every minute). A failed reload keeps what's shown.
  useWhenChanged(request ? tripId : null, { market: true }, () => reload.current());
  useEffect(() => {
    let live = true;
    void openWallet(request, device).then((next) => { if (live) setState(next); });
    reload.current = request ? () => void openWallet(request, device).then((next) => {
      if (live && next.mode === "account" && !next.error) setState((now) => (now.version <= next.version ? next : now));
    }) : () => undefined;
    return () => { live = false; reload.current = () => undefined; };
  }, [tripId, request, device]);
  const trade = useCallback(async (next: Trade) => {
    setBusy(true);
    const result = await walletTrade(state, next, request, device);
    setState(result.state);
    setBusy(false);
    return result.ok;
  }, [state, request, device]);
  return { ...state, busy, trade };
}

/** The bets this trip shows (off ones left out), for the chart prices. */
const shownOf = (markets: Market[], off: string[]) => markets.filter((m) => !off.includes(m.bet));

/**
 * Chart prices (owner 2026-12-04): once a minute, the prices this phone shows for each bet's headline pools go to the trip's
 * 1-minute candles (only the ones that moved a tenth of a cent since last sent; the first send has them all), so the charts
 * follow live scores even when nobody bets.
 */
function useCandleTicks(tripId: string | null, markets: Market[], pools: Map<string, Pool>, changedAt: { current: number }) {
  const latest = useRef({ markets, pools });
  latest.current = { markets, pools };
  useEffect(() => {
    if (!tripId) return;
    const sent = new Map<string, number>();
    const send = () => {
      const { markets: list, pools: map } = latest.current;
      // Real moves are recorded by the server now (lib/platform/predictOddsServer.ts); a phone's report is just a chart price.
      const real = false && Date.now() - changedAt.current < 90_000;
      // Only prices that moved (a tenth of a cent) since this phone last sent them (1-minute candles: quiet minutes carry the last
      // price forward on the chart, so nothing needs re-sending).
      const ticks = list.flatMap(headlineKeys).flatMap((key) => {
        const pool = map.get(key);
        return pool ? pool.chances.flatMap((price, outcome) => {
          const id = `${key}#${outcome}`, before = sent.get(id);
          // A tenth of a cent counts (owner 2026-12-04).
          if (before !== undefined && Math.abs(before - price) < 0.001) return [];
          sent.set(id, price);
          return [{ key, outcome, price: Math.round(price * 10000) / 10000, ...(real ? { real: true } : {}) }];
        }) : [];
      }).slice(0, 400);
      if (ticks.length) void apiRaw(`/api/golf-trips/${tripId}/predict-candles`, { method: "POST", body: { ticks } });
    };
    const first = setTimeout(send, 3000), timer = setInterval(send, 60_000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [tripId, changedAt]);
}

/** A bet title without its leading "Round 2" / "Trip". */
const afterScope = (title: string) => title.replace(/^(Round \d+|Session \d+|Day \d+|Trip) /, "");
const isBottomThree = (pool: Pool) => pool.key.startsWith("bottomThree");
/** A chart chip's short label: the line, the player or the side, from the pool. */
function chartLabel(market: Market, pool: Pool, fallback: string): string {
  switch (market.kind) {
    case "playerLines": return pool.outcomes[0].split(" over ")[0];
    case "statLines": return `${pool.outcomes[0].split(" over ")[0]} ${afterScope(pool.title)}`;
    case "playerYesNo": return pool.title.slice((isBottomThree(pool) ? BOTTOM_THREE : betDef(market.bet).title).length).trim() || fallback;
    case "matches": return afterScope(pool.title) || fallback;
    case "ladder": return pool.title.split(": ").pop() ?? fallback;
    case "spread": return pool.outcomes[0];
    case "twoSided": return pool.key.endsWith(":most") ? "Most" : "Fewest";
    default: return fallback;
  }
}

/** The two sides of a match as its page and box name them: its players on the rows, a pair's team name in the bet's words. */
function matchSides(m: TripMatchBet): { rows: [string, string]; words: [string, string]; teams: [0 | 1, 0 | 1] } {
  const of = (i: 0 | 1) => m.sides?.[i], row = (i: 0 | 1) => of(i)?.players.join(" & ") || (i ? m.right : m.left);
  const word = (i: 0 | 1) => { const s = of(i); return s && s.players.length > 1 ? s.teamName : row(i); };
  return { rows: [row(0), row(1)], words: [word(0), word(1)], teams: [of(0)?.team ?? 0, of(1)?.team ?? 1] };
}
type TripMatchBet = Extract<Market, { kind: "matches" }>["matches"][number];
/**
 * One match's pick page, laid out like Team Winner's without Points (owner 2026-12-29): the winner on the chart, the table
 * and Spread (always match play: holes), then Ends By and Team Score as rows that open.
 */
function matchPage(market: Extract<Market, { kind: "matches" }>, at: number, pools: Map<string, Pool>): BetPage {
  const m = market.matches[at], base = `${marketKey(market)}:${market.round}:${at}`, winner = pools.get(base), { rows, words } = matchSides(m);
  const spreads = (m.margins ?? []).map((l) => l.spread).filter((sp) => pools.has(`${base}:m${sp}`));
  const h2h: HeadToHeadInfo = { spreadKey: `${base}:m`, spreads, defaultSpread: spreads.includes(m.defaultMargin ?? NaN) ? m.defaultMargin! : spreads[0] ?? 0.5, teams: words, rows, rowTitle: "Side", unit: "holes" };
  const after: SheetExtra[] = [];
  const ends = ([0, 1] as const).flatMap((side) => {
    const lines = (m.endsBy?.[side] ?? []).filter((l) => pools.has(`${base}:e${side}:${l.line}`));
    if (!lines.length) return [];
    const start = lines.reduce((b, l) => (Math.abs(l.chance - 0.5) < Math.abs(b.chance - 0.5) ? l : b)).line;
    return [{ name: words[side], start, lines: lines.map((l) => ({ line: l.line, key: `${base}:e${side}:${l.line}`, text: endsByLabel(l.line) })) }];
  });
  if (ends.length) after.push({ kind: "total", info: { title: "Ends By", word: "ends it by hole", noun: "", rows: ends } });
  const scores = (m.teams ?? []).map((t, side) => ({ name: words[side], start: t.line, lines: t.lines.map((l) => ({ line: l.line, key: `${base}:t${side}:${l.line}` })).filter((l) => pools.has(l.key)) })).filter((r) => r.lines.length > 0);
  if (scores.length) after.push({ kind: "total", info: { title: m.format === "stableford" ? "Team Points" : "Team Score", noun: "", rows: scores } });
  return { title: `Match ${at + 1}`, items: winner ? [{ label: `Match ${at + 1}`, pool: winner }] : [], h2h, after };
}

type H2hMarket = Extract<Market, { kind: "headToHead" }>;
type H2hScope = "today" | "day" | "trip";
/**
 * Where two players' winner bet is bought (always stroke play): [A, Tie, B]. Odds saved before the Tie bet have only the
 * spreads: each player's half-stroke line is the same bet (win outright), with no Tie.
 */
function matchupMoney(market: H2hMarket, scope: H2hScope, pair: H2hMarket["pairs"][number], pools: Map<string, Pool>): { chart: Pool; a?: { key: string; outcome: number }; tie?: { key: string; outcome: number }; b?: { key: string; outcome: number }; old: boolean } | null {
  const win = matchupWinPool(market, scope, pair);
  if (win) { const now = pools.get(win.key) ?? win; return { chart: now, a: { key: win.key, outcome: 0 }, tie: { key: win.key, outcome: 1 }, b: { key: win.key, outcome: 2 }, old: false }; }
  const aKey = headToHeadKey(market, scope, pair, -0.5), bKey = headToHeadKey(market, scope, pair, 0.5), chart = pools.get(aKey) ?? pools.get(bKey);
  return chart ? { chart, a: { key: aKey, outcome: 0 }, b: { key: bKey, outcome: 1 }, old: true } : null;
}

/** What a bet's pick page shows: its name, the pools it can chart, and Team Head to Head's table info. */
type BetPage = { title: string; items: { label: string; pool: Pool }[]; h2h?: HeadToHeadInfo; after?: SheetExtra[] };
/**
 * A bet's pick page, from the bet alone (owner 2026-12-24: the page also opens days and rounds whose card isn't on screen).
 * `matchAt`: one match of a match bet. `spread`: Team Winner's spread bet. A player Head To Head card passes its own pool.
 */
function betPageOf(market: Market, pools: Map<string, Pool>, opts: { spread?: Market; matchAt?: number; title?: string; /** A stat lines bet: only these stats (the rest have their own boxes). */ onlyStats?: StatKey[] } = {}): BetPage {
  const def = betDef(market.bet), bet = marketKey(market);
  const spreadMarket = market.kind === "spread" ? market : opts.spread?.kind === "spread" ? opts.spread : null;
  const hasSpread = !!spreadMarket && spreadMarket.lines.length > 0;
  const one = market.kind === "matches" && opts.matchAt !== undefined ? market.matches[opts.matchAt] : undefined;
  // Team Winner with its spread: its pick page has the Team table, Spread and Points boxes (owner 2026-12-22, then named
  // "Team Head to Head"; owner 2026-12-24: "name this one Team Winner again").
  const headToHead = market.bet === "teamWinner" && market.kind === "outcomes" && hasSpread;
  const title = headToHead ? (market.pointsTotal !== undefined ? "Team Winner & Points" : "Team Winner") : hasSpread && market.kind === "outcomes" ? `${opts.title ?? BOX_TITLE[market.bet] ?? def.title} & Spread` : opts.title ?? BOX_TITLE[market.bet] ?? (market.kind === "statLines" && opts.onlyStats?.length ? opts.onlyStats.map((k) => STAT_LABELS[k]).join(" & ") : def.title);
  // What its bet page needs for the Kalshi-style table, the Spread box and the Points box.
  const h2h: HeadToHeadInfo | undefined = headToHead && spreadMarket && market.kind === "outcomes" ? { spreadKey: `${marketKey(spreadMarket)}:`, spreads: spreadMarket.lines.map((l) => l.spread),
    defaultSpread: spreadMarket.defaultSpread, teams: spreadMarket.teams, total: market.pointsTotal, projectedA: market.expected?.[0] } : undefined;
  if (one && market.kind === "matches") return matchPage(market, opts.matchAt!, pools);
  const oneBase = one && market.kind === "matches" ? `${bet}:${market.round}:${opts.matchAt}` : null;
  const items = market.kind === "headToHead" ? []
    : headlineKeys(market).filter((key) => (!oneBase || key === oneBase || key.startsWith(`${oneBase}:`)) && (market.kind !== "statLines" || !opts.onlyStats || opts.onlyStats.some((k) => key.includes(`:${k}:`)))).flatMap((key) => { const pool = pools.get(key); return pool ? [{ label: chartLabel(market, pool, def.title), pool }] : []; });
  return { title, items, h2h };
}

/** Each tab's sections, in order, with their bets (owner 2026-12-07). */
// Predict's layout (owner 2026-12-08): Team · Individual · Props, then Whole Trip · Day · Round; cards under small headings.
type Group = "Team" | "Individual" | "Props";
/** A bet with what the period rules read (lib/predictPeriods.ts). */
type Grouped = PeriodMarket & { m: Market };
/** The pick page that's open: its bet, and (when the bet has more than one period) its group and the period to open on. */
type OpenedBet = { /** Kept while switching between a shared box's bets, so the page stays open. */ sheetKey?: string; /** The two players of a Head To Head. */ matchup?: [string, string]; /** A match's Ends By and Team Score. */ after?: SheetExtra[]; title: string; category?: string; when?: string; h2h?: HeadToHeadInfo; items: { label: string; pool: Pool }[]; focus?: { key: string; outcome: number };
  /** The bet's group (its bet id) and the period it opens on. */ group?: string; at?: { scope: PeriodScope; n: number };
  /** Opened from a player's total on the box (Birdies & Doubles): that line on the chart, its Total row open. */ openTotal?: string;
  /** Opened from its own card: that period shows exactly what the card had picked (Gross / Net, Highest / Lowest). */ own?: boolean };
// Points Earned (the most-points bet) sits under Individual (owner 2026-12-24); its Fewest side is back on the same box (owner 2026-12-29).
const TEAM_BETS = new Set<BetId>(["teamWinner", "teamSpread", "matchMargin", "todayMatches"]);
/** Bets no longer offered as their own box. Bets already placed on them still show on Slips and still pay out. */
// Owner 2026-12-24 clean-up: Total To Par and Total To Par Line (highest / lowest) say the same as each player's score, so they go too.
const RETIRED_BETS = new Set<BetId>(["lowTotal", "highTotalPlayer", "lowTotalLine", "highTotal"]);
/**
 * Bets with no box of their own because they live inside Individual Finish (owner 2026-12-24): Last Place is its Last
 * side; Winning Margin, Top 3 Finish and Bottom 3 Finish are parts of its pick page.
 */
const NO_BOX = new Set<BetId>(["lastPlace", "winMargin", "topThree", "groupBirdies", "groupDoubles"]);
/** Everyone's total for the trip (owner 2026-12-30), a row on its most / fewest bet's page. */
const GROUP_TOTAL: Partial<Record<BetId, { bet: BetId; title: string; noun: string }>> = { birdies: { bet: "groupBirdies", title: "Everyone's Birdies Or Better", noun: "birdies or better" }, doubles: { bet: "groupDoubles", title: "Everyone's Doubles Or Worse", noun: "doubles or worse" } };
/**
 * Bets that are one box with another (owner 2026-12-24). Individual Finish: the trip's (and a two-round day's) winner /
 * last, and each round's (Low Round / High Round are a round's winner and last). Total Scores: each player's score line
 * for the trip and for each round or day.
 */
const GROUP_AS: Partial<Record<BetId, BetId>> = { lowRoundToday: "individualWinner", roundScore: "tripScore", roundStats: "tripStats" };
/**
 * A most / fewest bet and the bets that hold each player's own line for the same stat (owner 2026-12-24): one pick page
 * for both: "Total Birdies" (each player's line), then "Most and Fewest", for the trip, each day and each round.
 */
const TOTAL_OF: Partial<Record<BetId, { lines: BetId[]; stat?: StatKey; title: string; noun: string }>> = {
  birdies: { lines: ["roundBirdies"], title: "Total Birdies Or Better", noun: "birdies or better" },
  doubles: { lines: ["roundDoubles"], title: "Total Doubles Or Worse", noun: "doubles or worse" },
  greensLeader: { lines: ["tripStats", "roundStats"], stat: "gir", title: "Total Greens", noun: "greens" },
  fairwaysLeader: { lines: ["tripStats", "roundStats"], stat: "fairways", title: "Total Fairways", noun: "fairways" },
  puttsLeader: { lines: ["tripStats", "roundStats"], stat: "putts", title: "Total Putts", noun: "putts" },
};
/** Each stat's most / fewest bet. A stat with one has its own box (its lines are that box's Total part). */
const STAT_LEADER: Partial<Record<StatKey, BetId>> = { gir: "greensLeader", fairways: "fairwaysLeader", putts: "puttsLeader" };
/** Line bets that are now part of their most / fewest bet's page: no box of their own while that bet is showing. */
const FOLDED_INTO: Partial<Record<BetId, BetId>> = { roundBirdies: "birdies", roundDoubles: "doubles", playerPoints: "topPointEarner" };
/** A box's name when it isn't the bet's own. */
const BOX_TITLE: Partial<Record<BetId, string>> = { topPointEarner: "Points Earned", playerPoints: "Player Points", tripScore: "Total Scores", roundScore: "Total Scores", individualWinner: "Individual Finish", lowRoundToday: "Individual Finish" };
// Front 9, Back 9 and Round Of The Trip are props (owner 2026-12-24).
const PROP_BETS = new Set<BetId>(["holeBets", "birdies", "doubles", "groupBirdies", "groupDoubles", "holeInOne", "tripStats", "roundBirdies", "roundDoubles", "roundStats", "greensLeader", "fairwaysLeader", "puttsLeader", "frontNine", "backNine", "lowRound", "highRound"]);
/**
 * Every leader bet with its worst side on one card (owner 2026-12-15): the best bet, its worst bet, and the switch's words.
 * A worst bet only shows on its own card when its best bet is off.
 */
// The card's own name (owner 2026-12-15: "Point Earner", not "Highest Point Earner"), then the switch's words.
const WORST_OF: Partial<Record<BetId, [BetId, string, string, string]>> = {
  individualWinner: ["lastPlace", "Winner", "Last", "Individual Finish"],
  topPointEarner: ["bottomPointEarner", "Most", "Fewest", "Points Earned"],
  lowRound: ["highRound", "Lowest", "Highest", "Round Of The Trip"],
  // A round's winner and last (owner 2026-12-24: part of Individual Finish, not a "Round Score" box).
  lowRoundToday: ["highRoundToday", "Winner", "Last", "Individual Finish"],
};
const BEST_OF = new Map(Object.entries(WORST_OF).map(([best, w]) => [w![0], best as BetId]));
const groupOf = (bet: BetId): Group => TEAM_BETS.has(bet) ? "Team" : PROP_BETS.has(bet) ? "Props" : "Individual";
/** A bet's group for the top of its bet page (owner 2026-12-22): "Day 2 Team", "Round 3 Individual", "Trip Props". */
const categoryOf = (m?: Market) => (m ? `${periodOf(m)} ${groupOf(m.bet)}` : undefined);
// One list per group for every filter (owner 2026-12-08: every bet for the Trip, the Day and the Session); a bet that
// doesn't exist for the filter drops out.
const LAYOUT: Record<Group, [string, BetId[]][]> = {
  Team: [["Who Wins", ["teamWinner"]], ["Matches", ["todayMatches"]], ["Margins", ["matchMargin"]]],
  // Worst sides sit right after their best bet (they only show alone when the best one is off).
  // Owner 2026-12-24: Individual Finish (winner / last, with Winning Margin and Top 3 Finish inside), Points Earned, Total
  // Scores (each player's score for the trip, day and round), Head To Head.
  Individual: [["Who Wins", ["individualWinner"]], ["Points", ["topPointEarner", "playerPoints"]], ["Scores", ["tripScore"]], ["Head To Head", ["headToHead"]]],
  Props: [["Birdies & Doubles", ["birdies", "doubles", "roundBirdies", "roundDoubles"]], ["Stats", ["greensLeader", "fairwaysLeader", "puttsLeader", "tripStats", "roundStats"]],
    ["Nines", ["frontNine", "backNine"]], ["Rounds Of The Trip", ["lowRound", "highRound"]], ["Aces", ["holeInOne"]]],
};
/** Same bet scope (trip / a day / a session / a round): for a card's Gross | Net version and Team Winner's spread. */
const sameScope = (a: Market, b: Market) => JSON.stringify(a.span ?? null) === JSON.stringify(b.span ?? null) && marketRound(a) === marketRound(b);

/** Where the phone keeps the % / × choice. */


/** Biggest Movers (owner 2026-12-07): the trip's biggest price moves in the last hour, refreshed when odds or bets change. */
function useMovers(tripId: string | null): { key: string; outcome: number; from: number; to: number; spark?: number[] }[] {
  const [movers, setMovers] = useState<{ key: string; outcome: number; from: number; to: number; spark?: number[] }[]>([]);
  const reload = useRef<() => void>(() => undefined);
  useWhenChanged(tripId, { odds: true, market: true }, () => reload.current());
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    const load = () => void apiRaw<{ movers?: unknown }>(`/api/golf-trips/${tripId}/predict-candles?movers=1`).then(({ status, body }) => {
      if (!live || status !== 200 || !Array.isArray(body?.movers)) return;
      setMovers(body.movers.filter((m): m is { key: string; outcome: number; from: number; to: number } => !!m && typeof m.key === "string" && Number.isInteger(m.outcome) && typeof m.from === "number" && typeof m.to === "number"));
    });
    load();
    reload.current = load;
    return () => { live = false; reload.current = () => undefined; };
  }, [tripId]);
  return movers;
}

/** Short bet names for the Biggest Movers cards (owner 2026-12-07: the full names didn't fit; card size stays). */
const SHORT_BET: Record<BetId, string> = {
  teamWinner: "Team Win", teamSpread: "Team Spread", individualWinner: "Winner", winMargin: "Win Margin", topThree: "Top 3",
  lastPlace: "Last Place", headToHead: "H2H", topPointEarner: "Points Earned", bottomPointEarner: "Fewest Points", playerPoints: "Points", holeBets: "Hole Bets",
  lowTotal: "Low Total", lowRound: "Low Round", lowTotalLine: "Low Total", highTotal: "High Total", highRound: "High Round", tripScore: "Trip Score",
  birdies: "Birdies+", doubles: "Doubles+", groupBirdies: "Group Birdies+", groupDoubles: "Group Doubles+", holeInOne: "Ace", matchMargin: "Match Margin", tripStats: "Trip Stats",
  todayMatches: "Match", roundBirdies: "Birdies+", roundDoubles: "Doubles+", lowRoundToday: "Low Round", frontNine: "Front 9",
  backNine: "Back 9", roundScore: "Score", roundStats: "Stats",
  highTotalPlayer: "High Total", highRoundToday: "High Round", greensLeader: "Greens", fairwaysLeader: "Fairways", puttsLeader: "Putts",
};
const cap = (w: string) => w ? w[0].toUpperCase() + w.slice(1) : w;
/**
 * A Biggest Movers card's words (owner 2026-12-07, idea 1): the short bet name (with "R2" for a round's bet), then the pick
 * on two lines — who, then what ("Over 72.5", "+1.5", "Most", "Yes"…).
 */
function moverWords(market: Market, pool: Pool, outcome: number): { bet: string; who: string; what: string } {
  // A Head To Head trip line has no round (its card's round is for its round lines).
  const r = market.kind === "headToHead" && (pool.key.includes(":trip:") || /:day\d+:/.test(pool.key)) ? null : market.kind === "headToHead" ? (market.scoreRound ?? market.round) : marketRound(market);
  // "R2" for a round, "D2" for a day (owner 2026-12-08).
  const prefix = market.span ? `${market.span.kind === "day" ? "D" : "R"}${market.span.kind === "day" ? market.span.n : market.span.n + 1} `
    : market.kind === "headToHead" && /:day\d+:/.test(pool.key) ? `D${market.day ?? ""} ` : r === null ? "" : `R${r + 1} `;
  const bet = `${prefix}${SHORT_BET[market.bet]}${market.variant === "net" ? " Net" : ""}`;
  const pick = pool.outcomes[outcome] ?? "";
  const overUnder = pick.match(/^(.*) (over|under) (.+)$/);
  if (overUnder) return { bet, who: overUnder[1], what: `${cap(overUnder[2])} ${overUnder[3]}` };
  switch (market.kind) {
    case "twoSided": return { bet, who: pick, what: pool.key.endsWith(":most") ? "Most" : "Fewest" };
    case "ladder": return { bet, who: pool.title.split(": ").pop() ?? pick, what: pick };
    case "playerYesNo": return isBottomThree(pool) ? { bet: `${prefix}Bottom 3`, who: pool.title.slice(BOTTOM_THREE.length).trim(), what: pick } : { bet, who: pool.title.slice(betDef(market.bet).title.length).trim(), what: pick };
    case "yesNo": return { bet, who: betDef(market.bet).title, what: pick };
    case "spread": case "headToHead": case "matches": {
      const m = pick.match(/^(.*) ([+-]\d+(\.\d+)?)$/);
      if (m) return { bet, who: m[1], what: market.kind === "headToHead" ? `${m[2]} strokes` : market.kind === "matches" ? `${m[2]} holes` : m[2] };
      return { bet, who: pick, what: market.kind === "matches" ? (pick === "Halved" ? "Match" : "To win") : "" };
    }
    default: return { bet, who: pick, what: market.kind === "outcomes" ? "To win" : "" };
  }
}

/** A price in the Predict screen's format (% or ×). */
function PriceText({ p, style }: { p: number; style: object }) {
  const fmt = useContext(PriceFormat);
  return <Text style={style}>{fmt(p)}</Text>;
}

/** `me`: my trip name (the sides where I'd do worse are locked). `openBet`: open this bet's page (a tapped notification). */
/** `roundDays`: each round's golf day (round index → day number), for Day / Round. */
export function TripPredict({ tripId, tripName, match, structure, off, sample = false, saved = null, me = null, openBet = null, roundDays, roundStarts, teamStrokes = null, teamColors }: { /** Each team's color, for a match's chart lines. */ teamColors?: [string, string];
  /** Each round's date ("YYYY-MM-DD" or "") and first tee time ("8:00 AM" or ""), Round 1 first: the date on a bet page. */
  roundStarts?: { date: string; tee: string }[]; tripId: string; /** The trip's name: a whole-trip bet's line on the bet screen. */ tripName?: string; match: GolfMatchPreview; structure: CompetitionStructure; off: string[]; sample?: boolean; saved?: Record<number, TripMatch[]> | null; me?: string | null; openBet?: { key: string; outcome: number } | null; roundDays?: number[];
  /** Team wins by strokes (owner 2026-12-10). */ teamStrokes?: TeamStrokesSetup | null }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { profiles, settled, loadedAt } = usePredictProfiles(tripId, sample);
  const { markets: ready, changedAt } = useMarkets(tripId, match, structure, profiles, settled, saved, sample, roundDays, teamStrokes);
  const loading = ready === null;
  const markets = useMemo(() => ready ?? [], [ready]);
  const shown = markets.filter((m) => !off.includes(m.bet));
  // The model's chances (sent with every trade), and the prices shown everywhere: the same chances, kept between 1% and
  // 99%. Bets don't move them (owner 2026-12-29, predictMarket.ts).
  const models = useMemo(() => new Map(markets.flatMap(poolsFor).map((p) => [p.key, p])), [markets]);
  const device = useMemo(() => deviceFor(tripId), [tripId]);
  // A sample trip (Building blocks) has no server wallet: its coins stay on this phone.
  const request = useMemo<WalletRequest | null>(() => sample ? null : (method, body) => apiRaw<unknown>(`/api/golf-trips/${tripId}/predict-book?picks=1`, { method, body }), [tripId, sample]);
  const wallet = usePredictWallet(tripId, request, device);
  const book = wallet.book;
  const placeKey = sample || wallet.mode === "loading" ? null : `${book.positions.length}:${Math.round(book.balance)}`;
  const pools = useMemo(() => new Map([...models].map(([key, p]) => [key, pricedPool(p)])), [models]);
  const tradeOf = (key: string) => poolByKey(models, key)?.chances; // the model's chances for a trade (Yes / No pools too)
  // The live candle's opening price: fully loaded prices only, and only the bets the charts show (each bet's headline lines),
  // not every line on every arrow, so the phone's memory stays small (owner 2026-12-07: a crash while the odds loaded).
  const headline = useMemo(() => [...new Set(markets.flatMap(headlineKeys))], [markets]);
  useEffect(() => { if (!loading && wallet.mode !== "loading") notePrices(headline.flatMap((k) => { const p = pools.get(k); return p ? [p] : []; })); }, [pools, headline, loading, wallet.mode]);
  const [slips, setSlips] = useState(false);
  // My place on the Predict leaderboard, beside the word (owner 2026-12-24). Asked for when Predict opens, after each bet
  // of mine (my coins or slips changed) and when the leaderboard is closed; never on a timer.
  const [myPlace, setMyPlace] = useState<string | null>(null);
  const [board, setBoard] = useState(false);
  useEffect(() => {
    if (placeKey === null || board) return;
    let live = true;
    void apiRaw<{ rows?: { place: number; me: boolean }[] }>(`/api/golf-trips/${tripId}/predict-leaderboard`).then((r) => {
      if (live && r.status === 200 && Array.isArray(r.body?.rows)) setMyPlace(placeText(r.body.rows));
    });
    return () => { live = false; };
  }, [tripId, placeKey, board]);
  // Someone's slips from the leaderboard (owner 2026-12-08: "click on a name … pull up that person's bet slip"), view only.
  const [viewing, setViewing] = useState<{ name: string; positions: Position[]; stats?: PnlRow } | null>(null);
  // % or × (owner 2026-12-08): the last choice is kept on the phone and used next time, on every trip.
  // Shared by the whole app and kept until switched back, even after logging out (owner 2026-12-21).
  const [money, setMoney] = usePredictMoney();
  const [bet, setBet] = useState<OpenedBet | null>(null);
  // Only once the odds and the wallet have both loaded (owner 2026-12-04).
  useCandleTicks(sample || loading || wallet.mode === "loading" ? null : tripId, shownOf(markets, off), pools, changedAt);
  const [groupPick, setGroup] = useState<Group | null>(null);
  const [holesOpen, setHolesOpen] = useState(false); // Hole Bets' chart page is up
  const [teamPane, setTeamPane] = useState<"Matches" | "Overall">("Overall");
  const [familyPick, setFamilyPick] = useState<Record<string, string>>({}); // the bet each shared box is on, by its id
  // The Matches rows that are open (owner 2026-12-24); null = just the live (or next) round.
  const [openMatchRounds, setOpenMatchRounds] = useState<number[] | null>(null);
  const nowMarket = markets.find((m) => m.current && !m.span);
  const currentRound = nowMarket ? marketRound(nowMarket) ?? undefined : undefined;
  // Opening Predict asks the server to bring the odds, charts and Biggest Movers up to date (owner 2026-12-07), from the start
  // of today if it has nothing older (the phone's midnight and date).
  useEffect(() => {
    if (sample) return;
    const now = new Date(), day = now.toLocaleDateString("en-CA"), asOf = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    void apiRaw(`/api/golf-trips/${tripId}/predict-refresh`, { method: "POST", body: { asOf, day } });
  }, [tripId, sample]);
  const movers = useMovers(sample || loading ? null : tripId);
  // The pick being bought (owner 2026-12-24: the bet screen has a Yes | No switch): kept as the pick's Yes side and
  // whether its No is being bought. A two-sided bet's No is its other side; any other pick's No is its own Yes / No pool.
  const [tradeState, setTradeState] = useState<{ pool: Pool; outcome: number; no: boolean } | null>(null);
  const setTrade = (next: { pool: Pool; outcome: number } | null) => {
    if (!next) { setTradeState(null); return; }
    const split = splitNoKey(next.pool.key), base = split ? pools.get(split.base) : undefined;
    if (split && base) setTradeState({ pool: base, outcome: split.option, no: next.outcome === 1 });
    else if (next.pool.outcomes.length === 2 && next.pool.outcomes[0] === "Yes") setTradeState({ pool: next.pool, outcome: 0, no: next.outcome === 1 });
    else setTradeState({ ...next, no: false });
  };
  const trade = (() => {
    if (!tradeState) return null;
    const yesPool = pools.get(tradeState.pool.key) ?? tradeState.pool, yes = { pool: yesPool, outcome: tradeState.outcome };
    const no = yesPool.outcomes.length === 2 ? { pool: yesPool, outcome: 1 - tradeState.outcome } : { pool: yesNoPool(yesPool, tradeState.outcome), outcome: 1 };
    return { ...(tradeState.no ? no : yes), yes, no, side: tradeState.no ? "no" as const : "yes" as const };
  })();
  // The parlay being built (owner 2026-12-07): kept per trip while the app is open, so switching tabs doesn't lose it.
  const [parlay, setParlayState] = useState<ParlayPick[]>(() => parlayDrafts.get(tripId) ?? []);
  const setParlay = (next: ParlayPick[]) => { parlayDrafts.set(tripId, next); setParlayState(next); };
  const [placingParlay, setPlacingParlay] = useState(false);
  const barHeight = useParlayBarHeight();
  // Tap a player's name (owner 2026-12-02): their scores + stats. Only players with an account (a username).
  const usernames = useMemo(() => new Map(match.leaderboard.flatMap((r) => (r.golfer.username ? [[r.golfer.name, r.golfer.username] as const] : []))), [match.leaderboard]);
  const [player, setPlayer] = useState<string | null>(null);
  const onPlayer = sample ? undefined : (name: string) => { if (usernames.has(name)) setPlayer(name); };
  const tappable = (name: string) => !sample && usernames.has(name);

  // Any wallet's bets valued at today's prices (mine, or someone's from the leaderboard, owner 2026-12-08), by the same rule
  // as the leaderboard (predictPicks.ts positionValue). A bet with no price right now stays, at what was paid, with no Sell.
  const valued = (positions: Position[]) => positions.map((pos, index) => {
    const { value, priced } = positionValue(pos, models);
    if (pos.legs) return { ...pos, index, on: null, legsOn: pos.legs.map((l) => poolOfPick(l, models)), priced, value };
    return { ...pos, index, on: poolOfPick(pos, models), legsOn: undefined, priced, value };
  });
  const all = valued(book.positions);
  // Paid-out bets (settlement, owner 2026-12-07) stay on Slips as receipts; their coins are already in the balance.
  const open = all.filter((p) => !p.settled);
  const invested = open.reduce((a, p) => a + p.value, 0);
  const profit = book.balance + invested - wallet.granted; // against every coin given: start + round bonuses (owner 2026-12-17)
  // Net trip: a bet's other-way version (variant) isn't its own card; the card switches Gross | Net. Team Spread sits on
  // Team Winner's card.
  // A team-only trip has no individual competition, but Points Earned is still on its Individual tab (each player's team points).
  const offered = (m: Market) => !RETIRED_BETS.has(m.bet) && !NO_BOX.has(m.bet) && (groupOf(m.bet) !== "Individual" || structure.individual || m.bet === "topPointEarner" || m.bet === "playerPoints");
  // Greens, Fairways and Putts each have their own box (most / fewest, with each player's line inside as its Total part,
  // owner 2026-12-24). The old "Greens, Fairways & Putts" lines box keeps only the stats without one (3-Putts), under
  // that stat's name; with none left it doesn't show.
  const statsLeft = (Object.keys(STAT_LABELS) as StatKey[]).filter((k) => !shown.some((m) => m.bet === STAT_LEADER[k]));
  const visible = shown.filter((m) => offered(m) && !(m.kind === "statLines" && statsLeft.length === 0) && !(FOLDED_INTO[m.bet] && shown.some((x) => x.bet === FOLDED_INTO[m.bet])) && !m.variant && !(m.bet === "teamSpread" && shown.some((x) => x.bet === "teamWinner" && sameScope(x, m)))
    && !(BEST_OF.has(m.bet) && shown.some((x) => x.bet === BEST_OF.get(m.bet) && !x.variant && sameScope(x, m))));
  const worstOf = (m: Market) => { const w = WORST_OF[m.bet]; return w ? shown.find((x) => x.bet === w[0] && !x.variant && sameScope(x, m)) : undefined; };
  // Team · Individual · Props (owner 2026-12-08): a trip without a team (or individual) competition has no such tab.
  const groups = (["Team", "Individual", "Props"] as Group[]).filter((g) => (g !== "Team" || structure.team) && visible.some((m) => groupOf(m.bet) === g));
  const group: Group = groupPick && groups.includes(groupPick) ? groupPick : groups[0] ?? "Props";
  const inGroup = visible.filter((m) => groupOf(m.bet) === group);
  // Whole Trip · Day · Round: a round's day from the schedule; Round only when some day has two rounds.
  // Golf days, the first day of competition = Day 1 (owner 2026-12-08: "why does it start on Day 2"), numbered the same way
  // as the odds model's Day bets (lib/platform/predictFromPreview.ts), whatever the trip calendar's day is.
  const dayRank = useMemo(() => roundDays ? [...new Set(roundDays)].sort((a, b) => a - b) : [], [roundDays]);
  const dayOf = (r: number) => roundDays?.[r] !== undefined ? dayRank.indexOf(roundDays[r]) + 1 : r + 1;
  // When a bet starts, in grey under its name on the bet page (owner 2026-12-22): a Trip bet = Round 1 (the trip
  // competition's start), a Day bet = that day's first round, a Round bet = that round; the first tee time once set.
  const whenOf = (m?: Market, long = false): string | undefined => {
    if (!m || !roundStarts?.length) return undefined;
    const sessionRound = m.span?.kind === "session" ? m.span.n : null;
    const dayRound = m.span?.kind === "day" ? roundStarts.findIndex((_, r) => dayOf(r) === m.span!.n) : null;
    const r = sessionRound ?? dayRound ?? marketRound(m) ?? 0;
    const start = roundStarts[r];
    if (!start?.date) return undefined;
    // A day with two rounds: the earlier of their first tee times.
    const tees = dayRound !== null && dayRound >= 0 ? roundStarts.filter((_, i) => dayOf(i) === m.span!.n).map((x) => x.tee).filter(Boolean) : [start.tee].filter(Boolean);
    const tee = tees.sort((a, b) => teeMinutes(a) - teeMinutes(b))[0];
    // Written out for the cream box (owner 2026-12-24): "Wednesday, Jan. 6 at 7:26 AM".
    if (long) return startsText(start.date, tee ?? "") || undefined;
    return tee ? `${roundDay(start.date)}, ${tee}` : roundDay(start.date);
  };
  const twoPerDay = !!roundDays && new Set(roundDays).size < roundDays.length;
  // A bet's round: its own round or its Session tag (a Day bet has none).
  const sessionOf = (m: Market): number | null => m.span ? (m.span.kind === "session" ? m.span.n : null) : marketRound(m);
  // Each round's state (owner 2026-12-08): DONE (everyone finished), LIVE (scores in), or UPCOMING.
  const allRounds = roundDays ? roundDays.map((_, i) => i) : [...new Set(visible.map(sessionOf).filter((r): r is number => r !== null))].sort((a, b) => a - b);
  const finished = (r: number) => markets.some((m) => !m.span && sessionOf(m) === r && m.done);
  const started = (r: number) => Object.values(profiles?.rounds[r]?.holes ?? {}).some((card) => card.some((h) => h != null));
  const sessionState = (r: number): "done" | "live" | "upcoming" => finished(r) ? "done" : started(r) ? "live" : "upcoming";
  // One box per bet (owner 2026-12-24): the Trip / Day / Round selector is gone from this screen. The same bet for the trip,
  // each day and each round is one group; its pick page has the tabs (lib/predictPeriods.ts). Match bets are rows per round
  // (below); a player Head To Head card keeps its own Round / Day / Trip switch.
  const betGroups = groupBets(visible.filter((m) => m.kind !== "matches" && m.kind !== "holes").map((m): Grouped => m.kind === "headToHead" ? { bet: m.bet, round: null, m } : { bet: GROUP_AS[m.bet] ?? m.bet, span: m.span, round: marketRound(m), m }),
    { dayOf, twoPerDay, roundState: sessionState, rounds: allRounds });
  // Hole Bets have a box of their own at the top of Props: the round being played, or the next one.
  const holesList = visible.filter((m): m is HolesMarket => m.kind === "holes" && !m.held && m.holes.some((x) => !x.held)).sort((a, b) => a.round - b.round);
  const holesMarket = holesList.find((m) => !m.done) ?? holesList.at(-1);
  // Birdies & Doubles and Stats: several bets in one box and one pick page (owner 2026-12-29, lib/predictFamilies.ts).
  const families = familiesOf(betGroups, statsLeft.length > 1 ? "Totals" : undefined);
  const spreadOf = (m: Market) => m.bet === "teamWinner" ? shown.find((x) => x.bet === "teamSpread" && sameScope(x, m)) : undefined;
  const sections = LAYOUT[group].map(([title, bets]) => ({ title, groups: bets.flatMap((b) => betGroups.filter((g) => g.bet === b)) })).filter((x) => x.groups.length);
  // Team tab (owner 2026-12-17): two tabs, Overall (every other Team bet) and Matches. The tabs show even before matches
  // are set. Matches (owner 2026-12-24): a row per round that opens to that round's match boxes.
  const pane = group === "Team" ? teamPane : null;
  const matchRounds = group === "Team" ? allRounds : [];
  const matchesOf = (r: number) => inGroup.find((m) => m.kind === "matches" && sessionOf(m) === r);
  const liveRow = matchRounds.find((r) => sessionState(r) === "live") ?? matchRounds.find((r) => sessionState(r) === "upcoming") ?? matchRounds[matchRounds.length - 1];
  const openRows = openMatchRounds ?? (liveRow !== undefined ? [liveRow] : []);
  // Only the next one on deck says UPCOMING (owner 2026-12-08); later ones have no tag.
  const deckRound = matchRounds.find((r) => sessionState(r) === "upcoming");
  /** Every period of a bet for its pick page, each with that period's own pools (fresh prices). */
  // A bet's Net / Gross version and its worst side (Highest / Lowest, Winner / Last) live on its card's switches; on the pick
  // page every period lists them all, tagged "(Net)", "(Lowest)", so no day's or round's version is left without a way in.
  const altOf = (m: Market) => shown.find((x) => x.bet === m.bet && x.variant && sameScope(x, m));
  /** A most / fewest bet's Total part for the same trip / day / round: each player's lines that have prices. */
  /** Each player's lines (the ones with prices) from a line bet, as a pick page's Total part. */
  const linesOf = (from: Market, stat: StatKey | undefined, title: string, noun: string): TotalInfo | undefined => {
    const bet = marketKey(from);
    const players = from.kind === "playerLines" ? from.rows : from.kind === "statLines" && stat ? from.stats[stat] : [];
    const keyOf = (id: string, line: number) => from.kind === "playerLines" ? `${bet}:${from.round}:${id}:${line}` : from.kind === "statLines" ? `${bet}${statRound(from.round)}:${stat}:${id}:${line}` : "";
    const rows = players.map((r) => ({ name: r.name, start: r.line, lines: rowLines(r).map((l) => ({ line: l.line, key: keyOf(r.id, l.line),
      // A trip score reads to par ("+6.5"), as its box does.
      ...(from.kind === "playerLines" && from.par !== undefined ? { text: toParText(l.line - from.par) } : {}) })).filter((l) => pools.has(l.key)) })).filter((r) => r.lines.length > 0);
    return rows.length ? { title, noun, rows } : undefined;
  };
  /**
   * A bet's Total part. A most / fewest bet: the line bet for the same trip / day / round. A stat lines bet left with one
   * stat (3-Putts, owner 2026-12-24: no most / fewest bet exists for it yet): its own lines, so its page has the same look.
   */
  // The same trip / day / round, however each bet names it (some carry a Round tag; a line bet its round number).
  const whenKey = (x: Market) => x.span ? `${x.span.kind === "day" ? "d" : "r"}${x.span.n}` : marketRound(x) === null ? "trip" : `r${marketRound(x)}`;
  const totalOf = (m: Market): TotalInfo | undefined => {
    if (m.kind === "statLines") return statsLeft.length === 1 ? linesOf(m, statsLeft[0], `Total ${STAT_LABELS[statsLeft[0]]}`, STAT_LABELS[statsLeft[0]].toLowerCase()) : undefined;
    // A line bet of its own (Total Scores, Front 9, Back 9): its page is its lines, under its own name.
    if (m.kind === "playerLines") return linesOf(m, undefined, BOX_TITLE[m.bet] ?? betDef(m.bet).title, "");
    const def = TOTAL_OF[m.bet];
    const from = def && m.kind === "twoSided" ? shown.find((x) => def.lines.includes(x.bet) && !x.variant && whenKey(x) === whenKey(m)) : undefined;
    return def && from ? linesOf(from, def.stat, def.title, def.noun) : undefined;
  };
  /** Individual Finish's other parts for the same trip / day / round (owner 2026-12-24): Winning Margin, Top 3 Finish, then Bottom 3 Finish. */
  const finishParts = (m: Market): SheetExtra[] => {
    // Points Earned: each player's own over / under for the trip (owner 2026-12-29).
    if (m.bet === "topPointEarner") {
      const lines = shown.find((x) => x.bet === "playerPoints" && whenKey(x) === whenKey(m)), info = lines && linesOf(lines, undefined, "Player Points", "points");
      return info ? [{ kind: "total", info }] : [];
    }
    // Birdies, Doubles: everyone's total for the trip (owner 2026-12-30).
    const all = GROUP_TOTAL[m.bet], sum = all && whenKey(m) === "trip" ? shown.find((x) => x.bet === all.bet) : undefined;
    if (all && sum?.kind === "ladder") {
      const lines = sum.lines.map((l) => ({ line: l.line, key: `${marketKey(sum)}:${l.line}`, chance: l.chance })).filter((l) => pools.has(l.key));
      if (!lines.length) return [];
      const start = lines.reduce((best, l) => (Math.abs(l.chance - 0.5) < Math.abs(best.chance - 0.5) ? l : best), lines[0]);
      return [{ kind: "total", info: { title: all.title, noun: all.noun, rows: [{ name: "Everyone", start: start.line, lines: lines.map(({ line, key }) => ({ line, key })) }] } }];
    }
    if ((GROUP_AS[m.bet] ?? m.bet) !== "individualWinner") return [];
    const at = whenKey(m), parts: SheetExtra[] = [];
    const margin = shown.find((x) => x.bet === "winMargin" && !x.variant && whenKey(x) === at);
    if (margin?.kind === "ladder") {
      const lines = margin.lines.map((l) => ({ line: l.line, key: `${marketKey(margin)}:${l.line}`, chance: l.chance })).filter((l) => pools.has(l.key));
      // Opens on the line nearest a coin flip.
      const start = lines.reduce((best, l) => (Math.abs(l.chance - 0.5) < Math.abs(best.chance - 0.5) ? l : best), lines[0]);
      if (lines.length) parts.push({ kind: "total", afterSide: 0, info: { title: "Winner Spread", noun: "strokes", rows: [{ name: "Winner wins by", start: start.line, lines: lines.map(({ line, key }) => ({ line, key })) }] } });
    }
    const top = shown.find((x) => x.bet === "topThree" && !x.variant && whenKey(x) === at);
    if (top?.kind === "playerYesNo") {
      const rows = top.rows.map((r) => ({ name: r.name, key: `${marketKey(top)}:${r.id}` })).filter((r) => pools.has(r.key));
      if (rows.length) parts.push({ kind: "yesNo", title: "Top 3 Finish", rows });
      const last = (top.bottom ?? []).map((r) => ({ name: r.name, key: `${bottomThreeKey(marketKey(top))}:${r.id}` })).filter((r) => pools.has(r.key));
      if (last.length) parts.push({ kind: "yesNo", title: BOTTOM_THREE, rows: last });
    }
    return parts;
  };
  const periodsOf = (g: BetGroup<Grouped>): SheetPeriod[] => g.periods.map((p) => {
    const m = p.market.m, worst = worstOf(m), words = WORST_OF[m.bet], alt = altOf(m), worstAlt = worst ? altOf(worst) : undefined;
    const page = betPageOf(m, pools, { spread: spreadOf(m), title: worst ? words?.[3] : undefined, onlyStats: statsLeft });
    const way = (v: Market | undefined, same: boolean) => !v ? undefined : (v.variant === "net") === same ? "Net" : "Gross";
    const tagged = (x: Market | undefined, side: string | undefined, kind: string | undefined) => {
      const tag = [side, kind].filter(Boolean).join(" ");
      const found = x ? betPageOf(x, pools, { onlyStats: statsLeft }).items : [];
      // A bet with a best and a worst side (Winner | Last): both sides under the box's one name, so the switch is just the two words.
      return found.map((it) => (tag ? { ...it, label: tagLabel(side && found.length === 1 ? page.title : it.label, tag) } : it));
    };
    const items = [...(worst || alt ? tagged(m, worst ? words?.[1] : undefined, way(alt, false)) : page.items), ...tagged(alt, worst ? words?.[1] : undefined, way(alt, true)),
      ...tagged(worst, words?.[2], way(worstAlt, false)), ...tagged(worstAlt, words?.[2], way(worstAlt, true))];
    const after = finishParts(m);
    return { scope: p.scope, n: p.n, tag: periodTag(g.periods, p), title: page.title, category: categoryOf(m), when: whenOf(m), h2h: page.h2h, total: totalOf(m), items,
      ...(after.length ? { after } : {}), ...(((GROUP_AS[m.bet] ?? m.bet) === "individualWinner" || (m.bet === "topPointEarner" && worst)) && words ? { listTitle: `${words[1]} and ${words[2]}` } : {}) };
  }).filter((x) => x.items.length > 0);
  /** Two players' pick page (owner 2026-12-29): Trip, Day and Round tabs like every other bet, each laid out like Team Winner's. */
  const matchupPages = (a: string, b: string): SheetPeriod[] => {
    const m = shown.find((x): x is H2hMarket => x.kind === "headToHead"), pair = m?.pairs.find((p) => p.a === a && p.b === b);
    if (!m || !pair) return [];
    const round = m.scoreRound ?? m.round;
    return ([["trip", "trip", 0], ["day", "day", m.day ?? 0], ["today", "round", round]] as [H2hScope, PeriodScope, number][]).flatMap(([scope, period, n]): SheetPeriod[] => {
      const lines = pair[scope] ?? [], money = lines.length ? matchupMoney(m, scope, pair, pools) : null;
      if (!money) return [];
      const state = period === "round" ? sessionState(n) : null;
      return [{ scope: period, n, tag: state === "live" ? "LIVE" : state === "done" ? "FINAL" : state ? "UPCOMING" : null, title: `${pair.names[0]} vs ${pair.names[1]}`,
        category: `${periodLabel({ scope: period, n })} Head To Head`, when: whenOf(period === "round" ? m : undefined), items: [{ label: `${pair.names[0]} vs ${pair.names[1]}`, pool: money.chart }],
        h2h: { spreadKey: headToHeadKey(m, scope, pair, 0).slice(0, -1), spreads: lines.map((l) => l.spread), defaultSpread: lines.reduce((x, l) => (Math.abs(l.chanceA - 0.5) < Math.abs(x.chanceA - 0.5) ? l : x)).spread,
          teams: pair.names, rowTitle: "Player", unit: "strokes", ...(money.old ? { money: [money.a!, money.b!] } : {}) } }];
    });
  };
  /** A pool's pick page from anywhere (Biggest Movers, a notification): on the tab and row that pool's bet belongs to. */
  const openPool = (pool: Pool, outcome: number, title: string, owner: Market | undefined) => {
    const g = owner ? betGroups.find((x) => x.periods.some((q) => q.market.m === owner)) : undefined, at = g?.periods.find((q) => q.market.m === owner);
    // A match's winner: its whole page, as from its box.
    const match = owner?.kind === "matches" ? betPageOf(owner, pools, { matchAt: Number(pool.key.split(":")[2] ?? 0) }) : undefined, whole = match?.items[0]?.pool.key === pool.key ? match : undefined;
    setBet({ title, category: categoryOf(owner), when: whenOf(owner), items: [{ label: pool.title, pool }], h2h: whole?.h2h, after: whole?.after, focus: { key: pool.key, outcome }, group: g?.bet, at: at && { scope: at.scope, n: at.n } });
  };
  // Biggest Movers for this tab: the hour's biggest price moves among this tab's bets (the Round tab: its round).
  const poolOwner = useMemo(() => new Map(markets.flatMap((m) => poolsFor(m).map((p) => [p.key, m] as const))), [markets]);
  // Biggest Movers come from the server (owner 2026-12-07): what each bet moved since the first real change — a round, a
  // score or a bet — in the last 12 hours (lib/platform/predictBookServer.ts loadMovers).
  const allMovers = movers;
  const moverCards = allMovers.flatMap((mv) => {
    const m = poolOwner.get(mv.key), pool = poolByKey(pools, mv.key);
    // A yes / no bet shows once (owner 2026-12-07): its Yes side only — not its No, and not the separate "No" pools.
    const yesOnly = pool && pool.outcomes.length === 2 ? mv.outcome === 0 : true;
    return m && pool && !RETIRED_BETS.has(m.bet) && !splitNoKey(mv.key) && yesOnly && !m.variant && mv.outcome < pool.outcomes.length ? [{ ...mv, market: m, pool }] : [];
  });
  // The ticker (owner 2026-12-08): the trip's 10 biggest movers, whatever tab is open.
  const tickerItems: TickerItem[] = moverCards.slice(0, 10).map((mv) => {
    const w = moverWords(mv.market, mv.pool, mv.outcome);
    // Drawn like the bet page's line chart (owner 2026-12-08): the price, ending at the price now.
    const prices = [...(mv.spark ?? [mv.from]), mv.pool.chances[mv.outcome]];
    return { id: `${mv.key}#${mv.outcome}`, bet: w.bet, who: w.who, what: w.what, move: moveLabel(mv.from, mv.pool.chances[mv.outcome], money), spark: prices,
      onPress: () => openPool(mv.pool, mv.outcome, betDef(mv.market.bet).title, mv.market) };
  });

  // The card a pick belongs to (one leg per card), from its pool key ("No" picks: their Yes pool's card).
  const cardOf = (key: string) => { const m = poolOwner.get(splitNoKey(key)?.base ?? key); return m ? marketKey(m) : key; };
  const priceNow = (key: string, outcome: number, fallback: number) => poolByKey(pools, key)?.chances[outcome] ?? fallback;
  const parlayLegs = parlay.map((l) => { const pool = poolByKey(pools, l.key); return { name: pool ? pickName(pool, l.outcome) : l.name, bet: pool?.title ?? l.bet, price: priceNow(l.key, l.outcome, l.price) }; });
  // Conflicting legs are blocked (owner 2026-12-07): same pick, same player / team in the same round, or a nameless line on the same card.
  const people = [...match.leaderboard.map((r) => r.golfer.name), ...match.sides.map((x) => x.name)];
  const legInfo = (key: string, outcome: number): LegInfo => {
    const pool = poolByKey(pools, key), owner = poolOwner.get(splitNoKey(key)?.base ?? key), round = owner ? marketRound(owner) : null;
    const hole = holeKeyParts(key); // one hole of a round: it clashes with that round's bets on the same player
    return { key, card: cardOf(key), scope: hole ? `r${hole.round}h${hole.hole}` : owner?.span ? `${owner.span.kind[0]}${owner.span.n}` : round === null ? "trip" : `r${round}`, names: pool ? namesIn(`${pool.title} ${pool.outcomes[outcome] ?? ""}`, people) : [] };
  };
  // Why a pick can't join the parlay, or null.
  const parlayBlock = (pool: Pool, outcome: number) => parlay.some((l) => legsConflict(legInfo(l.key, l.outcome), legInfo(pool.key, outcome))) ? "Conflicts"
    : parlay.length >= PARLAY_MAX_LEGS ? `${PARLAY_MAX_LEGS} legs max` : pool.chances[outcome] < LEG_MIN || pool.chances[outcome] > LEG_MAX ? "Odds out of range" : null;
  const parlayOff = trade ? parlayBlock(trade.pool, trade.outcome) : null;
  const addLeg = (pool: Pool, outcome: number) => setParlay([...parlay, { key: pool.key, outcome, name: pickName(pool, outcome), bet: pool.title, price: pool.chances[outcome] }]);
  // Once a parlay is started (owner 2026-12-07), every pick tapped goes straight onto the slip; tapping one that's on it
  // takes it off. A pick that can't join says why on the slip for a moment.
  const [parlayNote, setParlayNote] = useState<string | null>(null);
  useEffect(() => { if (!parlayNote) return; const t = setTimeout(() => setParlayNote(null), 2500); return () => clearTimeout(t); }, [parlayNote]);
  // A tapped notification (owner 2026-12-08): that bet's page, on the side it's about, once the odds are in.
  const openedBet = useRef<string | null>(null);
  useEffect(() => {
    if (!openBet || openedBet.current === `${openBet.key}#${openBet.outcome}`) return;
    const pool = poolByKey(pools, openBet.key);
    if (!pool) return;
    openedBet.current = `${openBet.key}#${openBet.outcome}`;
    openPool(pool, openBet.outcome, pool.title, poolOwner.get(splitNoKey(pool.key)?.base ?? pool.key));
  }, [openBet, pools]);
  // No betting on yourself to do worse (owner 2026-12-08): those sides show 🔒; any other way in is stopped here.
  const locked = (pool: Pool, outcome: number) => worseForMe(pool.key, outcome, me, pool.outcomes, splitNoKey(pool.key) ? pools.get(splitNoKey(pool.key)!.base)?.outcomes : undefined);
  const pick = (pool: Pool, outcome: number) => {
    if (pool.locked) { showToast("Betting is closed on this one"); return; }
    if (!canBuy(pool.chances[outcome])) { showToast("That pick is as good as decided"); return; }
    if (locked(pool, outcome)) { showToast("Can't bet against yourself"); return; }
    if (!parlay.length) { setTrade({ pool, outcome }); return; }
    const on = parlay.findIndex((l) => l.key === pool.key && l.outcome === outcome);
    if (on >= 0) { setParlay(parlay.filter((_, i) => i !== on)); return; }
    const why = parlayBlock(pool, outcome);
    if (why) setParlayNote(why); else addLeg(pool, outcome);
  };
  const covered = useContext(PredictCovered);
  // The ticker floats over every screen (iOS): hide it while another screen (Profile, Messages…) is on top (owner 2026-12-15).
  const [onScreen, setOnScreen] = useState(true);
  useFocusEffect(useCallback(() => { setOnScreen(true); return () => setOnScreen(false); }, []));
  const sheetOpen = !!(trade || bet || holesOpen || slips || board || viewing || player || placingParlay) || covered || !onScreen;
  const cents = (p: number) => `${Math.round(p * 100)}¢`;
  const slipFormat = money === "price" ? cents : times;
  // A bet with no odds right now still says who it's on and what the bet is.
  const slipLine = (p: { key: string; outcome: number; pick?: string }, on: ReturnType<typeof poolOfPick>, price: number) =>
    ({ name: on ? pickName(on.pool, on.outcome) : p.pick ?? "Your pick", bet: on?.pool.title ?? `${BETS.find((b) => b.id === p.key.split(/[:@|]/)[0])?.title ?? "Bet"} (no price right now)`, price });
  const slipsOf = (list: ReturnType<typeof valued>): Slip[] => list.map((p) => ({
    id: p.legs ? p.key : `${p.index}`, index: p.index, at: p.at, paid: p.paid, payout: p.shares, value: p.settled?.pays ?? p.value, canSell: p.priced && p.value > 0 && ![p.on, ...(p.legsOn ?? [])].some((x) => x?.pool.locked && !x.pool.done), settled: p.settled,
    // A decided match is closed, not paid, until the organizer finishes its round (owner 2026-12-31).
    awaiting: !p.settled && [p.on, ...(p.legsOn ?? [])].some((x) => !!x && !!x.pool.locked && !x.pool.done && x.pool.key.startsWith("todayMatches")),
    lines: p.legs ? p.legs.map((l, i) => slipLine(l, p.legsOn?.[i] ?? null, l.price)) : [slipLine(p, p.on, p.shares > 0 ? p.paid / p.shares : 0)],
  }));
  const slipList = slipsOf(all);
  const openSlipsOf = async (id: string, name: string, stats?: PnlRow) => {
    const r = await apiRaw<{ positions?: Position[] }>(`/api/golf-trips/${tripId}/predict-leaderboard?member=${encodeURIComponent(id)}`);
    if (r.status === 200 && Array.isArray(r.body?.positions)) setViewing({ name, positions: r.body!.positions, stats });
    else showToast("Couldn't load their slips. Try again.");
  };
  const sell = (index: number) => {
    const p = book.positions[index], held = open.find((o) => o.index === index);
    if (!p || !held || wallet.busy) return;
    const price = p.shares > 0 ? held.value / p.shares : undefined;
    // The server prices the sale itself; the chances are for a sample trip, whose coins stay on this phone.
    if (p.legs) {
      const legs = p.legs.map((l) => { const now = legNow(l, models) ?? l.price; return { key: l.key, outcome: l.outcome, chance: now, price: now }; });
      void wallet.trade({ kind: "sell", index, key: p.key, chance: price ?? 0, price, legs, oddsAt: loadedAt });
      return;
    }
    if (held.on) void wallet.trade({ kind: "sell", index, key: p.key, chance: held.on.pool.chances[held.on.outcome], price, oddsAt: loadedAt });
  };
  // Settlement: decided bets pay out by themselves. The server does it from the real scores (owner 2026-12-29); only a
  // wallet kept on this phone (the sample trip) is paid here, by the same rule.
  useEffect(() => {
    if (loading || wallet.mode !== "device" || wallet.busy) return;
    const items = dueItems(book, models, profiles?.rounds.map((r) => ({ stats: r.stats })) ?? []);
    if (items.length) void wallet.trade({ kind: "settle", items });
  }, [loading, wallet, book, models, profiles]);
  const placeParlay = async (spend: number) => {
    const legs = parlay.map((l) => { const m = tradeOf(l.key), who = pickIdOf(models, l.key, l.outcome); return { key: l.key, outcome: l.outcome, ...(who !== undefined ? { pick: who } : {}), chance: m?.[l.outcome] ?? l.price, ...(m ? { chances: m } : {}), price: priceNow(l.key, l.outcome, l.price) }; });
    if (await wallet.trade({ kind: "parlay", legs, spend, oddsAt: loadedAt })) { setParlay([]); setPlacingParlay(false); }
  };

  return (
    <PriceFormat.Provider value={money === "price" ? pct : times}>
    <View style={{ gap: 14, paddingBottom: parlay.length ? barHeight : 0 }}>
      {/* First visit: what Predict and the coins are (owner 2026-12-17); replaces the "Play only" line. */}
      <PredictIntro tripId={tripId} enabled={!sample} />
      {/* TestFlight look: Wallet straight on the page, coins top right, Slips and Profit/Loss on one line under it. */}
      {/* Owner 2026-12-24: Wallet with the Balata Coins under it on the left; on the right, in line with Wallet, Leaderboard,
          then PnL under it, then Slips under that, all right aligned. (The % | x switch sits under the coins.) */}
      <View style={styles.wallet} accessibilityLabel="Wallet">
        <View style={styles.walletLeft}>
          <Text style={styles.walletTitle}>Wallet</Text>
          <View style={styles.walletCoinsRow} accessibilityLabel={`${coins(book.balance)} Balata Coins`}>
            <BallMarker size={20} color={TAN} />
            <Text style={styles.walletCoins}>{wallet.mode === "loading" ? "…" : coins(book.balance)}</Text>
          </View>
          <GlassSegments small style={styles.moneySwitch} label="Prices in cents or as a multiplier" value={money} onPress={setMoney}
            items={[{ id: "price", text: "$" }, { id: "multiple", text: "×" }]} />
        </View>
        <View style={styles.walletRight}>
          {/* Leaderboard (owner 2026-12-08: everyone on the trip by PnL), level with "Wallet". */}
          {!sample && <Pressable accessibilityRole="button" accessibilityLabel={myPlace ? `Leaderboard, you are ${myPlace}. Open` : "Leaderboard. Open"} onPress={() => setBoard(true)} hitSlop={8} style={[styles.walletStat, styles.walletTopLine]}>
            {/* My place on it (owner 2026-12-24): "3", "T10", to the left of the word. */}
            {!!myPlace && <Text style={styles.value}>{myPlace}</Text>}
            <Text style={styles.label}>Leaderboard</Text>
          </Pressable>}
          <View style={styles.walletStat}><Text style={styles.label}>PnL</Text><Text style={[styles.value, { color: profit >= 0 ? UP : DOWN }]}>{loading ? "…" : `${profit >= 0 ? "+" : ""}${coins(profit)}`}</Text></View>
          {/* Slips (owner 2026-12-04): how many bets I hold; tap for each one's cost, value now and PnL. */}
          <Pressable accessibilityRole="button" accessibilityLabel={`${open.length} slips. Open`} onPress={() => setSlips(true)} hitSlop={8} style={styles.walletStat}>
            <Text style={styles.label}>Slips</Text><Text style={styles.value}>{loading ? "…" : open.length}</Text>
          </Pressable>
        </View>
      </View>
      {wallet.error && <Text style={styles.error} accessibilityRole="alert">{wallet.error}</Text>}

      {/* Team · Individual · Props: Apple Liquid Glass segmented control (owner 2026-12-13; was underline tabs). */}
      <GlassSegments label="Bet groups" value={group} onPress={(g) => { setGroup(g); }} items={groups.map((g) => ({ id: g, text: g }))} />
      {/* No Trip / Day / Round selector here (owner 2026-12-24): each bet shows once; its pick page has the tabs. */}
      {pane && <View style={styles.paneRow} accessibilityRole="tablist">
        {(["Overall", "Matches"] as const).map((p) => <Pressable key={p} accessibilityRole="tab" accessibilityState={{ selected: pane === p }} onPress={() => setTeamPane(p)}
          style={[styles.paneTab, pane === p && styles.paneTabOn]}><Text style={[styles.paneText, pane === p && styles.paneTextOn]}>{p}</Text></Pressable>)}
      </View>}
      {/* Matches (owner 2026-12-24): a row per round. A row opens and closes by itself, so nothing above a tapped row moves. */}
      {pane === "Matches" && <View>
        {matchRounds.map((r, i) => {
          const mm = matchesOf(r), state = sessionState(r), tag = state === "done" ? "FINAL" : state === "live" ? "LIVE" : r === deckRound ? "UPCOMING" : null, on = openRows.includes(r);
          return <View key={r} style={i > 0 && styles.roundRule}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`Round ${r + 1}${tag ? `, ${tag.toLowerCase()}` : ""}`}
              onPress={() => setOpenMatchRounds(on ? openRows.filter((x) => x !== r) : [...openRows, r])} style={({ pressed }) => [styles.roundRow, state === "done" && styles.roundDone, pressed && { opacity: 0.6 }]}>
              <Text style={styles.roundName}>Round {r + 1}</Text>
              {tag && <Text style={tag === "LIVE" ? styles.liveTag : styles.stateTag}>{tag}</Text>}
              <View style={{ flex: 1 }} />
              <Text style={styles.h2hChevron}>{on ? "▴" : "▾"}</Text>
            </Pressable>
            {on && (mm && mm.kind === "matches" && mm.matches.length > 0
              // A card per match (owner 2026-12-20: the Matches tab looks like the other tabs).
              ? <View style={styles.roundOpen}>{mm.matches.map((_, at) => <ScoringCard key={`${marketKey(mm)}#${at}`} matchAt={at} place={at} whenText={whenOf(mm, true)} volume={wallet.volume} teamColors={teamColors} locked={locked} market={mm} pools={pools} onPick={pick} player={{ tappable, onPress: onPlayer }}
                onOpen={(title, items, focus, h2h, more) => setBet({ title, category: categoryOf(mm), when: whenOf(mm), items, focus, h2h, ...more })} />)}</View>
              : <Text style={styles.matchesSoon}>Odds will show when matches are announced</Text>)}
          </View>;
        })}
      </View>}
      {/* No small gold headings (Who Wins, Points…) over the boxes (owner 2026-12-24): just the boxes, in the same order. */}
      {group === "Props" && holesMarket && <PredictHoleBets market={holesMarket} pools={pools} onPick={pick} locked={locked} fmt={money === "price" ? pct : times} whenText={whenOf(holesMarket, true)} place={0} player={{ tappable, onPress: onPlayer }} volume={wallet.volume} styles={styles}
        tripId={tripId} sample={sample} money={money} when={whenOf(holesMarket)} onSheet={setHolesOpen} />}
      {pane !== "Matches" && sections.length > 0 && <View style={{ gap: 10 }}>
        {boxesOf(sections.flatMap((sec) => sec.groups), families, { ...familyPick, [BIRDIES_BOX]: "" }).map(({ group: g, family }) => { const m = g.main.market.m;
          // Birdies & Doubles (owner 2026-12-30): just each player's birdies for the trip, no switch. Its page has the rest.
          const page = family?.id === BIRDIES_BOX ? periodsOf(g).find((x) => x.scope === "trip") : undefined;
          const totals = page && shown.find((x) => x.kind === "playerLines" && !x.variant && !!TOTAL_OF[m.bet]?.lines.includes(x.bet) && whenKey(x) === "trip");
          if (page && totals) return <ScoringCard key={`family:${family!.id}`} heading={family!.title} linesLabel={`Trip ${SHORT_BET[m.bet].replace("+", "")}`} teamColors={teamColors} locked={locked} market={totals} place={betGroups.indexOf(g)} whenText={whenOf(m, true)} volume={wallet.volume} pools={pools} onPick={pick} player={{ tappable, onPress: onPlayer }}
            onOpen={(_title, _items, focus) => setBet({ title: page.title, category: page.category, when: page.when, items: page.items, group: g.bet, at: { scope: "trip", n: page.n }, openTotal: focus?.key })} />;
          return <ScoringCard key={family ? `family:${family.id}` : marketKey(m)}
          // A box with several bets (Stats): its own name, and the switch between them.
          heading={family?.title} options={family && family.id !== BIRDIES_BOX && family.options.length > 1 ? family.options.map((o) => ({ label: o.label, on: o.group === g, pick: () => setFamilyPick((x) => ({ ...x, [family.id]: o.group.bet })) })) : undefined} teamColors={teamColors} locked={locked} market={m} alt={shown.find((x) => x.bet === m.bet && x.variant && sameScope(x, m))}
          // A bet with no whole-trip version shows its live (or next) day / round, and says which.
          periodNote={g.main.scope !== "trip" && g.periods.length > 1 ? periodLabel(g.main) : undefined} place={betGroups.indexOf(g)} whenText={whenOf(m, true)} volume={wallet.volume} onlyStats={statsLeft}
          worst={worstOf(m)} worstAlt={(w) => shown.find((x) => x.bet === w.bet && x.variant && sameScope(x, w))} spread={spreadOf(m)} pools={pools} onPick={pick} player={{ tappable, onPress: onPlayer }}
          onOpen={(title, items, focus, h2h, more) => setBet({ title, category: categoryOf(m), when: whenOf(m), items, focus, h2h, ...more, group: g.bet, at: { scope: g.main.scope, n: g.main.n }, own: true })} />; })}
      </View>}
      {loading && <Text style={styles.empty} accessibilityRole="text">Working out the odds…</Text>}
      {!loading && pane !== "Matches" && !sections.length && !(group === "Props" && holesMarket) && <Text style={styles.empty}>No bets here yet.</Text>}
      {/* Room at the bottom so the ticker doesn't cover the last card. */}
      {tickerItems.length > 0 && <View style={{ height: TICKER_HEIGHT }} />}

      {/* My positions moved to the Slips screen (owner 2026-12-04). */}

      {trade && (() => {
        // The bet screen's top (owner 2026-12-24): the kind of bet, then its round or day, or the trip's name for a
        // whole-trip bet, then the pick.
        const owner = poolOwner.get(trade.yes.pool.key), key = trade.yes.pool.key;
        const kind = !owner ? trade.yes.pool.title : owner.kind === "matches" ? `Match ${Number(key.split(":")[2] ?? 0) + 1}` : betPageOf(owner, pools, { spread: spreadOf(owner), title: worstOf(owner) ? WORST_OF[owner.bet]?.[3] : undefined, onlyStats: statsLeft }).title;
        const span = !owner ? "" : owner.kind === "headToHead" ? (key.includes(":trip:") ? "Trip" : /:day\d+:/.test(key) ? `Day ${owner.day ?? ""}` : `Round ${(owner.scoreRound ?? owner.round) + 1}`) : periodOf(owner);
        const flip = (side: "yes" | "no") => { const to = side === "no" ? trade.no : trade.yes; if (locked(to.pool, to.outcome)) { showToast("Can't bet against yourself"); return; } setTradeState((t) => (t ? { ...t, no: side === "no" } : t)); };
        return <PredictKeypadSheet title={kind} period={span === "Trip" ? tripName || "Whole trip" : span} pick={trade.yes.pool.outcomes[trade.yes.outcome]} side={trade.side} onSide={flip} legs={[{ name: pickName(trade.pool, trade.outcome), bet: trade.pool.title, price: trade.pool.chances[trade.outcome] }]}
        balance={book.balance} busy={wallet.busy} error={wallet.error} format={slipFormat}
        payoutFor={(spend) => buyShares((tradeOf(trade.pool.key) ?? trade.pool.chances)[trade.outcome], spend)}
        onPlace={async (spend) => { const chances = tradeOf(trade.pool.key); const shown = trade.pool.chances[trade.outcome], shares = buyShares((chances ?? trade.pool.chances)[trade.outcome], spend);
          if (await wallet.trade({ kind: "buy", key: trade.pool.key, outcome: trade.outcome, pick: pickIdOf(models, trade.pool.key, trade.outcome), chance: chances?.[trade.outcome] ?? shown, chances, spend, price: shares > 0 ? spend / shares : shown, oddsAt: loadedAt })) setTrade(null); }}
        onParlay={() => { addLeg(trade.pool, trade.outcome); setTrade(null); }}
        parlayOff={parlayOff} onClose={() => setTrade(null)} />;
      })()}
      {placingParlay && parlay.length >= PARLAY_MIN_LEGS && <PredictKeypadSheet title="Parlay" legs={parlayLegs} balance={book.balance} busy={wallet.busy} error={wallet.error} format={slipFormat}
        payoutFor={(spend) => spend / parlayPrice(parlayLegs.map((l) => l.price))} onPlace={(spend) => void placeParlay(spend)} onClose={() => setPlacingParlay(false)} />}
      {slips && <PredictSlipsSheet onClose={() => setSlips(false)} slips={slipList} format={slipFormat} onSell={sell} busy={wallet.busy} />}
      {viewing && <PredictSlipsSheet onClose={() => setViewing(null)} slips={slipsOf(valued(viewing.positions))} format={slipFormat} onSell={() => {}} busy={false} title={`${viewing.name}'s Slips`} readOnly stats={viewing.stats} onBack={() => { setViewing(null); setBoard(true); }} />}
      {/* Biggest Movers ticker (owner 2026-12-08): pinned to the bottom, under no sheet and not with the parlay slip up. */}
      {board && <PredictLeaderboardSheet tripId={tripId} onClose={() => setBoard(false)} onPick={(id, name, row) => { setBoard(false); void openSlipsOf(id, name, row); }} />}
      {parlay.length === 0 && !sheetOpen && <PredictTicker items={tickerItems} />}
      {parlay.length > 0 && !sheetOpen && <PredictParlayBar legs={parlayLegs} note={parlayNote} format={slipFormat} canPlace={parlay.length >= PARLAY_MIN_LEGS && wallet.mode !== "loading"}
        onRemove={(i) => setParlay(parlay.filter((_, j) => j !== i))} onClear={() => setParlay([])} onPlace={() => setPlacingParlay(true)} />}
      {player && <PredictPlayerSheet name={player} username={usernames.get(player)!} onClose={() => setPlayer(null)} />}
      {bet && (() => {
        // The bet's other periods (owner 2026-12-24): Trip, Day, Round tabs on its pick page. The period it was opened on
        // shows what was tapped (a card's own pick, or the one pool from Biggest Movers when the page doesn't list it).
        const fresh = bet.items.map((it) => ({ ...it, pool: pools.get(it.pool.key) ?? it.pool }));
        const g = bet.group ? betGroups.find((x) => x.bet === bet.group) : undefined, here = (x: { scope: PeriodScope; n: number }) => !!bet.at && x.scope === bet.at.scope && x.n === bet.at.n;
        // The pool it opens on: the one tapped (Biggest Movers, a notification), else the one the card had picked.
        const wantKey = bet.focus?.key ?? bet.items[0]?.pool.key;
        // A pool that period's page doesn't list (a "No" pool, another line): the page shows just what was opened, as before.
        const list = bet.matchup ? matchupPages(...bet.matchup) : g && bet.at ? periodsOf(g).map((x) => !here(x) || x.items.some((it) => it.pool.key === wantKey) ? x : { ...x, title: bet.own ? bet.title : x.title, h2h: bet.own ? bet.h2h : undefined, items: fresh }) : [];
        const startAt = list.findIndex(here), periods = list.length > 1 && startAt >= 0 ? list : undefined;
        // A new bet opened over an open page (a second notification) starts fresh.
        const sheetKey = bet.sheetKey ?? `${bet.group ?? bet.title}:${wantKey ?? ""}`, family = familyWith(families, bet.group);
        // A shared box's switch (Birdies | Doubles): the same day or round of the other bet, on the page that's open.
        const switchTo = (to: BetGroup<Grouped>) => {
          const pages = periodsOf(to), near = bet.at && (to.periods.find(here) ?? openPeriod(to.periods, bet.at.scope));
          const page = pages.find((x) => near && x.scope === near.scope && x.n === near.n) ?? pages[0];
          if (!page) return null;
          if (family) setFamilyPick((x) => ({ ...x, [family.id]: to.bet }));
          setBet({ title: page.title, category: page.category, when: page.when, h2h: page.h2h, items: page.items, group: to.bet, at: { scope: page.scope, n: page.n }, sheetKey });
          return page;
        };
        return <PredictBetSheet heading={family?.title} options={family && family.options.length > 1 ? family.options.map((o) => ({ label: o.label, on: o.group.bet === bet.group, pick: () => switchTo(o.group) })) : undefined} key={sheetKey} startKey={wantKey} openTotal={bet.openTotal} tripId={tripId} sample={sample} title={bet.title} category={bet.category} when={bet.when} h2h={bet.h2h} poolOf={(key) => pools.get(key)} volume={wallet.volume} focus={bet.focus} money={money} teamColors={teamColors}
          items={fresh} periods={periods} startAt={periods ? startAt : undefined} total={periods ? undefined : list[0]?.total} after={periods ? undefined : list[0]?.after ?? bet.after} listTitle={periods ? undefined : list[0]?.listTitle}
        onClose={() => setBet(null)} onBuy={(pool, outcome) => { if (pool.locked) { showToast("Betting is closed on this one"); return; } if (!canBuy(pool.chances[outcome])) { showToast("That pick is as good as decided"); return; } if (locked(pool, outcome)) { showToast("Can't bet against yourself"); return; } setBet(null); if (parlay.length) pick(pool, outcome); else setTimeout(() => setTrade({ pool, outcome }), 450); }} />;
      })()}
    </View>
    </PriceFormat.Provider>
  );
}

/** A parlay leg being picked (owner 2026-12-07); name / bet / price as added, used when its bet isn't showing. */
type ParlayPick = { key: string; outcome: number; name: string; bet: string; price: number };
const parlayDrafts = new Map<string, ParlayPick[]>();
/** "Cam · Yes" on a bet with several options (a Yes / No pool's names already say Yes / No; two-sided bets keep their wording). */
const pickName = (pool: Pool, outcome: number) => pool.outcomes.length > 2 ? `${pool.outcomes[outcome]} Yes` : pool.outcomes[outcome] ?? "—";

/** Net trip (owner 2026-12-02): a scoring bet's card with a Gross | Net switch when it comes both ways. */
type PlayerTap = { tappable: (name: string) => boolean; onPress?: (name: string) => void };
type OpenBet = (title: string, items: { label: string; pool: Pool }[], focus?: { key: string; outcome: number }, h2h?: HeadToHeadInfo, more?: { matchup?: [string, string]; after?: SheetExtra[] }) => void;
/** One bet of a shared box, on its switch. */
type BoxOption = { label: string; on: boolean; pick: () => void };
function ScoringCard({ market: best, alt: bestAlt, worst, worstAlt, ...rest }: { linesLabel?: string; heading?: string; options?: BoxOption[]; market: Market; /** "Day 2" / "Round 3": the day or round this box is showing, when the bet has no whole-trip version. */ periodNote?: string;
  /** For the glass box: its place in the list (its corner colour), when it starts, and the coins bet per pool. */ place?: number; whenText?: string; volume?: Record<string, number[]>; /** A stat lines box: only these stats. */ onlyStats?: StatKey[]; alt?: Market; worst?: Market; worstAlt?: (w: Market) => Market | undefined; spread?: Market; matchAt?: number; teamColors?: [string, string]; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void; player?: PlayerTap; onOpen?: OpenBet; locked?: (pool: Pool, outcome: number) => boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [choice, setChoice] = useState<"gross" | "net">(best.bet === "individualWinner" ? "net" : "gross");
  // Best / worst (owner 2026-12-15): the switch's two sides, underlined like Gross | Net.
  const [worstSide, setWorstSide] = useState(false);
  const words = WORST_OF[best.bet];
  const market = worst && worstSide ? worst : best;
  const alt = worst && worstSide ? worstAlt?.(worst) : bestAlt;
  const sides = worst && words ? <View style={styles.underTabs} accessibilityRole="tablist" accessibilityLabel={`${words[1]} or ${words[2]}`}>
    {[false, true].map((w) => <Pressable key={String(w)} accessibilityRole="tab" accessibilityState={{ selected: worstSide === w }} onPress={() => setWorstSide(w)} style={styles.underTab}>
      <Text style={[styles.tabText, worstSide === w && styles.tabTextOn]}>{w ? words[2] : words[1]}</Text>
      <View style={[styles.tabLine, worstSide === w && styles.tabLineOn]} />
    </Pressable>)}
  </View> : null;
  const title = worst && words ? words[3] : undefined;
  if (!alt) return <MarketCard key={marketKey(market)} market={market} toggle={sides} title={title} {...rest} spread={market === best ? rest.spread : undefined} />;
  // The default version is net for Individual Winner (alt = gross) and gross for the rest (alt = net).
  const active = choice === alt.variant ? alt : market;
  const net = active === alt ? alt.variant === "net" : market.bet === "individualWinner";
  // No pills on the cards (owner 2026-12-07): the chosen one is underlined, like the Stats picker.
  const toggle = <View style={styles.underTabs} accessibilityRole="tablist" accessibilityLabel="Gross or net">
    {(["gross", "net"] as const).map((id) => <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: choice === id }} onPress={() => setChoice(id)} style={styles.underTab}>
      <Text style={[styles.tabText, choice === id && styles.tabTextOn]}>{id === "gross" ? "Gross" : "Net"}</Text>
      <View style={[styles.tabLine, choice === id && styles.tabLineOn]} />
    </Pressable>)}
  </View>;
  return <MarketCard key={marketKey(active)} market={active} toggle={<>{sides}{toggle}</>} net={net} title={title} {...rest} spread={market === best ? rest.spread : undefined} />;
}

/** One bet's card (same layout rules as the website: a moneyline's spread sits under it; long player lists show the top 3). */
/** `locked`: a side you can't buy (betting on yourself to do worse, owner 2026-12-08): shows 🔒 and can't be tapped. */
function MarketCard({ heading, options, market, spread, matchAt, teamColors, pools, onPick, toggle, net = false, player, onOpen, locked, title, periodNote, place, whenText, volume, onlyStats, linesLabel }: { /** What the lines count, over the names (owner 2026-12-30: "Trip Birdies"). */ linesLabel?: string; heading?: string; options?: BoxOption[]; title?: string; periodNote?: string; place?: number; whenText?: string; volume?: Record<string, number[]>; onlyStats?: StatKey[]; market: Market; /** A match bet: only this match, as its own card. */ matchAt?: number; teamColors?: [string, string]; spread?: Market; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void; toggle?: ReactNode; net?: boolean; player?: PlayerTap; onOpen?: OpenBet; locked?: (pool: Pool, outcome: number) => boolean }) {
  const isLocked = (pool: Pool, outcome: number) => !!pool.done || !!pool.locked || !canBuy(pool.chances[outcome]) || !!locked?.(pool, outcome);
  // A decided bet (owner 2026-12-21): the winning box lit up, everything else dimmed; no more betting on it.
  const won = (pool: Pool, outcome: number) => !!pool.done && pool.chances[outcome] > 1 - 1e-9;
  const settled = (pool: Pool, outcome: number) => pool.done ? (won(pool, outcome) ? styles.wonBox : styles.offLimits) : null;
  const shownPrice = (pool: Pool, outcome: number) => pool.done ? (won(pool, outcome) ? "Won" : "–") : !canBuy(pool.chances[outcome]) ? "–" : pool.locked || locked?.(pool, outcome) ? "🔒" : pct(pool.chances[outcome]);
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glass = useGlass();
  const pct = useContext(PriceFormat); // % or × (the Predict screen's switch)
  // A price (a number) opens the bet slip; anywhere else on the card opens the chart page (owner 2026-12-04).
  // A player's name opens their scores + stats; the rest of the row still picks the bet. A tappable Text (iOS gives it the
  // grey pressed imprint), not a button inside the row's button: that crashed Expo (owner 2026-12-02).
  const nameText = (name: string, inline = false) => {
    const tap = player?.onPress && player.tappable(name) ? player.onPress : undefined;
    return <Text style={[styles.outcomeName, styles.nameCentered, inline && styles.nameInlineText]} numberOfLines={1} suppressHighlighting={false}
      {...(tap ? { onPress: () => tap(name), accessibilityRole: "button" as const, accessibilityLabel: `${name}: scores and stats` } : {})}>{name}</Text>;
  };
  const bet = marketKey(market); // where this version's pools live
  const def = betDef(market.bet);
  const [side, setSide] = useState<"most" | "least">("most");
  const [stat, setStat] = useState<StatKey>("gir");
  // The line each wheel sits on (by value, so a live refresh keeps it); none yet = the 50 / 50 line.
  const [ladderLine, setLadderLine] = useState<number | null>(null);
  const [rowLine, setRowLine] = useState<Record<string, number>>({});
  const [marginLine, setMarginLine] = useState<Record<string, number>>({}); // each match's Ends By line (by value), per side
  const [endSide, setEndSide] = useState<Record<string, 0 | 1>>({}); // each match's Ends By team (owner 2026-12-20: the underdog too)
  const [expanded, setExpanded] = useState(false);
  const tappedRow = useRef<Pool | null>(null); // the player line under the finger (cleared at each new touch on the card)
  // Head To Head: the two players (ids), and which name is being picked.
  const [h2h, setH2h] = useState<{ a: string | null; b: string | null; picking: "a" | "b" | null }>({ a: null, b: null, picking: null });
  const topThree = (items: ReactNode[]) => items.length <= 3 ? items : <>
    {expanded ? items : items.slice(0, 3)}
    <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={styles.showAll}><Text style={styles.link}>{expanded ? "Show top 3" : `Show all ${items.length}`}</Text></Pressable>
  </>;
  // One pick (owner 2026-12-24, every box like Team Winner's): its name, a bar graph of its chance under it (from the
  // name's left edge to 20pt before the price; the filled part is its % of that width, no track behind it), and the price
  // in a pill. The pill opens the buy keypad; a player's name opens their scores and stats.
  const row = (pool: Pool, outcome: number, label: string, key: string | number, color?: string) => {
    const lock = isLocked(pool, outcome), tap = player?.onPress && player.tappable(label) ? player.onPress : undefined;
    return <View key={key} style={[styles.winnerTeam, !!pool.done && !won(pool, outcome) && styles.winnerDim]}>
      <View style={styles.winnerNameWrap}>
        <Text style={styles.winnerName} numberOfLines={1} suppressHighlighting={false}
          {...(tap ? { onPress: () => tap(label), accessibilityRole: "button" as const, accessibilityLabel: `${label}: scores and stats` } : {})}>{label}</Text>
        <View style={styles.winnerTrack}>
          <View style={[styles.winnerFill, { width: `${Math.round(Math.max(0, Math.min(1, pool.chances[outcome])) * 100)}%`, backgroundColor: color ?? TAN }]} />
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${lock ? "locked" : pct(pool.chances[outcome])}`} disabled={lock} hitSlop={6} onPress={() => onPick(pool, outcome)}
        style={({ pressed }) => [styles.winnerPill, won(pool, outcome) && styles.winnerWon, pressed && { opacity: 0.6 }]}>
        <Text style={styles.winnerPrice}>{shownPrice(pool, outcome)}</Text>
      </Pressable>
    </View>;
  };
  // Yes (green) / No (red) side by side, label then price (website .pair .yes / .no).
  const pair = (pool: Pool, labels: [string, string]) => <View style={styles.pair}>
    {[0, 1].map((i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${labels[i]} ${isLocked(pool, i) ? "locked" : pct(pool.chances[i])}`} disabled={isLocked(pool, i)} onPress={() => onPick(pool, i)} style={[styles.pairButton, i === 1 ? styles.no : styles.yes, settled(pool, i)]}>
      <Text style={[styles.pairLabel, { color: i === 1 ? "#ffd0d0" : "#bff0cd" }]} numberOfLines={1}>{labels[i]}</Text>
      <Text style={[styles.pairPrice, { color: i === 1 ? "#ffd0d0" : "#bff0cd" }]}>{shownPrice(pool, i)}</Text>
    </Pressable>)}
  </View>;
  // Player over / unders (owner 2026-12-03: small, sleek, obvious): one slim row per player under a single header —
  // name | ‹ line › | Over % | Under %. The arrows move that player's line (every line ends in .5); tap a % to bet.
  const lineHeader = (scope: string) => <View style={styles.lineRow}>
    <Text style={[styles.colHead, styles.lineName, { textAlign: "left" }]} numberOfLines={1}>{scope}</Text>
    <Text style={[styles.colHead, styles.lineCell]}>Line</Text>
    <Text style={[styles.colHead, styles.priceCell]}>Over</Text>
    <Text style={[styles.colHead, styles.priceCell]}>Under</Text>
  </View>;
  // `par` set = shown to par (Player Score Trip, owner 2026-12-03); the line values and pools stay strokes.
  const lineRows = (rows: PlayerLine[], keyOf: (r: PlayerLine, line: number) => string, group: string, par?: number) => rows.map((r) => {
    const lines = rowLines(r), id = `${group}:${r.id}`;
    const found = lines.findIndex((l) => l.line === rowLine[id]);
    const index = found >= 0 ? found : Math.max(0, lines.findIndex((l) => l.line === r.line));
    const line = lines[index].line, pool = pools.get(keyOf(r, line));
    if (!pool) return null; // never crash the screen over one row whose prices can't be found
    const shown = par !== undefined ? toParText(line - par) : String(line);
    const soFar = par !== undefined && r.parSoFar !== undefined ? toParText(r.count - r.parSoFar) : String(r.count);
    const move = (step: number) => { const next = lines[index + step]; if (next) setRowLine((m) => ({ ...m, [id]: next.line })); };
    const price = (o: 0 | 1) => <Pressable accessibilityRole="button" accessibilityLabel={`${r.name} ${o ? "under" : "over"} ${shown}, ${isLocked(pool, o) ? "locked" : pct(pool.chances[o])}`} disabled={isLocked(pool, o)} onPress={() => onPick(pool, o)}
      style={[styles.priceCell, styles.priceChip, o ? styles.no : styles.yes, settled(pool, o)]}>
      <Text style={[styles.priceText, { color: o ? "#ffd0d0" : "#bff0cd" }]}>{shownPrice(pool, o)}</Text>
    </Pressable>;
    // A tap on this row opens the page on this player and the line showing (owner 2026-12-29), not on the first player.
    return <View key={r.id} style={styles.lineRow} onStartShouldSetResponderCapture={() => { tappedRow.current = pool; return false; }}>
      {/* "N so far" sits beside the name, not under it, so the name stays centered in the row (owner 2026-12-07). */}
      <View style={[styles.lineName, styles.nameInline]}>{nameText(r.name, true)}{r.count > 0 && <Text style={styles.soFar} numberOfLines={1}>{soFar} so far</Text>}</View>
      <View style={[styles.lineCell, styles.lineStep]} accessible accessibilityRole="adjustable" accessibilityLabel={`${r.name} line ${shown}`}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => move(e.nativeEvent.actionName === "increment" ? 1 : -1)}>
        <Pressable hitSlop={8} disabled={index <= 0} onPress={() => move(-1)} importantForAccessibility="no"><Text style={[styles.lineArrow, index <= 0 && styles.lineArrowOff]}>‹</Text></Pressable>
        <Text style={styles.lineValue}>{shown}</Text>
        <Pressable hitSlop={8} disabled={index >= lines.length - 1} onPress={() => move(1)} importantForAccessibility="no"><Text style={[styles.lineArrow, index >= lines.length - 1 && styles.lineArrowOff]}>›</Text></Pressable>
      </View>
      {price(0)}
      {price(1)}
    </View>;
  });
  // Every switch on the cards (owner 2026-12-07): no pill, the chosen one underlined.
  const switcher = <T extends string>(items: [T, string][], value: T, set: (v: T) => void, label: string) => <View style={styles.underTabs} accessibilityRole="tablist" accessibilityLabel={label}>
    {items.map(([id, text]) => <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: value === id }} onPress={() => set(id)} style={styles.underTab}>
      <Text style={[styles.tabText, value === id && styles.tabTextOn]} numberOfLines={1}>{text}</Text>
      <View style={[styles.tabLine, value === id && styles.tabLineOn]} />
    </Pressable>)}
  </View>;

  const spreadMarket = market.kind === "spread" ? market : spread?.kind === "spread" ? spread : null;
  const spreadLines = spreadMarket?.lines ?? [];
  const [spreadIndex, setSpreadIndex] = useState(() => Math.max(0, spreadLines.findIndex((l) => l.spread === spreadMarket?.defaultSpread)));
  const spreadBody = spreadMarket && spreadLines.length > 0 ? (() => {
    const index = Math.min(spreadIndex, spreadLines.length - 1), line = spreadLines[index];
    const pool = pools.get(`${marketKey(spreadMarket)}:${line.spread}`)!;
    return <>
      {/* Same swipe wheel as Head To Head's spread (owner 2026-12-08). */}
      <Text style={styles.wheelWord}>{spreadMarket.teams[0]} spread</Text>
      <LineWheel label={`${spreadMarket.teams[0]} spread`} labels={spreadLines.map((l) => l.spread > 0 ? `+${l.spread}` : String(l.spread))} index={index} onChange={setSpreadIndex} />
      {pair(pool, [pool.outcomes[0], pool.outcomes[1]])}
    </>;
  })() : null;

  let body: ReactNode;
  let h2hPool: Pool | undefined; // the two players' winner bet (what the chart shows)
  let h2hPlayers: [string, string] | undefined; // its two players, for its page
  if (market.kind === "outcomes") {
    const pool = pools.get(bet)!;
    // Team Winner: each team's bar in its colour, Tie plain white (its spread, points and the rest are inside its pick page).
    const tieAt = pool.outcomes.findIndex((o) => o === "Tie"), teamBet = market.bet === "teamWinner";
    const colorOf = (i: number) => !teamBet ? undefined : i === tieAt ? white(0.45) : teamColors?.[tieAt >= 0 && i > tieAt ? i - 1 : i];
    // Best odds at the top (owner 2026-12-24: "7&6 should be at the top, then 8&7"), so the top 3 are the likeliest. Team Winner keeps its teams' order.
    body = topThree((teamBet ? pool.outcomes.map((_, i) => i) : bestFirst(pool.chances).filter((i) => market.bet !== "matchMargin" || pool.chances[i] > 0)).map((i) => row(pool, i, pool.outcomes[i], i, colorOf(i))));
  } else if (market.kind === "twoSided") {
    const pool = pools.get(`${bet}:${side}`)!;
    body = <>{switcher([["most", "Most"], ["least", "Fewest"]], side, setSide, "Most or fewest")}{topThree(bestFirst(pool.chances).map((i) => row(pool, i, pool.outcomes[i], `${side}-${i}`)))}</>;
  } else if (market.kind === "ladder" && !market.lines.length) {
    body = <Text style={styles.small}>No open lines: this one is as good as decided.</Text>;
  } else if (market.kind === "ladder") {
    const found = market.lines.findIndex((l) => l.line === ladderLine);
    const index = found >= 0 ? found : market.lines.reduce((best, l, i) => Math.abs(l.chance - 0.5) < Math.abs(market.lines[best].chance - 0.5) ? i : best, 0);
    const l = market.lines[index], pool = pools.get(`${bet}:${l.line}`)!;
    const word = l.label.split(" ")[0]; // "Under" / "Over"
    body = <>
      <Text style={styles.wheelWord}>{word}</Text>
      <LineWheel label={word} labels={market.lines.map((x) => x.label.slice(word.length + 1))} index={index} onChange={(i) => setLadderLine(market.lines[i].line)} />
      {pair(pool, ["Yes", "No"])}
    </>;
  } else if (market.kind === "spread") body = spreadBody;
  else if (market.kind === "playerLines") body = <>
    {lineHeader(linesLabel ?? periodOf(market))}
    {topThree(lineRows(market.rows, (r, line) => `${bet}:${market.round}:${r.id}:${line}`, "row", market.par))}
  </>;
  else if (market.kind === "statLines") {
    // Only the stats without a box of their own (3-Putts); one stat = no switch.
    const statKeys = onlyStats?.length ? onlyStats : (Object.keys(STAT_LABELS) as StatKey[]), now = statKeys.includes(stat) ? stat : statKeys[0];
    body = <>
      {statKeys.length > 1 && switcher(statKeys.map((k) => [k, STAT_LABELS[k]]), now, setStat, "Stat")}
      {lineHeader(periodOf(market))}
      {topThree(lineRows(market.stats[now], (r, line) => `${bet}${statRound(market.round)}:${now}:${r.id}:${line}`, `${market.round}:${now}`))}
    </>;
  }
  else if (market.kind === "matches") body = <>
    {/* Each match (owner 2026-12-07): Winner, Margin (holes up, ‹ › spread) and each side's Team score for the round's format. */}
    {market.matches.map((m, i) => {
      if (matchAt !== undefined && i !== matchAt) return null;
      const base = `${bet}:${market.round}:${i}`, pool = pools.get(base);
      if (!pool) return null;
      // One match's own box (owner 2026-12-29: the same as Team Winner's): a row per side, then Halved. Its Spread, Ends By
      // and Team Score are on its pick page.
      if (matchAt !== undefined) {
        const { rows: names, teams } = matchSides(m);
        return <View key={i}>{[0, 2, 1].map((o) => row(pool, o, o === 1 ? "Halved" : names[o ? 1 : 0], o, o === 1 ? white(0.45) : teamColors?.[teams[o ? 1 : 0]]))}</View>;
      }
      // Ends By (owner 2026-12-20, in place of Margin): the favourite wins and it's over by hole N ("Team A 16½").
      // Either team (owner 2026-12-20): the favourite first; a side shows only when it has lines to bet.
      const id = `${market.round}:${i}`, endSides = ([0, 1] as const).filter((side) => (m.endsBy?.[side]?.length ?? 0) > 0);
      const fav = endSides.includes(endSide[id] ?? (m.favorite ?? 0)) ? endSide[id] ?? (m.favorite ?? 0) : endSides[0] ?? 0, ends = m.endsBy?.[fav] ?? [];
      const nearHalf = ends.length ? ends.reduce((b, l) => Math.abs(l.chance - 0.5) < Math.abs(b.chance - 0.5) ? l : b).line : undefined;
      const eIndex = Math.max(0, ends.findIndex((l) => l.line === (marginLine[`${id}:${fav}`] ?? nearHalf)));
      const end = ends[eIndex], endPool = end ? pools.get(`${base}:e${fav}:${end.line}`) : undefined;
      const sideName = (side: 0 | 1) => m.sides?.[side]?.teamName ?? (side ? m.right : m.left);
      const endsBlock = end && endPool ? <>
        {endSides.length > 1 ? switcher(endSides.map((side) => [String(side) as "0" | "1", `${sideName(side)} Ends By`]), String(fav) as "0" | "1", (v) => setEndSide((x) => ({ ...x, [id]: Number(v) as 0 | 1 })), "Ends By team")
          : <Text style={styles.wheelWord}>{sideName(fav)} Ends By</Text>}
        <LineWheel label={`${sideName(fav)} ends by`} labels={ends.map((l) => endsByLabel(l.line))} index={eIndex} onChange={(k) => setMarginLine((x) => ({ ...x, [`${id}:${fav}`]: ends[k].line }))} />
        {pair(endPool, [endPool.outcomes[0], endPool.outcomes[1]])}
      </> : null;
      const teamRows: PlayerLine[] = (m.teams ?? []).map((t, side) => ({ id: `t${side}`, name: t.name, line: t.line, over: t.over, count: 0, lines: t.lines }));
      return <View key={i} style={matchAt === undefined ? styles.matchBox : styles.matchOwn}>
        {matchAt === undefined && <View style={styles.matchHead}>
          <Text style={styles.label}>Match {i + 1}{m.format ? <Text style={styles.small}>  {TEAM_SCORING_LABEL[m.format]}</Text> : null}</Text>
          <Text style={styles.small}>{m.status}</Text>
        </View>}
        <View style={styles.pair}>
          {[m.left, "Halved", m.right].map((label, o) => <Pressable key={o} accessibilityRole="button" accessibilityLabel={`${label} ${isLocked(pool, o) ? "locked" : pct(pool.chances[o])}`} disabled={isLocked(pool, o)} onPress={() => onPick(pool, o)} style={[styles.pairButton, o === 1 && styles.pairNo, settled(pool, o)]}>
            <Text style={styles.pairLabel} numberOfLines={2}>{label}</Text><Text style={styles.price}>{shownPrice(pool, o)}</Text>
          </Pressable>)}
        </View>
        {/* Ends By: the same swipe wheel as Head To Head's spread (owner 2026-12-20, in place of Margin). */}
        {endsBlock}
        {teamRows.length > 0 && <>
          {lineHeader(m.format === "stableford" ? "Team points" : "Team score")}
          {lineRows(teamRows, (r, line) => `${base}:${r.id}:${line}`, `m${id}`)}
        </>}
      </View>;
    })}
  </>;
  else if (market.kind === "playerYesNo") body = <>
    <View style={styles.lineRow}>
      <Text style={[styles.colHead, styles.lineName, { textAlign: "left" }]}>Player</Text>
      <Text style={[styles.colHead, styles.priceCell]}>Yes</Text>
      <Text style={[styles.colHead, styles.priceCell]}>No</Text>
    </View>
    {topThree(market.rows.map((r) => {
      const pool = pools.get(`${bet}:${r.id}`)!;
      return <View key={r.id} style={styles.lineRow}>
        <View style={styles.lineName}>{nameText(r.name)}</View>
        {[0, 1].map((o) => <Pressable key={o} accessibilityRole="button" accessibilityLabel={`${r.name} ${o ? "no" : "yes"}, ${isLocked(pool, o) ? "locked" : pct(pool.chances[o])}`} disabled={isLocked(pool, o)} onPress={() => onPick(pool, o)}
          style={[styles.priceCell, styles.priceChip, o ? styles.no : styles.yes, settled(pool, o)]}>
          <Text style={[styles.priceText, { color: o ? "#ffd0d0" : "#bff0cd" }]}>{shownPrice(pool, o)}</Text>
        </Pressable>)}
      </View>;
    }))}
  </>;
  else if (market.kind === "headToHead") {
    // Two name pills (tap one to pick from the list), Today | Trip, the spread wheel, then each side's price.
    const people = [...new Map(market.pairs.flatMap((p) => [[p.a, p.names[0]], [p.b, p.names[1]]] as [string, string][])).entries()].map(([id, name]) => ({ id, name }));
    const a = h2h.a ?? people[0]?.id, b = h2h.b && h2h.b !== a ? h2h.b : people.find((p) => p.id !== a)?.id;
    const pairFound = market.pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
    const pick = (id: string) => setH2h((x) => x.picking === "a" ? { ...x, a: id, b: id === b ? a ?? null : b ?? null, picking: null } : { ...x, b: id, a: id === a ? b ?? null : a ?? null, picking: null });
    // Two drop-down menus (owner 2026-12-03): the chosen name with a ▾; tap to open the player list under it.
    const select = (side: "a" | "b", id: string | undefined) => <Pressable accessibilityRole="combobox" accessibilityLabel={`Player ${side === "a" ? 1 : 2}: ${people.find((p) => p.id === id)?.name ?? "none"}`}
      accessibilityState={{ expanded: h2h.picking === side }} onPress={() => setH2h((x) => ({ ...x, picking: x.picking === side ? null : side }))}
      style={[styles.h2hSelect, glass && styles.glassClear, h2h.picking === side && styles.h2hSelectOpen]}>
      <GlassBacking radius={SELECT_RADIUS} />
      <Text style={styles.h2hSelectText} numberOfLines={1}>{people.find((p) => p.id === id)?.name ?? "Pick"}</Text>
      <Text style={styles.h2hChevron}>{h2h.picking === side ? "▴" : "▾"}</Text>
    </Pressable>;
    const chosen = h2h.picking === "a" ? a : b;
    // The box shows the trip's odds, like every other box; the round's and day's are tabs on the pick page.
    const money = pairFound ? matchupMoney(market, "trip", pairFound, pools) ?? matchupMoney(market, "today", pairFound, pools) : null;
    h2hPool = money?.chart;
    h2hPlayers = pairFound && money ? [pairFound.a, pairFound.b] : undefined;
    // In the order the players are picked above, then the Tie.
    const sides = pairFound && money ? [["a", money.a, pairFound.names[0]], ["b", money.b, pairFound.names[1]]] as const : [];
    const inOrder = pairFound?.a === a ? sides : [...sides].reverse();
    const pickRow = (at: { key: string; outcome: number } | undefined, name: string, key: string, color?: string) => { const p = at && pools.get(at.key); return at && p ? row(p, at.outcome, name, key, color) : null; };
    body = <>
      <View style={styles.h2hRow}>{select("a", a)}<Text style={styles.small}>vs</Text>{select("b", b)}</View>
      {h2h.picking && <View style={[styles.h2hMenu, glass && styles.glassClear]} accessibilityRole="menu">
        <GlassBacking radius={MENU_RADIUS} />
        {people.map((p, i) => <Pressable key={p.id} accessibilityRole="menuitem" accessibilityState={{ selected: p.id === chosen }} onPress={() => pick(p.id)}
          style={({ pressed }) => [styles.h2hOption, i > 0 && styles.h2hOptionLine, pressed && styles.h2hOptionPressed]}>
          <Text style={[styles.h2hOptionText, p.id === chosen && styles.h2hOptionOn]} numberOfLines={1}>{p.name}</Text>
          {p.id === chosen && <Text style={styles.h2hCheck}>✓</Text>}
        </Pressable>)}
      </View>}
      {pairFound && money ? <View>
        {inOrder.map(([key, at, name]) => pickRow(at, name, key))}
        {pickRow(money.tie, "Tie", "tie", white(0.45))}
      </View> : <Text style={styles.small}>Pick two players.</Text>}
    </>;
  }
  else body = pair(pools.get(bet)!, ["Yes", "No"]);

  // Tap the title (owner 2026-12-04): the bet page with its chart. Every pool this card can chart, each with a short label.
  const one = market.kind === "matches" && matchAt !== undefined ? market.matches[matchAt] : undefined;
  const page = betPageOf(market, pools, { spread, matchAt, title, onlyStats });
  const cardTitle = page.title, h2hInfo = page.h2h;
  const chartItems = market.kind === "headToHead" ? (h2hPool ? [{ label: afterScope(h2hPool.title) || def.title, pool: h2hPool }] : []) : page.items;
  // The whole card opens the bet page (owner 2026-12-04: "the cards don't do anything when I press them"). A plain touch
  // handler on the card, not a button: the buttons inside answer first (the deepest touch handler wins), and a scroll
  // takes the touch back, so only a tap on the card itself (title, blurb, gaps) opens it. No button inside a button
  // (that crashed Expo, owner 2026-12-02).
  const canOpen = !!onOpen && chartItems.length > 0;
  const allDecided = chartItems.length > 0 && chartItems.every((x) => x.pool.done);
  const tapStart = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // Every bet's box (owner 2026-12-24: "make all the other ones look like this", after Team Winner's): the match boxes'
  // glass on the trip's colour with a moving glow in the top right corner (GlassGlowBox). Centered: the bet's name, then
  // "Starts", then the day and time. Then its picks, then the coins bet. A price opens the buy keypad; anywhere else on
  // the box opens the pick page.
  const open = (row?: Pool | null) => { if (canOpen) onOpen!(cardTitle, chartItems, row ? { key: row.key, outcome: 0 } : undefined, h2hInfo, h2hPlayers ? { matchup: h2hPlayers } : page.after ? { after: page.after } : undefined); };
  const volumeKeys = [...new Set(chartItems.flatMap((it) => (it.pool.outcomes.length === 2 ? [it.pool.key] : [it.pool.key, ...it.pool.outcomes.map((_, i) => noKey(it.pool.key, i))])))];
  const coinsBet = volumeKeys.reduce((sum, key) => sum + (volume?.[key] ?? []).reduce((x, v) => x + v, 0), 0);
  // A match box: its format, then where the match stands (or its tee time). Any other box: "Starts" (with its day or
  // round when the bet has no whole-trip version), then the day and time written out.
  const overLine = one ? `${one.format ? TEAM_SCORING_LABEL[one.format] : def.title}${net ? ", after handicaps" : ""}` : whenText ? (periodNote ? `${periodNote} starts` : "Starts") : periodNote ?? null;
  const underLine = one ? one.status || whenText : whenText;
  return <GlassGlowBox accent={accentFor(place ?? 0)} style={styles.winnerCard}>
    <View style={styles.winnerInner} onStartShouldSetResponderCapture={() => { tappedRow.current = null; return false; }} onStartShouldSetResponder={() => canOpen} onResponderTerminationRequest={() => true}
      // Only a tap opens the chart (owner 2026-12-08: "the sliders for the spreads don't work, it just pulls up the chart"):
      // a finger that moved (a swipe on a line wheel) doesn't.
      onResponderGrant={(e) => { tapStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, moved: false }; }}
      onResponderMove={(e) => { const t = tapStart.current; if (t && Math.hypot(e.nativeEvent.pageX - t.x, e.nativeEvent.pageY - t.y) > 8) t.moved = true; }}
      onResponderRelease={() => { const moved = tapStart.current?.moved; tapStart.current = null; if (!moved) open(tappedRow.current); }}
      onResponderTerminate={() => { tapStart.current = null; }} accessible={false}>
      <View style={styles.winnerHead} accessible accessibilityRole="button" accessibilityLabel={`${heading ?? cardTitle}: open chart`} onAccessibilityTap={() => open()}>
        <Text style={[styles.winnerTitle, allDecided && styles.winnerDim]}>{heading ?? cardTitle}</Text>
        {!!overLine && <Text style={styles.winnerStarts} numberOfLines={1}>{overLine}</Text>}
        {!!underLine && <Text style={styles.winnerWhen} numberOfLines={1} adjustsFontSizeToFit>{underLine}</Text>}
      </View>
      {options && switcher(options.map((o) => [o.label, o.label]), options.find((o) => o.on)?.label ?? "", (label) => options.find((o) => o.label === label)?.pick(), `${heading ?? cardTitle}: which bet`)}
      {toggle}
      {/* Pick rows sit close (each is 50pt tall); a box with its own controls (a line wheel, an over / under table) gets a little air. */}
      <View style={market.kind === "outcomes" || matchAt !== undefined ? null : styles.winnerBody}>{body}</View>
      <Text style={styles.winnerVol}>Vol {Math.round(coinsBet).toLocaleString()}</Text>
    </View>
  </GlassGlowBox>;
}

const MENU_RADIUS = 14, SELECT_RADIUS = 12;
const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  // Underline tabs (owner 2026-12-17): white words; the picked one bold with a gold line under it.
  paneRow: { flexDirection: "row", alignSelf: "center", gap: 24 },
  paneTab: { paddingVertical: 6, paddingHorizontal: 2, borderBottomWidth: 2, borderBottomColor: "transparent", alignItems: "center" },
  paneTabOn: { borderBottomColor: colors.goldBright },
  paneText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  paneTextOn: { fontFamily: fonts.bold },
  matchesSoon: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white, textAlign: "center", paddingVertical: 24 },
  // TestFlight look (website GolfTripPredict.module.css, compact pass): everything in Spectral, our font (owner 2026-12-21: no Barlow anywhere in Predict).
  wallet: { marginHorizontal: gutter, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  walletLeft: { gap: 6, alignItems: "flex-start" },
  walletRight: { gap: 8, alignItems: "flex-end" },
  // Leaderboard sits level with the "Wallet" title (its line is 30pt tall).
  walletTopLine: { minHeight: 30, alignItems: "center" },
  walletTitle: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 30, color: colors.cream },
  // Owner 2026-12-24: the coins tucked up close under "Wallet"; the space moves below them so the switch stays put.
  walletCoinsRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: -6, marginBottom: 6 },
  walletCoins: { fontFamily: fonts.bold, fontSize: 22, color: TAN, fontVariant: ["tabular-nums"] },
  moneySwitch: { marginHorizontal: 0, marginTop: 2 },
  glassClear: { backgroundColor: "transparent", borderColor: white(0.18) },
  walletStat: { flexDirection: "row", alignItems: "baseline", gap: 7 },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.9, color: withAlpha(colors.avatarGold, 0.85), textTransform: "uppercase" },
  value: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, fontVariant: ["tabular-nums"] },
  note: { fontFamily: fonts.semibold, fontSize: 12, color: white(0.7) },
  error: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 13, color: colors.errorOnMaroon },
  empty: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 14, color: withAlpha(colors.avatarGold, 0.8), textAlign: "center", paddingVertical: 12 },
  tabText: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.3, color: withAlpha(colors.white, 0.7) },
  tabTextOn: { color: colors.cream, textShadowColor: withAlpha(colors.cream, 0.55), textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  tabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  tabLineOn: { backgroundColor: colors.avatarGold },
  // Tighter cards (owner 2026-12-07: organized, less stacked).
  card: { marginHorizontal: gutter, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.toast, borderWidth: 1, borderColor: white(0.12), backgroundColor: white(0.05), gap: 4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  section: { marginHorizontal: gutter, marginTop: 6, fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.8, color: TAN },
  movers: { gap: 10, paddingHorizontal: gutter },
  mover: { width: 150, padding: 10, borderRadius: radius.control, borderWidth: 1, borderColor: white(0.14), backgroundColor: white(0.06), gap: 2 },
  moverBet: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: white(0.7) },
  moverName: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  moverWhat: { fontFamily: fonts.semibold, fontSize: 12, color: white(0.75) },
  moverRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 2 },
  moverPrice: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream, fontVariant: ["tabular-nums"] },
  moverChange: { fontFamily: fonts.bold, fontSize: 13, fontVariant: ["tabular-nums"] },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardInner: { gap: 6 },
  small: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: white(0.7) },
  subhead: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, color: withAlpha(colors.avatarGold, 0.85), textTransform: "uppercase", marginTop: 6 },
  outcome: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40, paddingHorizontal: 10, borderRadius: radius.close, borderWidth: 1, borderColor: white(0.1), backgroundColor: white(0.03) },
  outcomeName: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  nameSlot: { flex: 1, minWidth: 0, alignSelf: "stretch", justifyContent: "center" },
  bar: { width: "30%", height: 6, borderRadius: radius.pill, backgroundColor: white(0.1), overflow: "hidden" },
  barFill: { height: 6, borderRadius: radius.pill, backgroundColor: TAN },
  price: { minWidth: 44, textAlign: "right", fontFamily: fonts.bold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  pair: { flexDirection: "row", gap: 8 },
  pairButton: { flex: 1, flexDirection: "row", minHeight: minTap, padding: 5, borderRadius: radius.close, borderWidth: 1, borderColor: white(0.2), alignItems: "center", justifyContent: "center", gap: 8 },
  pairNo: { borderColor: white(0.12) },
  yes: { borderColor: "rgba(127,211,154,0.5)", backgroundColor: "rgba(127,211,154,0.12)" },
  no: { borderColor: "rgba(255,154,154,0.45)", backgroundColor: "rgba(255,154,154,0.1)" },
  pairLabel: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12, color: colors.cream, textAlign: "center" },
  pairPrice: { fontFamily: fonts.bold, fontSize: 16, fontVariant: ["tabular-nums"] },
  lineRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  h2hRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  periodSelect: { flex: 0, marginHorizontal: gutter },
  stateTag: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: white(0.7) },
  h2hSelect: { flex: 1, minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, paddingHorizontal: 12, borderRadius: SELECT_RADIUS, overflow: "hidden", borderWidth: 1, borderColor: white(0.25), backgroundColor: withAlpha(colors.black, 0.2) },
  h2hSelectOpen: { borderColor: colors.goldBright },
  h2hSelectText: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  h2hChevron: { fontSize: 12, color: colors.goldBright },
  // Above the bets below it; floats just under the Trip · Day · Round switch.
  // Every bet's glass box (owner 2026-12-24, Team Winner's first): sized like Kalshi's game box, light text on the glass.
  winnerCard: { marginHorizontal: gutter },
  winnerInner: { paddingTop: 14, paddingBottom: 12, paddingHorizontal: 16 },
  winnerTitle: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 27, color: colors.cream, textAlign: "center" },
  winnerStarts: { marginTop: 4, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, color: white(0.7), textAlign: "center", textTransform: "uppercase" },
  winnerWhen: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, textAlign: "center" },
  winnerHead: { marginBottom: 8 },
  winnerBody: { gap: 8 },
  winnerTeam: { flexDirection: "row", alignItems: "center", gap: 20, minHeight: 50 },
  winnerNameWrap: { flex: 1, minWidth: 0, gap: 6 },
  winnerName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  // No grey track behind it (owner 2026-12-24): only the filled part shows.
  winnerTrack: { alignSelf: "stretch", height: 4 },
  winnerFill: { height: 4, borderRadius: 2 },
  winnerPill: { minWidth: 76, minHeight: 38, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: white(0.22), backgroundColor: white(0.07), alignItems: "center", justifyContent: "center" },
  // White, not green (owner 2026-12-24).
  winnerPrice: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, fontVariant: ["tabular-nums"] },
  winnerWon: { backgroundColor: withAlpha(defaultColors.avatarGold, 0.18), borderColor: TAN },
  winnerDim: { opacity: 0.4 },
  winnerVol: { marginTop: 6, fontFamily: fonts.semibold, fontSize: 12, color: white(0.7), fontVariant: ["tabular-nums"] },
  // Matches (owner 2026-12-24): a row per round that opens like a drop-down.
  roundRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  roundRow: { minHeight: 48, marginHorizontal: gutter, flexDirection: "row", alignItems: "center", gap: 10 },
  roundDone: { opacity: 0.62 },
  roundName: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  roundOpen: { gap: 10, paddingBottom: 14 },
  h2hMenu: { borderRadius: MENU_RADIUS, borderWidth: 1, borderColor: white(0.2), backgroundColor: withAlpha(colors.black, 0.35), overflow: "hidden" },
  h2hOption: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  h2hOptionLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.15) },
  h2hOptionPressed: { backgroundColor: white(0.08) },
  h2hOptionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  h2hOptionOn: { fontFamily: fonts.bold, color: colors.goldBright },
  h2hCheck: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  lineName: { flex: 1, minWidth: 0, alignSelf: "stretch", justifyContent: "center" },
  lineCell: { width: 78 },
  priceCell: { width: 54 },
  colHead: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: white(0.7), textAlign: "center" },
  // Player names on the cards (owner 2026-12-07: "they sit way too high on their row"): no stretching, centered in the row.
  nameCentered: { flex: 0, textAlignVertical: "center" },
  nameInline: { flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 6 },
  nameInlineText: { flex: 0, flexShrink: 1 },
  soFar: { fontFamily: fonts.regular, fontSize: 11, color: white(0.7) },
  lineStep: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  lineArrow: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 22, color: colors.goldBright, paddingHorizontal: 4 },
  lineArrowOff: { opacity: 0.25 },
  lineValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  priceChip: { height: 32, borderRadius: radius.chip, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  priceText: { fontFamily: fonts.bold, fontSize: 13, fontVariant: ["tabular-nums"] },
  lineWheel: { height: 44, justifyContent: "center" },
  lineSlot: { alignItems: "center", justifyContent: "center" },
  lineNumber: { fontFamily: fonts.semibold, fontSize: 17, textAlign: "center" },
  lineNumberOn: { fontFamily: fonts.bold, fontSize: 22, color: colors.white },
  wheelWord: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1, color: white(0.7) },
  chip: { minHeight: 36, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  switch: { flexDirection: "row", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, padding: 3 },
  blockHeading: { marginHorizontal: gutter, marginTop: 8, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  // No color of its own: the same color as the words it sits in (owner 2026-12-21; was red).
  sideArrow: { fontSize: 13 },
  underTabs: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  underTab: { flex: 1, minHeight: 34, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 },
  liveTag: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.6, color: colors.liveText },
  switchItem: { flex: 1, minHeight: 32, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, paddingHorizontal: 4 },
  showAll: { minHeight: 36, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardLink },
  matchBox: { gap: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  matchOwn: { gap: 8 },
  wonBox: { borderColor: TAN, borderWidth: 2, backgroundColor: withAlpha(defaultColors.avatarGold, 0.18) },
  offLimits: { opacity: 0.3 },
  moneyRow: { flexDirection: "row", gap: 6, alignItems: "stretch" },
  moneyCol: { flex: 1, alignItems: "center", gap: 6 },
  moneyNames: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "flex-end", gap: 1 },
  moneyBox: { alignSelf: "stretch", height: 30, alignItems: "center", justifyContent: "center", borderRadius: radius.chip, borderWidth: 1 },
  moneyHalved: { flex: 0.7 },
  sideTeam: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.5, textTransform: "uppercase", color: white(0.7) },
  sidePlayer: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.white },
  moneyPrice: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: colors.white, fontVariant: ["tabular-nums"] },
  moreBets: { alignSelf: "center", paddingVertical: 6, paddingHorizontal: 12 },
  moreBetsText: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: withAlpha(colors.avatarGold, 0.85) },
  matchHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  position: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  sell: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, justifyContent: "center" },
  sellText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepButton: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  stepArrow: { fontFamily: fonts.bold, fontSize: 26, color: colors.goldBright },
  stepText: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: withAlpha(colors.black, 0.5) },
  sheet: { padding: gutter, gap: 12, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  slip: { paddingHorizontal: gutter, paddingBottom: gutter, gap: 12, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.page, borderTopWidth: 1, borderColor: white(0.12) },
  slipGrab: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, marginTop: 8, backgroundColor: white(0.3) },
  slipBet: { flex: 1, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, color: white(0.7) },
  slipPick: { flexDirection: "row", alignItems: "center", gap: 12 },
  slipName: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  slipPrice: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.close, backgroundColor: "rgba(127,211,154,0.14)", borderWidth: 1, borderColor: "rgba(127,211,154,0.5)" },
  slipPriceText: { fontFamily: fonts.bold, fontSize: 18, color: "#bff0cd", fontVariant: ["tabular-nums"] },
  amountBox: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 64, paddingHorizontal: 16, borderRadius: radius.toast, borderWidth: 1.5, borderColor: white(0.25), backgroundColor: withAlpha(colors.black, 0.25) },
  amountBoxOver: { borderColor: colors.errorOnMaroon },
  amountInput: { flex: 1, fontFamily: fonts.bold, fontSize: 32, color: colors.cream, fontVariant: ["tabular-nums"], paddingVertical: 8 },
  amountUnit: { fontFamily: fonts.semibold, fontSize: 13, color: white(0.7) },
  quick: { flexDirection: "row", gap: 8 },
  quickChip: { flex: 1, minHeight: 38, borderRadius: radius.close, borderWidth: 1, borderColor: white(0.2), backgroundColor: white(0.05), alignItems: "center", justifyContent: "center" },
  quickText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  slipRows: { gap: 6, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.control, backgroundColor: white(0.05) },
  slipRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  slipLabel: { fontFamily: fonts.regular, fontSize: 14, color: white(0.7) },
  slipValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream, fontVariant: ["tabular-nums"] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  buy: { minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  buyText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
});

const defaultStyles = createStyles(defaultColors);
/** The boxes' styles, for a box drawn in another file (Hole Bets). */
export type PredictStyles = typeof defaultStyles;
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
