import { useFocusEffect } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { worseForMe } from "@/lib/platform/predictSelf";
import { PredictTicker, TICKER_HEIGHT, type TickerItem } from "./PredictTicker.tsx";
import { PredictLeaderboardSheet } from "./PredictLeaderboardSheet.tsx";
import * as SecureStore from "expo-secure-store";
import { statsBetCancelled } from "@/lib/platform/predictStats";
import { betDef, marketKey, marketRound, TEAM_SCORING_LABEL, toParText, type BetId, type Market, type SpreadLine, type PlayerLine, type TeamStrokesSetup, type TripMatch, type TripSetup } from "@/lib/platform/predictBets";
import { parseBook, type Book, type Position, type Trade } from "@/lib/platform/predictBook";
import { tripSetupFromPreview } from "@/lib/platform/predictFromPreview";
import { predictProfilesFromJson, type PredictProfiles } from "@/lib/platform/predictProfiles";
import { endsByLabel, headlineKeys, headToHeadKey, periodOf, poolByKey, poolsFor, rowLines, splitNoKey, statRound, type Pool } from "@/lib/platform/predictPools";
import { LEG_MAX, LEG_MIN, legsConflict, namesIn, PARLAY_MAX_LEGS, PARLAY_MIN_LEGS, parlayPrice, type LegInfo } from "@/lib/platform/predictParlay";
import { buyShares, marketPrices, sellValue } from "@/lib/platform/predictMarket";
import { runPredictServer } from "@/lib/platform/predictRun";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STAT_LABELS, type StatKey } from "@/lib/platform/predictStats";
import type { CompetitionStructure } from "@/lib/platform/golfTripNavigation";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { loadingWallet, openWallet, walletTrade, type DeviceWallet, type WalletRequest, type WalletState } from "@/lib/platform/predictWalletClient";
import { apiRaw } from "~/lib/api.ts";
import { useTripSignal } from "~/lib/tripLive.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { PredictCard } from "~/components/PredictGlow.tsx";
import { BallMarker } from "~/components/BallMarker.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { GlassSegments } from "./GlassSegments.tsx";
import { moveLabel, notePrices, PredictBetSheet } from "./PredictBetSheet.tsx";
import { PredictSlipsSheet, type Slip } from "./PredictSlipsSheet.tsx";
import type { PnlRow } from "@/lib/platform/predictLeaderboard";
import { PredictKeypadSheet } from "./PredictKeypadSheet.tsx";
import { PredictParlayBar, useParlayBarHeight } from "./PredictParlayBar.tsx";
import { PredictPlayerSheet } from "./PredictPlayerSheet.tsx";
import { PredictIntro } from "./PredictIntro.tsx";
import { usePredictMoney } from "~/lib/predictMoney.ts";

/**
 * Golf → Predict in the app (website GolfTripPredict, project_specs.md Golf Trips part 2d slice 2 + "Predict follows the
 * account"): a play-only prediction market in Balata Coins. Odds come from the same shared model and seed as the website
 * (the server's odds), so the numbers match. My wallet is saved on my account for this trip, so the website and the phone show
 * the same coins and picks; before the account table is installed it stays on this phone.
 */

/** Website GolfTripPredict colors: tan accent, green "up" / yes, red "down" / no. */
const TAN = "#ede3ad", UP = "#7fd39a", DOWN = "#ff9a9a";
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
      const r = await apiRaw<{ same?: boolean; snapshot?: OddsSnap | null }>(`/api/golf-trips/${tripId}/predict-odds${have ? `?have=${encodeURIComponent(have)}` : ""}`);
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
  // Everyone's bets move the prices (owner 2026-12-04): reload the trip's market when someone bets (owner 2026-12-16: was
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
          // A tenth of a cent counts (owner 2026-12-04: no grey candles right after a bet): the fade after a bet shows minute by minute.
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
/** A chart chip's short label: the line, the player or the side, from the pool. */
function chartLabel(market: Market, pool: Pool, fallback: string): string {
  switch (market.kind) {
    case "playerLines": return pool.outcomes[0].split(" over ")[0];
    case "statLines": return `${pool.outcomes[0].split(" over ")[0]} ${afterScope(pool.title)}`;
    case "playerYesNo": return pool.title.slice(betDef(market.bet).title.length).trim() || fallback;
    case "matches": return afterScope(pool.title) || fallback;
    case "ladder": return pool.title.split(": ").pop() ?? fallback;
    case "spread": return pool.outcomes[0];
    case "twoSided": return pool.key.endsWith(":most") ? "Most" : "Fewest";
    default: return fallback;
  }
}

/** Each tab's sections, in order, with their bets (owner 2026-12-07). */
// Predict's layout (owner 2026-12-08): Team · Individual · Props, then Whole Trip · Day · Round; cards under small headings.
type Group = "Team" | "Individual" | "Props";
type Scope = "trip" | "day" | "round";
const TEAM_BETS = new Set<BetId>(["teamWinner", "teamSpread", "topPointEarner", "bottomPointEarner", "matchMargin", "todayMatches"]);
const PROP_BETS = new Set<BetId>(["birdies", "doubles", "holeInOne", "tripStats", "roundBirdies", "roundDoubles", "roundStats", "greensLeader", "fairwaysLeader", "puttsLeader"]);
/**
 * Every leader bet with its worst side on one card (owner 2026-12-15): the best bet, its worst bet, and the switch's words.
 * A worst bet only shows on its own card when its best bet is off.
 */
// The card's own name (owner 2026-12-15: "Point Earner", not "Highest Point Earner"), then the switch's words.
const WORST_OF: Partial<Record<BetId, [BetId, string, string, string]>> = {
  individualWinner: ["lastPlace", "Winner", "Last", "Individual Finish"], topPointEarner: ["bottomPointEarner", "Highest", "Lowest", "Point Earner"],
  lowTotal: ["highTotalPlayer", "Lowest", "Highest", "Total To Par"], lowRound: ["highRound", "Lowest", "Highest", "Round Of The Trip"],
  lowRoundToday: ["highRoundToday", "Lowest", "Highest", "Round Score"], lowTotalLine: ["highTotal", "Lowest", "Highest", "Total To Par Line"],
};
const BEST_OF = new Map(Object.entries(WORST_OF).map(([best, w]) => [w![0], best as BetId]));
const groupOf = (bet: BetId): Group => TEAM_BETS.has(bet) ? "Team" : PROP_BETS.has(bet) ? "Props" : "Individual";
// One list per group for every filter (owner 2026-12-08: every bet for the Trip, the Day and the Session); a bet that
// doesn't exist for the filter drops out.
const LAYOUT: Record<Group, [string, BetId[]][]> = {
  Team: [["Who Wins", ["teamWinner"]], ["Points", ["topPointEarner", "bottomPointEarner"]], ["Matches", ["todayMatches"]], ["Margins", ["matchMargin"]]],
  // Worst sides sit right after their best bet (they only show alone when the best one is off).
  Individual: [["Who Wins", ["individualWinner", "lastPlace", "lowRoundToday", "highRoundToday", "topThree", "winMargin"]], ["Scores", ["lowTotal", "highTotalPlayer", "lowTotalLine", "highTotal", "tripScore", "roundScore", "frontNine", "backNine"]],
    ["Rounds Of The Trip", ["lowRound", "highRound"]], ["Head To Head", ["headToHead"]]],
  Props: [["Birdies & Doubles", ["birdies", "doubles", "roundBirdies", "roundDoubles"]], ["Stats", ["greensLeader", "fairwaysLeader", "puttsLeader", "tripStats", "roundStats"]], ["Aces", ["holeInOne"]]],
};
/** Same bet scope (trip / a day / a session / a round): for a card's Gross | Net version and Team Winner's spread. */
const sameScope = (a: Market, b: Market) => JSON.stringify(a.span ?? null) === JSON.stringify(b.span ?? null) && marketRound(a) === marketRound(b);
// "Round", not "Session" (owner 2026-12-17: the app says Round everywhere else).
const SCOPE_LABEL: Record<Scope, string> = { trip: "Trip", day: "Day", round: "Round" };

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
  lastPlace: "Last Place", headToHead: "H2H", topPointEarner: "Most Points", bottomPointEarner: "Fewest Points",
  lowTotal: "Low Total", lowRound: "Low Round", lowTotalLine: "Low Total", highTotal: "High Total", highRound: "High Round", tripScore: "Trip Score",
  birdies: "Birdies", doubles: "Doubles+", holeInOne: "Ace", matchMargin: "Match Margin", tripStats: "Trip Stats",
  todayMatches: "Match", roundBirdies: "Birdies", roundDoubles: "Doubles+", lowRoundToday: "Low Round", frontNine: "Front 9",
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
  const r = market.kind === "headToHead" && (pool.key.includes(":trip:") || pool.key.includes(":day:")) ? null : market.kind === "headToHead" ? (market.scoreRound ?? market.round) : marketRound(market);
  // "R2" for a round, "D2" for a day (owner 2026-12-08).
  const prefix = market.span ? `${market.span.kind === "day" ? "D" : "R"}${market.span.kind === "day" ? market.span.n : market.span.n + 1} `
    : market.kind === "headToHead" && pool.key.includes(":day:") ? `D${market.day ?? ""} ` : r === null ? "" : `R${r + 1} `;
  const bet = `${prefix}${SHORT_BET[market.bet]}${market.variant === "net" ? " Net" : ""}`;
  const pick = pool.outcomes[outcome] ?? "";
  const overUnder = pick.match(/^(.*) (over|under) (.+)$/);
  if (overUnder) return { bet, who: overUnder[1], what: `${cap(overUnder[2])} ${overUnder[3]}` };
  switch (market.kind) {
    case "twoSided": return { bet, who: pick, what: pool.key.endsWith(":most") ? "Most" : "Fewest" };
    case "ladder": return { bet, who: pool.title.split(": ").pop() ?? pick, what: pick };
    case "playerYesNo": return { bet, who: pool.title.slice(betDef(market.bet).title.length).trim(), what: pick };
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
export function TripPredict({ tripId, match, structure, off, sample = false, saved = null, me = null, openBet = null, roundDays, teamStrokes = null, teamColors }: { /** Each team's color, for a match's chart lines. */ teamColors?: [string, string]; tripId: string; match: GolfMatchPreview; structure: CompetitionStructure; off: string[]; sample?: boolean; saved?: Record<number, TripMatch[]> | null; me?: string | null; openBet?: { key: string; outcome: number } | null; roundDays?: number[];
  /** Team wins by strokes (owner 2026-12-10). */ teamStrokes?: TeamStrokesSetup | null }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const glass = useGlass();
  const { profiles, settled, loadedAt } = usePredictProfiles(tripId, sample);
  const { markets: ready, changedAt } = useMarkets(tripId, match, structure, profiles, settled, saved, sample, roundDays, teamStrokes);
  const loading = ready === null;
  const markets = useMemo(() => ready ?? [], [ready]);
  const shown = markets.filter((m) => !off.includes(m.bet));
  // The model's chances (sent with every trade), and the house's prices shown everywhere (owner 2026-12-04): the model
  // moved by everyone's bets on the trip (predictMarket.ts).
  const models = useMemo(() => new Map(markets.flatMap(poolsFor).map((p) => [p.key, p])), [markets]);
  const device = useMemo(() => deviceFor(tripId), [tripId]);
  // A sample trip (Building blocks) has no server wallet: its coins stay on this phone.
  const request = useMemo<WalletRequest | null>(() => sample ? null : (method, body) => apiRaw<unknown>(`/api/golf-trips/${tripId}/predict-book`, { method, body }), [tripId, sample]);
  const wallet = usePredictWallet(tripId, request, device);
  const book = wallet.book;
  const pools = useMemo(() => new Map([...models].map(([key, p]) => [key, wallet.flow[key] ? { ...p, chances: marketPrices(p.chances, wallet.flow[key], wallet.liquidity) } : p])), [models, wallet.flow, wallet.liquidity]);
  const tradeOf = (key: string) => poolByKey(models, key)?.chances; // the model's chances for a trade (Yes / No pools too)
  // The live candle's opening price: fully loaded prices only, and only the bets the charts show (each bet's headline lines),
  // not every line on every arrow, so the phone's memory stays small (owner 2026-12-07: a crash while the odds loaded).
  const headline = useMemo(() => [...new Set(markets.flatMap(headlineKeys))], [markets]);
  useEffect(() => { if (!loading && wallet.mode !== "loading") notePrices(headline.flatMap((k) => { const p = pools.get(k); return p ? [p] : []; })); }, [pools, headline, loading, wallet.mode]);
  const [slips, setSlips] = useState(false);
  const [board, setBoard] = useState(false);
  // Someone's slips from the leaderboard (owner 2026-12-08: "click on a name … pull up that person's bet slip"), view only.
  const [viewing, setViewing] = useState<{ name: string; positions: Position[]; stats?: PnlRow } | null>(null);
  // % or × (owner 2026-12-08): the last choice is kept on the phone and used next time, on every trip.
  // Shared by the whole app and kept until switched back, even after logging out (owner 2026-12-21).
  const [money, setMoney] = usePredictMoney();
  const [bet, setBet] = useState<{ title: string; items: { label: string; pool: Pool }[]; focus?: { key: string; outcome: number } } | null>(null);
  // Only once the odds and the wallet (everyone's bets) have both loaded (owner 2026-12-04: after a reload the half-loaded
  // model-only price was sent, then the full price, so the chart showed a rise with no activity).
  useCandleTicks(sample || loading || wallet.mode === "loading" ? null : tripId, shownOf(markets, off), pools, changedAt);
  const [groupPick, setGroup] = useState<Group | null>(null);
  const [teamPane, setTeamPane] = useState<"Matches" | "Overall">("Overall");
  const [scopePick, setScope] = useState<Scope | null>(null);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [pickedRound, setPickedRound] = useState<number | null>(null);
  const [menu, setMenu] = useState<"day" | "round" | null>(null);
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
  const [trade, setTrade] = useState<{ pool: Pool; outcome: number } | null>(null);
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

  // Any wallet's bets valued at today's prices (mine, or someone's from the leaderboard, owner 2026-12-08).
  const valued = (positions: Position[]) => positions.map((pos, index) => {
    // A parlay (owner 2026-12-07): worth its payout × each leg's house price now, multiplied (a leg not showing: its bought price).
    if (pos.legs) {
      const legPools = pos.legs.map((l) => poolByKey(pools, l.key));
      const known = legPools.every((lp, i) => lp && pos.legs![i].outcome < lp.outcomes.length);
      const price = parlayPrice(pos.legs.map((l, i) => known ? legPools[i]!.chances[l.outcome] : l.price));
      return { ...pos, index, pool: undefined, legPools, known, price, value: pos.shares * price };
    }
    const pool = poolByKey(pools, pos.key);
    const model = poolByKey(models, pos.key);
    return { ...pos, index, pool, legPools: undefined, known: true, price: 0, value: model ? sellValue(model.chances, wallet.flow[pos.key] ?? [], wallet.liquidity, pos.outcome, pos.shares) : 0 };
  }).filter((p) => p.pool || p.legs || p.settled);
  const all = valued(book.positions);
  // Paid-out bets (settlement, owner 2026-12-07) stay on Slips as receipts; their coins are already in the balance.
  const open = all.filter((p) => !p.settled);
  const invested = open.reduce((a, p) => a + p.value, 0);
  const profit = book.balance + invested - wallet.granted; // against every coin given: start + round bonuses (owner 2026-12-17)
  // Net trip: a bet's other-way version (variant) isn't its own card; the card switches Gross | Net. Team Spread sits on
  // Team Winner's card.
  const visible = shown.filter((m) => !m.variant && !(m.bet === "teamSpread" && shown.some((x) => x.bet === "teamWinner" && sameScope(x, m)))
    && !(BEST_OF.has(m.bet) && shown.some((x) => x.bet === BEST_OF.get(m.bet) && !x.variant && sameScope(x, m))));
  const worstOf = (m: Market) => { const w = WORST_OF[m.bet]; return w ? shown.find((x) => x.bet === w[0] && !x.variant && sameScope(x, m)) : undefined; };
  // Team · Individual · Props (owner 2026-12-08): a trip without a team (or individual) competition has no such tab.
  const groups = (["Team", "Individual", "Props"] as Group[]).filter((g) => (g !== "Team" || structure.team) && (g !== "Individual" || structure.individual) && visible.some((m) => groupOf(m.bet) === g));
  const group: Group = groupPick && groups.includes(groupPick) ? groupPick : groups[0] ?? "Props";
  const inGroup = visible.filter((m) => groupOf(m.bet) === group);
  // Whole Trip · Day · Round: a round's day from the schedule; Round only when some day has two rounds.
  // Golf days, the first day of competition = Day 1 (owner 2026-12-08: "why does it start on Day 2"), numbered the same way
  // as the odds model's Day bets (lib/platform/predictFromPreview.ts), whatever the trip calendar's day is.
  const dayRank = useMemo(() => roundDays ? [...new Set(roundDays)].sort((a, b) => a - b) : [], [roundDays]);
  const dayOf = (r: number) => roundDays?.[r] !== undefined ? dayRank.indexOf(roundDays[r]) + 1 : r + 1;
  const twoPerDay = !!roundDays && new Set(roundDays).size < roundDays.length;
  // Which filter a card belongs to (owner 2026-12-08): the trip (no tag, no round; Head To Head has trip lines too), a
  // session (its round or a Session tag), a day with two sessions (a Day tag; Head To Head's day). Matches stay in Session.
  const sessionOf = (m: Market): number | null => m.span ? (m.span.kind === "session" ? m.span.n : null) : marketRound(m);
  const tripCards = (m: Market) => (!m.span && marketRound(m) === null) || m.kind === "headToHead";
  const sessionCards = (r: number) => (m: Market) => sessionOf(m) === r || (m.kind === "headToHead" && (m.scoreRound ?? m.round) === r);
  const dayCards = (d: number) => (m: Market) => (m.span?.kind === "day" && m.span.n === d) || (m.kind === "headToHead" && m.day === d);
  // Team lists every round (owner 2026-12-21: "3 rounds prepared but only two show"): a round whose matches aren't set
  // yet has no team bets, and says so, instead of vanishing from the Day / Round lists.
  const roundsHere = [...new Set([...inGroup.map(sessionOf).filter((r): r is number => r !== null), ...(group === "Team" && roundDays ? roundDays.map((_, i) => i) : [])])].sort((a, b) => a - b);
  const daysHere = [...new Set(roundsHere.map(dayOf))].sort((a, b) => a - b);
  const scopes = (["trip", "day", "round"] as Scope[]).filter((sc) => sc === "trip" ? inGroup.some(tripCards) : sc === "day" ? roundsHere.length > 0 : twoPerDay && roundsHere.length > 0);
  const scope: Scope = scopePick && scopes.includes(scopePick) ? scopePick : scopes[0] ?? "trip";
  // The day / round on show: picked, else today's (or the next), else the first.
  // Each session's state (owner 2026-12-08): DONE (everyone finished; greyed out, can't be opened), LIVE (scores in), or
  // UPCOMING. A day: done when all its sessions are, live when any has started, else upcoming.
  const allRounds = roundDays ? roundDays.map((_, i) => i) : roundsHere;
  const finished = (r: number) => markets.some((m) => !m.span && sessionOf(m) === r && m.done);
  const started = (r: number) => Object.values(profiles?.rounds[r]?.holes ?? {}).some((card) => card.some((h) => h != null));
  const sessionState = (r: number): "done" | "live" | "upcoming" => finished(r) ? "done" : started(r) ? "live" : "upcoming";
  const dayState = (d: number): "done" | "live" | "upcoming" => {
    const rs = allRounds.filter((r) => dayOf(r) === d), states = rs.map(sessionState);
    return states.length && states.every((x) => x === "done") ? "done" : states.some((x) => x !== "upcoming") ? "live" : "upcoming";
  };
  // Opens on the live (else the next) session / day; never on a finished one.
  const openRounds = roundsHere.filter((r) => sessionState(r) !== "done");
  const nextRound = openRounds.find((r) => sessionState(r) === "live") ?? openRounds[0] ?? roundsHere[roundsHere.length - 1] ?? 0;
  const openDays = daysHere.filter((d) => dayState(d) !== "done");
  const day = pickedDay !== null && daysHere.includes(pickedDay) ? pickedDay : openDays.find((d) => dayState(d) === "live") ?? openDays[0] ?? dayOf(nextRound);
  const round = pickedRound !== null && roundsHere.includes(pickedRound) ? pickedRound : nextRound;
  const periodDone = scope === "day" ? dayState(day) === "done" : scope === "round" ? sessionState(round) === "done" : false;
  // Only the next one on deck says UPCOMING (owner 2026-12-08); later ones have no tag.
  const deckRound = roundsHere.find((r) => sessionState(r) === "upcoming"), deckDay = daysHere.find((d) => dayState(d) === "upcoming");
  const tagOf = (kind: "day" | "round", n: number) => {
    const state = kind === "day" ? dayState(n) : sessionState(n);
    return state === "upcoming" && n !== (kind === "day" ? deckDay : deckRound) ? null : state;
  };
  const sectionsOf = (keep: (m: Market) => boolean) =>
    LAYOUT[group].map(([title, bets]) => ({ title, cards: bets.flatMap((b) => inGroup.filter((m) => m.bet === b && keep(m))) })).filter((x) => x.cards.length);
  // A day with two sessions: its combined Day bets; a one-session day: that session's bets.
  const dayRounds = roundsHere.filter((r) => dayOf(r) === day);
  // A finished day / session shows nothing (it's over: no more betting on it).
  const blocks = [{ heading: null as string | null, sections: sectionsOf(scope === "trip" ? tripCards : scope === "round" ? sessionCards(round) : dayRounds.length > 1 ? dayCards(day) : sessionCards(dayRounds[0] ?? -1)) }];
  // Team tab with match bets (owner 2026-12-17): two tabs, Matches (the match bets) and Overall (every other Team bet).
  // Owner 2026-12-17: the tabs show even before matches are set; Matches then says when its odds will come.
  const hasMatches = group === "Team" && blocks.some((b) => b.sections.some((x) => x.title === "Matches"));
  // Only on Team with a Day or Session picked (owner 2026-12-17): match bets never live under Trip.
  const pane = group === "Team" && scope !== "trip" ? teamPane : null;
  const shownBlocks = pane ? blocks.map((b) => ({ ...b, sections: b.sections.filter((x) => (x.title === "Matches") === (pane === "Matches")) })) : blocks;
  const inTab = blocks.flatMap((b) => b.sections.flatMap((x) => x.cards));
  // Biggest Movers for this tab: the hour's biggest price moves among this tab's bets (the Round tab: its round).
  const poolOwner = useMemo(() => new Map(markets.flatMap((m) => poolsFor(m).map((p) => [p.key, m] as const))), [markets]);
  // Biggest Movers come from the server (owner 2026-12-07): what each bet moved since the first real change — a round, a
  // score or a bet — in the last 12 hours (lib/platform/predictBookServer.ts loadMovers).
  const allMovers = movers;
  const moverCards = allMovers.flatMap((mv) => {
    const m = poolOwner.get(mv.key), pool = poolByKey(pools, mv.key);
    // A yes / no bet shows once (owner 2026-12-07): its Yes side only — not its No, and not the separate "No" pools.
    const yesOnly = pool && pool.outcomes.length === 2 ? mv.outcome === 0 : true;
    return m && pool && !splitNoKey(mv.key) && yesOnly && !m.variant && mv.outcome < pool.outcomes.length ? [{ ...mv, market: m, pool }] : [];
  });
  // The ticker (owner 2026-12-08): the trip's 10 biggest movers, whatever tab is open.
  const tickerItems: TickerItem[] = moverCards.slice(0, 10).map((mv) => {
    const w = moverWords(mv.market, mv.pool, mv.outcome);
    // Drawn like the bet page's line chart (owner 2026-12-08): the price, ending at the price now.
    const prices = [...(mv.spark ?? [mv.from]), mv.pool.chances[mv.outcome]];
    return { id: `${mv.key}#${mv.outcome}`, bet: w.bet, who: w.who, what: w.what, move: moveLabel(mv.from, mv.pool.chances[mv.outcome], money), spark: prices,
      onPress: () => setBet({ title: betDef(mv.market.bet).title, items: [{ label: mv.pool.title, pool: mv.pool }], focus: { key: mv.pool.key, outcome: mv.outcome } }) };
  });

  // The card a pick belongs to (one leg per card), from its pool key ("No" picks: their Yes pool's card).
  const cardOf = (key: string) => { const m = poolOwner.get(splitNoKey(key)?.base ?? key); return m ? marketKey(m) : key; };
  const priceNow = (key: string, outcome: number, fallback: number) => poolByKey(pools, key)?.chances[outcome] ?? fallback;
  const parlayLegs = parlay.map((l) => { const pool = poolByKey(pools, l.key); return { name: pool ? pickName(pool, l.outcome) : l.name, bet: pool?.title ?? l.bet, price: priceNow(l.key, l.outcome, l.price) }; });
  // Conflicting legs are blocked (owner 2026-12-07): same pick, same player / team in the same round, or a nameless line on the same card.
  const people = [...match.leaderboard.map((r) => r.golfer.name), ...match.sides.map((x) => x.name)];
  const legInfo = (key: string, outcome: number): LegInfo => {
    const pool = poolByKey(pools, key), owner = poolOwner.get(splitNoKey(key)?.base ?? key), round = owner ? marketRound(owner) : null;
    return { key, card: cardOf(key), scope: owner?.span ? `${owner.span.kind[0]}${owner.span.n}` : round === null ? "trip" : `r${round}`, names: pool ? namesIn(`${pool.title} ${pool.outcomes[outcome] ?? ""}`, people) : [] };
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
    setBet({ title: pool.title, items: [{ label: pool.title, pool }], focus: { key: pool.key, outcome: openBet.outcome } });
  }, [openBet, pools]);
  // No betting on yourself to do worse (owner 2026-12-08): those sides show 🔒; any other way in is stopped here.
  const locked = (pool: Pool, outcome: number) => worseForMe(pool.key, outcome, me, pool.outcomes, splitNoKey(pool.key) ? pools.get(splitNoKey(pool.key)!.base)?.outcomes : undefined);
  const pick = (pool: Pool, outcome: number) => {
    if (locked(pool, outcome)) { Alert.alert("Can't bet against yourself"); return; }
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
  const sheetOpen = !!(trade || bet || slips || board || viewing || player || placingParlay) || covered || !onScreen;
  const cents = (p: number) => `${Math.round(p * 100)}¢`;
  const slipFormat = money === "price" ? cents : times;
  const slipsOf = (list: ReturnType<typeof valued>): Slip[] => list.map((p) => p.legs ? {
    id: p.key, index: p.index, at: p.at, paid: p.paid, payout: p.shares, value: p.settled?.pays ?? p.value, canSell: p.known, settled: p.settled,
    lines: p.legs.map((l, i) => ({ name: p.legPools![i] ? pickName(p.legPools![i]!, l.outcome) : "—", bet: p.legPools![i]?.title ?? "", price: l.price })),
  } : {
    id: `${p.index}`, index: p.index, at: p.at, paid: p.paid, payout: p.shares, value: p.settled?.pays ?? p.value, canSell: true, settled: p.settled,
    lines: [{ name: p.pool ? pickName(p.pool, p.outcome) : "—", bet: p.pool?.title ?? "", price: p.shares > 0 ? p.paid / p.shares : 0 }],
  });
  const slipList = slipsOf(all);
  const openSlipsOf = async (id: string, name: string, stats?: PnlRow) => {
    const r = await apiRaw<{ positions?: Position[] }>(`/api/golf-trips/${tripId}/predict-leaderboard?member=${encodeURIComponent(id)}`);
    if (r.status === 200 && Array.isArray(r.body?.positions)) setViewing({ name, positions: r.body!.positions, stats });
    else Alert.alert("Couldn't load their slips");
  };
  const sell = (index: number) => {
    const p = book.positions[index], held = open.find((o) => o.index === index);
    if (!p || !held || wallet.busy) return;
    if (p.legs) {
      const legs = p.legs.map((l) => { const m = tradeOf(l.key); return { key: l.key, outcome: l.outcome, chance: m?.[l.outcome] ?? l.price, ...(m ? { chances: m } : {}), price: priceNow(l.key, l.outcome, l.price) }; });
      void wallet.trade({ kind: "sell", index, key: p.key, chance: held.price, price: held.price, legs, oddsAt: loadedAt });
      return;
    }
    void wallet.trade({ kind: "sell", index, key: p.key, chance: tradeOf(p.key)?.[p.outcome] ?? 0.5, chances: tradeOf(p.key), price: p.shares > 0 ? held.value / p.shares : undefined, oddsAt: loadedAt });
  };
  // Settlement (owner 2026-12-07: "payouts should go to winner, the users shouldn't have to sell"): once a bet is decided
  // (every player finished its round, or the trip), my slips on it pay out by themselves — 1 coin a contract if it won, 0 if
  // it lost, the stake back on a tie (push). A parlay pays when every leg is decided (pushed legs drop out), or ends at 0 as
  // soon as one leg loses. Selling before then still works.
  const settleTried = useRef(new Set<string>());
  useEffect(() => {
    if (loading || wallet.mode === "loading" || wallet.busy) return;
    // Full value, nothing, or a push (owner 2026-12-07): a pick that came true pays 1 a contract, one that didn't pays 0, and
    // a tie is a push — the coins bet come back, no profit. (Works for "No" picks too: a tie leaves No in between as well.)
    // Stats switched off for a bet's round after it was placed (owner 2026-12-09): cancelled, the coins given back.
    const dayRank = roundDays ? [...new Set(roundDays)].sort((a, b) => a - b) : [];
    const statRounds = (profiles?.rounds ?? []).map((r, i) => ({ stats: r.stats, ...(roundDays?.[i] !== undefined ? { day: dayRank.indexOf(roundDays[i]) + 1 } : {}) }));
    const result = (key: string, outcome: number): "won" | "lost" | "push" | null => {
      if (statsBetCancelled(key, statRounds)) return "push";
      const m = poolByKey(models, key);
      if (!m?.done || outcome >= m.chances.length) return null;
      const chance = m.chances[outcome];
      return chance > 1 - 1e-9 ? "won" : chance < 1e-9 ? "lost" : "push";
    };
    const items = book.positions.flatMap((p, index) => {
      if (p.settled || settleTried.current.has(`${p.key}@${p.at}`)) return [];
      // `rate` = coins per contract: won 1, lost 0, a push the price paid (the stake back). A parlay drops its pushed legs:
      // the rest pay at their own odds (all pushed = the stake back).
      let rate: number | null;
      if (p.legs) {
        const results = p.legs.map((l) => result(l.key, l.outcome));
        rate = results.includes("lost") ? 0 : results.includes(null) ? null : parlayPrice(p.legs.filter((_, i) => results[i] === "push").map((l) => l.price));
      } else {
        const r = result(p.key, p.outcome);
        rate = r === null ? null : r === "won" ? 1 : r === "lost" ? 0 : p.shares > 0 ? p.paid / p.shares : 0;
      }
      return rate === null ? [] : [{ index, key: p.key, rate: Math.min(1, Math.max(0, rate)), id: `${p.key}@${p.at}` }];
    });
    if (!items.length) return;
    items.forEach((i) => settleTried.current.add(i.id)); // one try per slip per visit: a refusal doesn't loop
    void wallet.trade({ kind: "settle", items: items.map(({ index, key, rate }) => ({ index, key, rate })) });
  }, [loading, wallet, book.positions, models, profiles, roundDays]);
  const placeParlay = async (spend: number) => {
    const legs = parlay.map((l) => { const m = tradeOf(l.key); return { key: l.key, outcome: l.outcome, chance: m?.[l.outcome] ?? l.price, ...(m ? { chances: m } : {}), price: priceNow(l.key, l.outcome, l.price) }; });
    if (await wallet.trade({ kind: "parlay", legs, spend, oddsAt: loadedAt })) { setParlay([]); setPlacingParlay(false); }
  };

  return (
    <PriceFormat.Provider value={money === "price" ? pct : times}>
    <View style={{ gap: 14, paddingBottom: parlay.length ? barHeight : 0 }}>
      {/* First visit: what Predict and the coins are (owner 2026-12-17); replaces the "Play only" line. */}
      <PredictIntro tripId={tripId} enabled={!sample} />
      {/* TestFlight look: Wallet straight on the page, coins top right, Slips and Profit/Loss on one line under it. */}
      <View style={styles.wallet} accessibilityLabel="Wallet">
        <View style={styles.walletTop}>
          <Text style={styles.walletTitle}>Wallet</Text>
          <View style={styles.walletCoinsRow} accessibilityLabel={`${coins(book.balance)} Balata Coins`}>
            <BallMarker size={20} color={TAN} />
            <Text style={styles.walletCoins}>{wallet.mode === "loading" ? "…" : coins(book.balance)}</Text>
          </View>
        </View>
        <View style={styles.walletStats}>
          {/* Leaderboard first (owner 2026-12-08: everyone on the trip by PnL), then PnL, then Slips. */}
          {!sample && <Pressable accessibilityRole="button" accessibilityLabel="Leaderboard. Open" onPress={() => setBoard(true)} hitSlop={8} style={styles.walletStat}>
            {/* An empty value-sized space so its label lines up with PnL's and Slips' (owner 2026-12-08). */}
            <Text style={styles.label}>Leaderboard</Text><Text style={styles.value} accessibilityElementsHidden> </Text>
          </Pressable>}
          <View style={styles.walletStat}><Text style={styles.label}>PnL</Text><Text style={[styles.value, { color: profit >= 0 ? UP : DOWN }]}>{loading ? "…" : `${profit >= 0 ? "+" : ""}${coins(profit)}`}</Text></View>
          {/* Slips (owner 2026-12-04): how many bets I hold; tap for each one's cost, value now and PnL. */}
          <Pressable accessibilityRole="button" accessibilityLabel={`${open.length} slips. Open`} onPress={() => setSlips(true)} style={styles.walletStat}>
            <Text style={styles.label}>Slips</Text><Text style={styles.value}>{loading ? "…" : open.length}</Text>
          </Pressable>
          <GlassSegments small style={styles.moneySwitch} label="Prices as percent or multiplier" value={money} onPress={setMoney}
            items={[{ id: "price", text: "%" }, { id: "multiple", text: "×" }]} />
        </View>
      </View>
      {wallet.error && <Text style={styles.error} accessibilityRole="alert">{wallet.error}</Text>}

      {/* Team · Individual · Props: Apple Liquid Glass segmented control (owner 2026-12-13; was underline tabs). */}
      <GlassSegments label="Bet groups" value={group} onPress={(g) => { setGroup(g); setMenu(null); }} items={groups.map((g) => ({ id: g, text: g }))} />
      {/* Whole Trip · Day · Round: big headings (the tabs above are underlined); Day and Round open their lists. */}
      {/* Trip · Day · Session (owner 2026-12-08): even thirds across the row, no lines; the chosen one bright, the rest grey. */}
      {/* Owner 2026-12-13: a second glass segmented control. Day / Session are the drop-downs (owner 2026-12-08): the first
          tap picks it and shows a small red arrow, the second opens the list. */}
      {/* The list floats over what's under it, never pushing the bets down (owner 2026-12-21). */}
      {scopes.length > 0 && <View style={styles.scopeWrap}>
      <GlassSegments label="Trip, day or round" value={scope}
        onPress={(sc) => { if (sc !== "trip" && scope === sc) setMenu(menu === sc ? null : sc); else { setScope(sc); setMenu(null); } }}
        items={scopes.map((sc) => ({ id: sc, expanded: sc !== "trip" && scope === sc ? menu === sc : undefined, hint: sc !== "trip" && scope === sc ? "Tap again to choose another" : undefined,
          text: <>{sc === "day" && scope === "day" ? `Day ${day}` : sc === "round" && scope === "round" ? `Round ${round + 1}` : SCOPE_LABEL[sc]}
            {sc !== "trip" && scope === sc && <Text style={styles.sideArrow}> {menu === sc ? "▴" : "▾"}</Text>}</> }))} />
      {/* The list (owner 2026-12-08: "bet on Day 3 on Day 1"): any day or session, LIVE / UPCOMING; finished ones greyed out. */}
      {menu && <View style={[styles.h2hMenu, styles.scopeMenu, glass && styles.glassClear]} accessibilityRole="menu">
        <GlassBacking radius={MENU_RADIUS} />
        {(menu === "day" ? daysHere : roundsHere).map((n, i) => {
          const on = menu === "day" ? n === day : n === round, state = tagOf(menu, n);
          return <Pressable key={n} accessibilityRole="menuitem" accessibilityState={{ selected: on }} onPress={() => { if (menu === "day") setPickedDay(n); else setPickedRound(n); setMenu(null); }}
            style={({ pressed }) => [styles.h2hOption, i > 0 && styles.h2hOptionLine, pressed && styles.h2hOptionPressed]}>
            <Text style={[styles.h2hOptionText, on && styles.h2hOptionOn]}>{menu === "day" ? `Day ${n}` : `Round ${n + 1}`}{state && <Text style={state === "live" ? styles.liveTag : styles.stateTag}>  {state.toUpperCase()}</Text>}</Text>
            {on && <Text style={styles.h2hCheck}>✓</Text>}
          </Pressable>;
        })}
      </View>}
      </View>}

      {pane && <View style={styles.paneRow} accessibilityRole="tablist">
        {(["Overall", "Matches"] as const).map((p) => <Pressable key={p} accessibilityRole="tab" accessibilityState={{ selected: pane === p }} onPress={() => setTeamPane(p)}
          style={[styles.paneTab, pane === p && styles.paneTabOn]}><Text style={[styles.paneText, pane === p && styles.paneTextOn]}>{p}</Text></Pressable>)}
      </View>}
      {pane === "Matches" && !hasMatches && <Text style={styles.matchesSoon}>Odds will show when matches are announced</Text>}
      {shownBlocks.map((block, b) => <View key={block.heading ?? b} style={{ gap: 14 }}>
        {block.heading && <Text style={styles.blockHeading}>{block.heading}</Text>}
        {block.sections.map((sec) => <View key={sec.title} style={{ gap: 10 }}>
          <Text style={styles.section}>{sec.title}</Text>
          {/* A card per match (owner 2026-12-20: the Matches tab looks like the other tabs). */}
          {sec.cards.flatMap((m) => (m.kind === "matches" ? m.matches.map((_, i) => i) : [undefined]).map((at) => <ScoringCard key={`${marketKey(m)}#${at ?? ""}`} matchAt={at} teamColors={teamColors} locked={locked} market={m} alt={shown.find((x) => x.bet === m.bet && x.variant && sameScope(x, m))}
            worst={worstOf(m)} worstAlt={(w) => shown.find((x) => x.bet === w.bet && x.variant && sameScope(x, w))} spread={m.bet === "teamWinner" ? shown.find((x) => x.bet === "teamSpread" && sameScope(x, m)) : undefined} pools={pools} onPick={pick} player={{ tappable, onPress: onPlayer }} onOpen={(title, items, focus) => setBet({ title, items, focus })} />))}
        </View>)}
      </View>)}
      {loading && <Text style={styles.empty} accessibilityRole="text">Working out the odds…</Text>}
      {!loading && !inTab.length && !periodDone && !(pane === "Matches" && !hasMatches) && <Text style={styles.empty}>{group === "Team" && scope !== "trip" ? "Odds will show when matches are announced" : "No bets here yet."}</Text>}
      {/* Room at the bottom so the ticker doesn't cover the last card. */}
      {tickerItems.length > 0 && <View style={{ height: TICKER_HEIGHT }} />}

      {/* My positions moved to the Slips screen (owner 2026-12-04). */}

      {trade && <PredictKeypadSheet title={trade.pool.title} legs={[{ name: pickName(trade.pool, trade.outcome), bet: trade.pool.title, price: trade.pool.chances[trade.outcome] }]}
        balance={book.balance} busy={wallet.busy} error={wallet.error} format={slipFormat}
        payoutFor={(spend) => buyShares(tradeOf(trade.pool.key) ?? trade.pool.chances, wallet.flow[trade.pool.key] ?? [], wallet.liquidity, trade.outcome, spend)}
        onPlace={async (spend) => { const chances = tradeOf(trade.pool.key); const shown = trade.pool.chances[trade.outcome], shares = buyShares(chances ?? trade.pool.chances, wallet.flow[trade.pool.key] ?? [], wallet.liquidity, trade.outcome, spend);
          if (await wallet.trade({ kind: "buy", key: trade.pool.key, outcome: trade.outcome, chance: chances?.[trade.outcome] ?? shown, chances, spend, price: shares > 0 ? spend / shares : shown, oddsAt: loadedAt })) setTrade(null); }}
        onParlay={() => { addLeg(trade.pool, trade.outcome); setTrade(null); }}
        parlayOff={parlayOff} onClose={() => setTrade(null)} />}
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
      {bet && <PredictBetSheet tripId={tripId} sample={sample} title={bet.title} volume={wallet.volume} focus={bet.focus} money={money} teamColors={teamColors} modelOf={(key) => poolByKey(models, key)?.chances}
        items={bet.items.map((it) => ({ ...it, pool: pools.get(it.pool.key) ?? it.pool }))}
        onClose={() => setBet(null)} onBuy={(pool, outcome) => { if (locked(pool, outcome)) { Alert.alert("Can't bet against yourself"); return; } setBet(null); if (parlay.length) pick(pool, outcome); else setTimeout(() => setTrade({ pool, outcome }), 450); }} />}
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
type OpenBet = (title: string, items: { label: string; pool: Pool }[], focus?: { key: string; outcome: number }) => void;
function ScoringCard({ market: best, alt: bestAlt, worst, worstAlt, ...rest }: { market: Market; alt?: Market; worst?: Market; worstAlt?: (w: Market) => Market | undefined; spread?: Market; matchAt?: number; teamColors?: [string, string]; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void; player?: PlayerTap; onOpen?: OpenBet; locked?: (pool: Pool, outcome: number) => boolean }) {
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
function MarketCard({ market, spread, matchAt, teamColors, pools, onPick, toggle, net = false, player, onOpen, locked, title }: { title?: string; market: Market; /** A match bet: only this match, as its own card. */ matchAt?: number; teamColors?: [string, string]; spread?: Market; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void; toggle?: ReactNode; net?: boolean; player?: PlayerTap; onOpen?: OpenBet; locked?: (pool: Pool, outcome: number) => boolean }) {
  const isLocked = (pool: Pool, outcome: number) => !!pool.done || !!locked?.(pool, outcome);
  // A decided bet (owner 2026-12-21): the winning box lit up, everything else dimmed; no more betting on it.
  const won = (pool: Pool, outcome: number) => !!pool.done && pool.chances[outcome] > 1 - 1e-9;
  const settled = (pool: Pool, outcome: number) => pool.done ? (won(pool, outcome) ? styles.wonBox : styles.offLimits) : null;
  const shownPrice = (pool: Pool, outcome: number) => pool.done ? (won(pool, outcome) ? "Won" : "–") : locked?.(pool, outcome) ? "🔒" : pct(pool.chances[outcome]);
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
  const [moreBets, setMoreBets] = useState(false); // a match card's Margin + Team score (owner 2026-12-20: keep the card simple)
  const [side, setSide] = useState<"most" | "least">("most");
  const [stat, setStat] = useState<StatKey>("gir");
  // The line each wheel sits on (by value, so a live refresh keeps it); none yet = the 50 / 50 line.
  const [ladderLine, setLadderLine] = useState<number | null>(null);
  const [rowLine, setRowLine] = useState<Record<string, number>>({});
  const [marginLine, setMarginLine] = useState<Record<string, number>>({}); // each match's Ends By line (by value), per side
  const [endSide, setEndSide] = useState<Record<string, 0 | 1>>({}); // each match's Ends By team (owner 2026-12-20: the underdog too)
  const [expanded, setExpanded] = useState(false);
  // Head To Head: the two players (ids), Today or Trip, A's spread, and which name is being picked.
  const [h2h, setH2h] = useState<{ a: string | null; b: string | null; scope: "today" | "day" | "trip"; spread: number | null; picking: "a" | "b" | null }>({ a: null, b: null, scope: "today", spread: null, picking: null });
  const topThree = (items: ReactNode[]) => items.length <= 3 ? items : <>
    {expanded ? items : items.slice(0, 3)}
    <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={styles.showAll}><Text style={styles.link}>{expanded ? "Show top 3" : `Show all ${items.length}`}</Text></Pressable>
  </>;
  const row = (pool: Pool, outcome: number, label: string, key: string | number) => {
    const price = pool.chances[outcome];
    const lock = isLocked(pool, outcome);
    return <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${label} ${lock ? "locked" : pct(price)}`} disabled={lock} onPress={() => onPick(pool, outcome)} style={[styles.outcome, settled(pool, outcome)]}>
      <View style={styles.nameSlot}>{nameText(label)}</View>
      <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.round(price * 100)}%` }]} /></View>
      <Text style={styles.price}>{shownPrice(pool, outcome)}</Text>
    </Pressable>;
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
    return <View key={r.id} style={styles.lineRow}>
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
    const pool = pools.get(`${spreadMarket.bet}:${line.spread}`)!;
    return <>
      {/* Same swipe wheel as Head To Head's spread (owner 2026-12-08). */}
      <Text style={styles.wheelWord}>{spreadMarket.teams[0]} spread</Text>
      <LineWheel label={`${spreadMarket.teams[0]} spread`} labels={spreadLines.map((l) => l.spread > 0 ? `+${l.spread}` : String(l.spread))} index={index} onChange={setSpreadIndex} />
      {pair(pool, [pool.outcomes[0], pool.outcomes[1]])}
    </>;
  })() : null;

  let body: ReactNode;
  let h2hPool: Pool | undefined; // the Head To Head pool on show (for the chart)
  if (market.kind === "outcomes") {
    const pool = pools.get(bet)!;
    body = <>{spreadBody && <Text style={styles.subhead}>Moneyline</Text>}{topThree(pool.outcomes.map((o, i) => row(pool, i, o, i)))}{spreadBody && <><Text style={styles.subhead}>Spread</Text>{spreadBody}</>}</>;
  } else if (market.kind === "twoSided") {
    const pool = pools.get(`${bet}:${side}`)!;
    body = <>{switcher([["most", "Most"], ["least", "Fewest"]], side, setSide, "Most or fewest")}{topThree(pool.outcomes.map((o, i) => row(pool, i, o, `${side}-${i}`)))}</>;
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
    {lineHeader(periodOf(market))}
    {topThree(lineRows(market.rows, (r, line) => `${bet}:${market.round}:${r.id}:${line}`, "row", market.par))}
  </>;
  else if (market.kind === "statLines") body = <>
    {switcher((Object.keys(STAT_LABELS) as StatKey[]).map((s) => [s, STAT_LABELS[s]]), stat, setStat, "Stat")}
    {lineHeader(periodOf(market))}
    {topThree(lineRows(market.stats[stat], (r, line) => `${bet}${statRound(market.round)}:${stat}:${r.id}:${line}`, `${market.round}:${stat}`))}
  </>;
  else if (market.kind === "matches") body = <>
    {/* Each match (owner 2026-12-07): Winner, Margin (holes up, ‹ › spread) and each side's Team score for the round's format. */}
    {market.matches.map((m, i) => {
      if (matchAt !== undefined && i !== matchAt) return null;
      const base = `${bet}:${market.round}:${i}`, pool = pools.get(base);
      if (!pool) return null;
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
      // One match's own card (owner 2026-12-21: "looks horrible"; laid out like Team Winner & spread): Moneyline rows (each
      // side's team in its color, its players stacked, a bar and the price; then Halved), Ends By right under, Team Score
      // after More Bets.
      if (matchAt !== undefined) {
        const sides = m.sides ?? [{ team: 0 as const, teamName: "Team 1", players: [m.left] }, { team: 1 as const, teamName: "Team 2", players: [m.right] }];
        // Moneyline across (owner 2026-12-21: horizontal, smaller): Team | Halved | Team. The names sit above; only the price
        // is in the bet box under them (owner 2026-12-21: "don't include the names in the betting box").
        const sideCell = (o: 0 | 1 | 2) => {
          const s = o === 1 ? null : sides[o ? 1 : 0], tint = s ? teamColors?.[s.team] ?? TAN : white(0.25), price = pool.chances[o], lock = isLocked(pool, o);
          return <View key={o} style={[styles.moneyCol, !s && styles.moneyHalved]}>
            <View style={[styles.moneyNames, pool.done && !won(pool, o) && styles.offLimits]}>
              {s ? <>
                <Text style={[styles.sideTeam, { color: tint }]} numberOfLines={1}>{s.teamName}</Text>
                {s.players.map((n) => <Text key={n} style={styles.sidePlayer} numberOfLines={1}>{n}</Text>)}
              </> : <Text style={styles.sideTeam}>Halved</Text>}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`${s ? `${s.teamName}: ${s.players.join(" and ")}` : "Halved"}, ${lock ? "locked" : pct(price)}`}
              disabled={lock} onPress={() => onPick(pool, o)} style={({ pressed }) => [styles.moneyBox, { borderColor: tint }, settled(pool, o), pressed && { opacity: 0.7 }]}>
              <Text style={styles.moneyPrice}>{shownPrice(pool, o)}</Text>
            </Pressable>
          </View>;
        };
        return <View key={i} style={styles.matchOwn}>
          <Text style={styles.subhead}>Moneyline</Text>
          <View style={styles.moneyRow}>{sideCell(0)}{sideCell(1)}{sideCell(2)}</View>
          {endsBlock && <><Text style={styles.subhead}>Ends By</Text>{endsBlock}</>}
          {teamRows.length > 0 && <Pressable accessibilityRole="button" onPress={() => setMoreBets((x) => !x)} style={styles.moreBets}>
            <Text style={styles.moreBetsText}>{moreBets ? "Fewer Bets" : "More Bets"}</Text>
          </Pressable>}
          {moreBets && teamRows.length > 0 && <>
            {lineHeader(m.format === "stableford" ? "Team Points" : "Team Score")}
            {lineRows(teamRows.map((r, side) => ({ ...r, name: sides[side]?.teamName ?? r.name })), (r, line) => `${base}:${r.id}:${line}`, `m${id}`)}
          </>}
        </View>;
      }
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
    const lines = (pairFound?.[h2h.scope] as SpreadLine[] | undefined) ?? [];
    const found = lines.findIndex((l) => l.spread === h2h.spread);
    const index = found >= 0 ? found : lines.reduce((best, l, i) => Math.abs(l.chanceA - 0.5) < Math.abs(lines[best].chanceA - 0.5) ? i : best, 0);
    const line = lines[index], sign = (n: number) => n > 0 ? `+${n}` : String(n);
    const pick = (id: string) => setH2h((x) => x.picking === "a" ? { ...x, a: id, b: id === b ? a ?? null : b ?? null, spread: null, picking: null } : { ...x, b: id, a: id === a ? b ?? null : a ?? null, spread: null, picking: null });
    // Two drop-down menus (owner 2026-12-03): the chosen name with a ▾; tap to open the player list under it.
    const select = (side: "a" | "b", id: string | undefined) => <Pressable accessibilityRole="combobox" accessibilityLabel={`Player ${side === "a" ? 1 : 2}: ${people.find((p) => p.id === id)?.name ?? "none"}`}
      accessibilityState={{ expanded: h2h.picking === side }} onPress={() => setH2h((x) => ({ ...x, picking: x.picking === side ? null : side }))}
      style={[styles.h2hSelect, glass && styles.glassClear, h2h.picking === side && styles.h2hSelectOpen]}>
      <GlassBacking radius={SELECT_RADIUS} />
      <Text style={styles.h2hSelectText} numberOfLines={1}>{people.find((p) => p.id === id)?.name ?? "Pick"}</Text>
      <Text style={styles.h2hChevron}>{h2h.picking === side ? "▴" : "▾"}</Text>
    </Pressable>;
    const chosen = h2h.picking === "a" ? a : b;
    const pool = pairFound && line ? pools.get(headToHeadKey(bet, h2h.scope, pairFound, line.spread)) : undefined;
    h2hPool = pool;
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
      {switcher([["today", `Round ${(market.scoreRound ?? market.round) + 1}`], ...(market.day !== undefined ? [["day", `Day ${market.day}`] as ["day", string]] : []), ["trip", "Trip"]], h2h.scope, (scope) => setH2h((x) => ({ ...x, scope, spread: null })), "Session, day or trip")}
      {pairFound && line && pool ? <>
        <Text style={styles.wheelWord}>{pairFound.names[0]} spread</Text>
        <LineWheel label={`${pairFound.names[0]} spread`} labels={lines.map((l) => sign(l.spread))} index={index} onChange={(i) => setH2h((x) => ({ ...x, spread: lines[i].spread }))} />
        {pair(pool, [`${pairFound.names[0]} ${sign(line.spread)}`, `${pairFound.names[1]} ${sign(-line.spread)}`])}
      </> : <Text style={styles.small}>Pick two players.</Text>}
    </>;
  }
  else body = pair(pools.get(bet)!, ["Yes", "No"]);

  // Tap the title (owner 2026-12-04): the bet page with its chart. Every pool this card can chart, each with a short label.
  const one = market.kind === "matches" && matchAt !== undefined ? market.matches[matchAt] : undefined;
  const cardTitle = one ? `Match ${matchAt! + 1}` : spreadBody && market.kind === "outcomes" ? `${title ?? def.title} & spread` : title ?? def.title;
  const oneBase = one && market.kind === "matches" ? `${bet}:${market.round}:${matchAt}` : null;
  const chartItems = market.kind === "headToHead" ? (h2hPool ? [{ label: afterScope(h2hPool.title) || def.title, pool: h2hPool }] : [])
    : headlineKeys(market).filter((key) => !oneBase || key === oneBase || key.startsWith(`${oneBase}:`)).flatMap((key) => { const pool = pools.get(key); return pool ? [{ label: chartLabel(market, pool, def.title), pool }] : []; });
  // The whole card opens the bet page (owner 2026-12-04: "the cards don't do anything when I press them"). A plain touch
  // handler on the card, not a button: the buttons inside answer first (the deepest touch handler wins), and a scroll
  // takes the touch back, so only a tap on the card itself (title, blurb, gaps) opens it. No button inside a button
  // (that crashed Expo, owner 2026-12-02).
  const canOpen = !!onOpen && chartItems.length > 0;
  const allDecided = chartItems.length > 0 && chartItems.every((x) => x.pool.done);
  const tapStart = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  return <PredictCard style={styles.card} accessibilityLabel={def.title}>
    <View style={styles.cardInner} onStartShouldSetResponder={() => canOpen} onResponderTerminationRequest={() => true}
      // Only a tap opens the chart (owner 2026-12-08: "the sliders for the spreads don't work, it just pulls up the chart"):
      // a finger that moved (a swipe on a line wheel) doesn't.
      onResponderGrant={(e) => { tapStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, moved: false }; }}
      onResponderMove={(e) => { const t = tapStart.current; if (t && Math.hypot(e.nativeEvent.pageX - t.x, e.nativeEvent.pageY - t.y) > 8) t.moved = true; }}
      onResponderRelease={() => { const moved = tapStart.current?.moved; tapStart.current = null; if (canOpen && !moved) onOpen!(cardTitle, chartItems); }}
      onResponderTerminate={() => { tapStart.current = null; }}
      accessible={false}>
      <View style={styles.titleRow} accessible accessibilityRole="button" accessibilityLabel={`${cardTitle}: open chart`}
        onAccessibilityTap={() => { if (canOpen) onOpen!(cardTitle, chartItems); }}>
        <Text style={[styles.cardTitle, { flex: 1 }, allDecided && styles.offLimits]}>{cardTitle}</Text>
        {one && <Text style={styles.small}>{one.status}</Text>}
      </View>
      <Text style={[styles.small, allDecided && styles.offLimits]} numberOfLines={1}>{one ? `${one.format ? TEAM_SCORING_LABEL[one.format] : def.title}${net ? ", after handicaps" : ""}` : `${def.blurb}${net ? " After handicaps." : ""}`}</Text>
      {toggle}
      <View style={{ gap: 8, marginTop: 6 }}>{body}</View>
    </View>
  </PredictCard>;
}

// One number's width on the line wheel: room for the longest label ("+12.5") plus clear space either side (owner 2026-12-03).
const slotFor = (labels: string[]) => Math.max(76, Math.max(...labels.map((l) => l.length)) * 15 + 36);

/**
 * The Over / Under line wheel (owner 2026-12-02, like Kalshi): swipe sideways, it snaps to a line. No lines or boxes:
 * the middle number white, the ones beside it faint grey. Tap a side number to move to it.
 * Smooth (owner 2026-12-03): while it moves only the wheel redraws (the white number follows the middle); the card's odds
 * update once it stops on a line, and it always settles exactly centred.
 */
function LineWheel({ label, labels, index, onChange }: { label: string; labels: string[]; index: number; onChange: (i: number) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [width, setWidth] = useState(0);
  const SLOT = slotFor(labels);
  const ref = useRef<ScrollViewInstance>(null);
  const [middle, setMiddle] = useState(index); // the number in the middle right now
  const middleRef = useRef(index);
  const reported = useRef(index); // the last line told to the card
  const lastX = useRef(index * slotFor(labels)), backup = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (backup.current) clearTimeout(backup.current); }, []);
  const clamp = (i: number) => Math.max(0, Math.min(labels.length - 1, i));
  // A tap on a side number (or VoiceOver): glide there and pick it straight away.
  const go = (to: number) => {
    const i = clamp(to);
    ref.current?.scrollTo({ x: i * SLOT, animated: true });
    middleRef.current = i; setMiddle(i);
    if (i !== reported.current) { reported.current = i; onChange(i); }
  };
  // The card moved the line itself (a refresh): put the wheel there. Never fights a swipe in progress.
  useEffect(() => {
    if (index === reported.current) return;
    reported.current = index; middleRef.current = index; setMiddle(index);
    ref.current?.scrollTo({ x: index * SLOT, animated: false });
  }, [index, SLOT]);
  const settle = (x: number) => {
    const i = clamp(Math.round(x / SLOT));
    if (Math.abs(x - i * SLOT) > 0.5) ref.current?.scrollTo({ x: i * SLOT, animated: true }); // land dead centre
    if (i !== middleRef.current) { middleRef.current = i; setMiddle(i); }
    if (i !== reported.current) { reported.current = i; onChange(i); }
  };
  return <View style={styles.lineWheel} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="adjustable" accessibilityLabel={`${label} ${labels[middle]}`}
    accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
    onAccessibilityAction={(e) => go(middle + (e.nativeEvent.actionName === "increment" ? 1 : -1))}>
    {width > 0 && <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false}
      snapToOffsets={labels.map((_, i) => i * SLOT)} snapToStart snapToEnd decelerationRate="fast"
      contentOffset={{ x: index * SLOT, y: 0 }} contentContainerStyle={{ paddingHorizontal: (width - SLOT) / 2 }} scrollEventThrottle={16}
      onScroll={(e) => { lastX.current = e.nativeEvent.contentOffset.x; const i = clamp(Math.round(e.nativeEvent.contentOffset.x / SLOT)); if (i !== middleRef.current) { middleRef.current = i; setMiddle(i); } }}
      // A hard, fast flick sometimes ends without "momentum ended" (owner 2026-12-08: "they freeze up"): settle on what it
      // shows a moment later anyway.
      onScrollEndDrag={(e) => {
        lastX.current = e.nativeEvent.contentOffset.x;
        if (!e.nativeEvent.velocity?.x) { settle(lastX.current); return; }
        if (backup.current) clearTimeout(backup.current);
        backup.current = setTimeout(() => settle(lastX.current), 700);
      }}
      onMomentumScrollBegin={() => { if (backup.current) { clearTimeout(backup.current); backup.current = null; } }}
      onMomentumScrollEnd={(e) => { if (backup.current) { clearTimeout(backup.current); backup.current = null; } settle(e.nativeEvent.contentOffset.x); }}>
      {labels.map((text, i) => {
        const away = Math.abs(i - middle);
        return <View key={i} style={[styles.lineSlot, { width: SLOT }]}>
          <Text numberOfLines={1} onPress={away ? () => go(i) : undefined} style={[styles.lineNumber, away === 0 ? styles.lineNumberOn : { color: away === 1 ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)" }]}>{text}</Text>
        </View>;
      })}
    </ScrollView>}
  </View>;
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
  wallet: { marginHorizontal: gutter, gap: 6 },
  walletTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  walletTitle: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 30, color: colors.cream },
  walletCoinsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  walletCoins: { fontFamily: fonts.bold, fontSize: 22, color: TAN, fontVariant: ["tabular-nums"] },
  walletStats: { flexDirection: "row", alignItems: "center", gap: 22 },
  moneySwitch: { marginLeft: "auto", marginHorizontal: 0 },
  glassClear: { backgroundColor: "transparent", borderColor: white(0.18) },
  walletStat: { flexDirection: "row", alignItems: "baseline", gap: 7 },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.9, color: "rgba(220,196,149,0.85)", textTransform: "uppercase" },
  value: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, fontVariant: ["tabular-nums"] },
  note: { fontFamily: fonts.semibold, fontSize: 12, color: white(0.6) },
  error: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 13, color: colors.errorOnMaroon },
  empty: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 14, color: "rgba(220,196,149,0.8)", textAlign: "center", paddingVertical: 12 },
  tabText: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.3, color: "rgba(255,255,255,0.55)" },
  tabTextOn: { color: colors.cream, textShadowColor: "rgba(251,248,241,0.55)", textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  tabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  tabLineOn: { backgroundColor: colors.avatarGold },
  // Tighter cards (owner 2026-12-07: organized, less stacked).
  card: { marginHorizontal: gutter, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: white(0.12), backgroundColor: white(0.05), gap: 4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  section: { marginHorizontal: gutter, marginTop: 6, fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.8, color: TAN },
  movers: { gap: 10, paddingHorizontal: gutter },
  mover: { width: 150, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: white(0.14), backgroundColor: white(0.06), gap: 2 },
  moverBet: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: white(0.55) },
  moverName: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  moverWhat: { fontFamily: fonts.semibold, fontSize: 12, color: white(0.75) },
  moverRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 2 },
  moverPrice: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream, fontVariant: ["tabular-nums"] },
  moverChange: { fontFamily: fonts.bold, fontSize: 13, fontVariant: ["tabular-nums"] },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardInner: { gap: 6 },
  small: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: white(0.6) },
  subhead: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.1, color: "rgba(220,196,149,0.85)", textTransform: "uppercase", marginTop: 6 },
  outcome: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: white(0.1), backgroundColor: white(0.03) },
  outcomeName: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  nameSlot: { flex: 1, minWidth: 0, alignSelf: "stretch", justifyContent: "center" },
  bar: { width: "30%", height: 6, borderRadius: 999, backgroundColor: white(0.1), overflow: "hidden" },
  barFill: { height: 6, borderRadius: 999, backgroundColor: TAN },
  price: { minWidth: 44, textAlign: "right", fontFamily: fonts.bold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  pair: { flexDirection: "row", gap: 8 },
  pairButton: { flex: 1, flexDirection: "row", minHeight: minTap, padding: 5, borderRadius: 10, borderWidth: 1, borderColor: white(0.2), alignItems: "center", justifyContent: "center", gap: 8 },
  pairNo: { borderColor: white(0.12) },
  yes: { borderColor: "rgba(127,211,154,0.5)", backgroundColor: "rgba(127,211,154,0.12)" },
  no: { borderColor: "rgba(255,154,154,0.45)", backgroundColor: "rgba(255,154,154,0.1)" },
  pairLabel: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12, color: colors.cream, textAlign: "center" },
  pairPrice: { fontFamily: fonts.bold, fontSize: 16, fontVariant: ["tabular-nums"] },
  lineRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  h2hRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  periodSelect: { flex: 0, marginHorizontal: gutter },
  stateTag: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: white(0.5) },
  h2hSelect: { flex: 1, minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, paddingHorizontal: 12, borderRadius: SELECT_RADIUS, overflow: "hidden", borderWidth: 1, borderColor: white(0.25), backgroundColor: "rgba(0,0,0,0.2)" },
  h2hSelectOpen: { borderColor: colors.goldBright },
  h2hSelectText: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  h2hChevron: { fontSize: 12, color: colors.goldBright },
  // Above the bets below it; floats just under the Trip · Day · Round switch.
  scopeWrap: { zIndex: 20, elevation: 20 },
  scopeMenu: { position: "absolute", top: "100%", marginTop: 6, left: gutter, right: gutter, backgroundColor: `${colors.maroon900}f2`, shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  h2hMenu: { borderRadius: MENU_RADIUS, borderWidth: 1, borderColor: white(0.2), backgroundColor: "rgba(0,0,0,0.35)", overflow: "hidden" },
  h2hOption: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  h2hOptionLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.15) },
  h2hOptionPressed: { backgroundColor: white(0.08) },
  h2hOptionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  h2hOptionOn: { fontFamily: fonts.bold, color: colors.goldBright },
  h2hCheck: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  lineName: { flex: 1, minWidth: 0, alignSelf: "stretch", justifyContent: "center" },
  lineCell: { width: 78 },
  priceCell: { width: 54 },
  colHead: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: white(0.45), textAlign: "center" },
  // Player names on the cards (owner 2026-12-07: "they sit way too high on their row"): no stretching, centered in the row.
  nameCentered: { flex: 0, textAlignVertical: "center" },
  nameInline: { flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 6 },
  nameInlineText: { flex: 0, flexShrink: 1 },
  soFar: { fontFamily: fonts.regular, fontSize: 11, color: white(0.5) },
  lineStep: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  lineArrow: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 22, color: colors.goldBright, paddingHorizontal: 4 },
  lineArrowOff: { opacity: 0.25 },
  lineValue: { fontFamily: fonts.bold, fontSize: 15, color: "#fff", fontVariant: ["tabular-nums"] },
  priceChip: { height: 32, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  priceText: { fontFamily: fonts.bold, fontSize: 13, fontVariant: ["tabular-nums"] },
  lineWheel: { height: 44, justifyContent: "center" },
  lineSlot: { alignItems: "center", justifyContent: "center" },
  lineNumber: { fontFamily: fonts.semibold, fontSize: 17, textAlign: "center" },
  lineNumberOn: { fontFamily: fonts.bold, fontSize: 22, color: "#fff" },
  wheelWord: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1, color: white(0.6) },
  chip: { minHeight: 36, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  switch: { flexDirection: "row", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, padding: 3 },
  blockHeading: { marginHorizontal: gutter, marginTop: 8, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  // No color of its own: the same color as the words it sits in (owner 2026-12-21; was red).
  sideArrow: { fontSize: 13 },
  underTabs: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  underTab: { flex: 1, minHeight: 34, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 },
  liveTag: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.6, color: "#ff4d4d" },
  switchItem: { flex: 1, minHeight: 32, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, paddingHorizontal: 4 },
  showAll: { minHeight: 36, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardLink },
  matchBox: { gap: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.12) },
  matchOwn: { gap: 8 },
  wonBox: { borderColor: TAN, borderWidth: 2, backgroundColor: "rgba(237,227,173,0.18)" },
  offLimits: { opacity: 0.3 },
  moneyRow: { flexDirection: "row", gap: 6, alignItems: "stretch" },
  moneyCol: { flex: 1, alignItems: "center", gap: 6 },
  moneyNames: { flex: 1, alignSelf: "stretch", alignItems: "center", justifyContent: "flex-end", gap: 1 },
  moneyBox: { alignSelf: "stretch", height: 30, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1 },
  moneyHalved: { flex: 0.7 },
  sideTeam: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 12, letterSpacing: 0.5, textTransform: "uppercase", color: white(0.6) },
  sidePlayer: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.white },
  moneyPrice: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: colors.white, fontVariant: ["tabular-nums"] },
  moreBets: { alignSelf: "center", paddingVertical: 6, paddingHorizontal: 12 },
  moreBetsText: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: "rgba(220,196,149,0.85)" },
  matchHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  position: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  sell: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, justifyContent: "center" },
  sellText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepButton: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  stepArrow: { fontFamily: fonts.bold, fontSize: 26, color: colors.goldBright },
  stepText: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: { padding: gutter, gap: 12, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, backgroundColor: colors.maroon900 },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  slip: { paddingHorizontal: gutter, paddingBottom: gutter, gap: 12, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.maroon900, borderTopWidth: 1, borderColor: white(0.12) },
  slipGrab: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, marginTop: 8, backgroundColor: white(0.3) },
  slipBet: { flex: 1, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, color: white(0.55) },
  slipPick: { flexDirection: "row", alignItems: "center", gap: 12 },
  slipName: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  slipPrice: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: "rgba(127,211,154,0.14)", borderWidth: 1, borderColor: "rgba(127,211,154,0.5)" },
  slipPriceText: { fontFamily: fonts.bold, fontSize: 18, color: "#bff0cd", fontVariant: ["tabular-nums"] },
  amountBox: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 64, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: white(0.25), backgroundColor: "rgba(0,0,0,0.25)" },
  amountBoxOver: { borderColor: colors.errorOnMaroon },
  amountInput: { flex: 1, fontFamily: fonts.bold, fontSize: 32, color: colors.cream, fontVariant: ["tabular-nums"], paddingVertical: 8 },
  amountUnit: { fontFamily: fonts.semibold, fontSize: 13, color: white(0.5) },
  quick: { flexDirection: "row", gap: 8 },
  quickChip: { flex: 1, minHeight: 38, borderRadius: 10, borderWidth: 1, borderColor: white(0.2), backgroundColor: white(0.05), alignItems: "center", justifyContent: "center" },
  quickText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  slipRows: { gap: 6, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: white(0.05) },
  slipRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  slipLabel: { fontFamily: fonts.regular, fontSize: 14, color: white(0.6) },
  slipValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream, fontVariant: ["tabular-nums"] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  buy: { minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  buyText: { fontFamily: fonts.bold, fontSize: 16, color: colors.maroon900 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
