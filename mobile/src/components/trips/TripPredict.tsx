import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { SymbolView } from "expo-symbols";
import { BET_CATEGORIES, betDef, marketKey, toParText, type BetCategory, type Market, type PlayerLine } from "@/lib/platform/predictBets";
import { parseBook, STARTING_COINS, type Book, type Trade } from "@/lib/platform/predictBook";
import { tripSetupFromPreview } from "@/lib/platform/predictFromPreview";
import { predictProfilesFromJson, type PredictProfiles } from "@/lib/platform/predictProfiles";
import { headlineKeys, headToHeadKey, poolByKey, poolsFor, rowLines, type Pool } from "@/lib/platform/predictPools";
import { buyShares, marketPrices, sellValue } from "@/lib/platform/predictMarket";
import { runPredict } from "@/lib/platform/predictRun";
import { STAT_LABELS, type StatKey } from "@/lib/platform/predictStats";
import type { CompetitionStructure } from "@/lib/platform/golfTripNavigation";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { loadingWallet, openWallet, walletTrade, type DeviceWallet, type WalletRequest, type WalletState } from "@/lib/platform/predictWalletClient";
import { apiRaw } from "~/lib/api.ts";
import { SheetClose } from "~/components/SheetClose.tsx";
import { useDragToClose } from "~/components/dragToClose.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";
import { notePrices, PredictBetSheet } from "./PredictBetSheet.tsx";
import { PredictSlipsSheet } from "./PredictSlipsSheet.tsx";
import { PredictPlayerSheet } from "./PredictPlayerSheet.tsx";

/**
 * Golf → Predict in the app (website GolfTripPredict, project_specs.md Golf Trips part 2d slice 2 + "Predict follows the
 * account"): a play-only prediction market in Balata Coins. Odds come from the same shared model and seed as the website
 * (runPredict), so the numbers match. My wallet is saved on my account for this trip, so the website and the phone show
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
function usePredictProfiles(tripId: string, sample: boolean): { profiles: PredictProfiles | null; settled: boolean; loadedAt: number } {
  const [profiles, setProfiles] = useState<PredictProfiles | null>(null);
  const [loadedAt, setLoadedAt] = useState(() => Date.now()); // when the odds' data was last fetched (sent with trades)
  // Settled = the first load answered (or failed / took over 5s). The odds wait for it, so the phone works them out
  // once instead of twice in a row (owner 2026-12-02: Expo closed itself in Predict).
  const [settled, setSettled] = useState(sample);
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
    const giveUp = setTimeout(() => { if (live) setSettled(true); }, 5_000);
    const timer = setInterval(() => void load(), 30_000); // live odds (owner 2026-12-04): every 30 seconds
    return () => { live = false; clearTimeout(giveUp); clearInterval(timer); };
  }, [tripId, sample]);
  return { profiles, settled, loadedAt };
}

/** The trip's odds, worked out once after the screen has drawn (the simulation takes a moment), re-run when the scores change. */
function useMarkets(match: GolfMatchPreview, structure: CompetitionStructure, profiles: PredictProfiles | null, settled: boolean): Market[] | null {
  const key = useMemo(() => settled ? JSON.stringify(tripSetupFromPreview(match, structure, {}, profiles)) : "", [match, structure, profiles, settled]);
  const [result, setResult] = useState<{ key: string; markets: Market[] } | null>(null);
  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(() => { try { setResult({ key, markets: runPredict(JSON.parse(key)) }); } catch { /* keep the last odds */ } }, 50);
    return () => clearTimeout(timer);
  }, [key]);
  return result?.markets ?? null;
}

/** My wallet for this trip (lib/platform/predictWalletClient.ts does the work). `device` must be the same object every render. */
function usePredictWallet(tripId: string | null, request: WalletRequest | null, device: DeviceWallet) {
  const [state, setState] = useState<WalletState>(loadingWallet);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    void openWallet(request, device).then((next) => { if (live) setState(next); });
    // Everyone's bets move the prices (owner 2026-12-04): reload the trip's market every minute (a failed reload keeps what's shown).
    const timer = request ? setInterval(() => void openWallet(request, device).then((next) => {
      if (live && next.mode === "account" && !next.error) setState((now) => (now.version <= next.version ? next : now));
    }), 60_000) : null;
    return () => { live = false; if (timer) clearInterval(timer); };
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
function useCandleTicks(tripId: string | null, markets: Market[], pools: Map<string, Pool>) {
  const latest = useRef({ markets, pools });
  latest.current = { markets, pools };
  useEffect(() => {
    if (!tripId) return;
    const sent = new Map<string, number>();
    const send = () => {
      const { markets: list, pools: map } = latest.current;
      // Only prices that moved (a tenth of a cent) since this phone last sent them (1-minute candles: quiet minutes carry the last
      // price forward on the chart, so nothing needs re-sending).
      const ticks = list.flatMap(headlineKeys).flatMap((key) => {
        const pool = map.get(key);
        return pool ? pool.chances.flatMap((price, outcome) => {
          const id = `${key}#${outcome}`, before = sent.get(id);
          // A tenth of a cent counts (owner 2026-12-04: no grey candles right after a bet): the fade after a bet shows minute by minute.
          if (before !== undefined && Math.abs(before - price) < 0.001) return [];
          sent.set(id, price);
          return [{ key, outcome, price: Math.round(price * 10000) / 10000 }];
        }) : [];
      }).slice(0, 400);
      if (ticks.length) void apiRaw(`/api/golf-trips/${tripId}/predict-candles`, { method: "POST", body: { ticks } });
    };
    const first = setTimeout(send, 3000), timer = setInterval(send, 60_000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [tripId]);
}

/** A chart chip's short label: the line, the player or the side, from the pool. */
function chartLabel(market: Market, pool: Pool, fallback: string): string {
  switch (market.kind) {
    case "playerLines": return pool.outcomes[0].split(" over ")[0];
    case "statLines": return `${pool.outcomes[0].split(" over ")[0]} · ${pool.title.split(" · ").pop()}`;
    case "playerYesNo": case "matches": return pool.title.split(" · ").pop() ?? fallback;
    case "ladder": return pool.title.split(": ").pop() ?? fallback;
    case "spread": return pool.outcomes[0];
    case "twoSided": return pool.key.endsWith(":most") ? "Most" : "Fewest";
    default: return fallback;
  }
}

export function TripPredict({ tripId, match, structure, off, sample = false }: { tripId: string; match: GolfMatchPreview; structure: CompetitionStructure; off: string[]; sample?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { profiles, settled, loadedAt } = usePredictProfiles(tripId, sample);
  const ready = useMarkets(match, structure, profiles, settled);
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
  useEffect(() => { if (!loading && wallet.mode !== "loading") notePrices(pools.values()); }, [pools, loading, wallet.mode]); // the live candle's opening price (fully loaded prices only)
  const [slips, setSlips] = useState(false);
  const [money, setMoney] = useState<"price" | "multiple">("price");
  const [bet, setBet] = useState<{ title: string; items: { label: string; pool: Pool }[]; focus?: { key: string; outcome: number } } | null>(null);
  // Only once the odds and the wallet (everyone's bets) have both loaded (owner 2026-12-04: after a reload the half-loaded
  // model-only price was sent, then the full price, so the chart showed a rise with no activity).
  useCandleTicks(sample || loading || wallet.mode === "loading" ? null : tripId, shownOf(markets, off), pools);
  const [tab, setTab] = useState<BetCategory>("Winners");
  const [trade, setTrade] = useState<{ pool: Pool; outcome: number } | null>(null);
  // Tap a player's name (owner 2026-12-02): their scores + stats. Only players with an account (a username).
  const usernames = useMemo(() => new Map(match.leaderboard.flatMap((r) => (r.golfer.username ? [[r.golfer.name, r.golfer.username] as const] : []))), [match.leaderboard]);
  const [player, setPlayer] = useState<string | null>(null);
  const onPlayer = sample ? undefined : (name: string) => { if (usernames.has(name)) setPlayer(name); };
  const tappable = (name: string) => !sample && usernames.has(name);

  const open = book.positions.map((pos, index) => {
    const pool = poolByKey(pools, pos.key);
    const model = poolByKey(models, pos.key);
    return { ...pos, index, pool, value: model ? sellValue(model.chances, wallet.flow[pos.key] ?? [], wallet.liquidity, pos.outcome, pos.shares) : 0 };
  }).filter((p) => p.pool);
  const invested = open.reduce((a, p) => a + p.value, 0);
  const profit = book.balance + invested - STARTING_COINS;
  // Net trip: a bet's other-way version (variant) isn't its own card; the card switches Gross | Net.
  const inTab = shown.filter((m) => !m.variant && betDef(m.bet).category === tab && !(m.bet === "teamSpread" && shown.some((x) => x.bet === "teamWinner")));

  return (
    <PriceFormat.Provider value={money === "price" ? pct : times}>
    <View style={{ gap: 14 }}>
      {/* TestFlight look: Wallet straight on the page, coins top right, Slips and Profit/Loss on one line under it. */}
      <View style={styles.wallet} accessibilityLabel="Wallet">
        <View style={styles.walletTop}>
          <Text style={styles.walletTitle}>Wallet</Text>
          <View style={styles.walletCoinsRow} accessibilityLabel={`${coins(book.balance)} Balata Coins`}>
            <SymbolView name="c.circle" size={20} tintColor={TAN} />
            <Text style={styles.walletCoins}>{wallet.mode === "loading" ? "…" : coins(book.balance)}</Text>
          </View>
        </View>
        <Text style={styles.note}>Balata Coins · play only, no cash value</Text>
        <View style={styles.walletStats}>
          {/* Slips (owner 2026-12-04): how many bets I hold; tap for each one's cost, value now and P&L. */}
          <Pressable accessibilityRole="button" accessibilityLabel={`${open.length} slips. Open`} onPress={() => setSlips(true)} style={styles.walletStat}>
            <Text style={styles.label}>Slips</Text><Text style={styles.value}>{loading ? "…" : open.length}</Text>
          </Pressable>
          <View style={styles.walletStat}><Text style={styles.label}>Profit/Loss</Text><Text style={[styles.value, { color: profit >= 0 ? UP : DOWN }]}>{loading ? "…" : `${profit >= 0 ? "+" : ""}${coins(profit)}`}</Text></View>
          <View style={styles.moneySwitch} accessibilityRole="tablist" accessibilityLabel="Prices as percent or multiplier">
            {(["price", "multiple"] as const).map((m) => (
              <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: money === m }} onPress={() => setMoney(m)} style={[styles.moneyItem, money === m && styles.moneyOn]}>
                <Text style={[styles.moneyText, money === m && styles.moneyTextOn]}>{m === "price" ? "%" : "×"}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      {wallet.error && <Text style={styles.error} accessibilityRole="alert">{wallet.error}</Text>}

      {/* Same underline tabs as the trip page's tabs; the faint line runs edge to edge. */}
      <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Bet categories">
        {BET_CATEGORIES.map((c) => <Pressable key={c} accessibilityRole="tab" accessibilityState={{ selected: tab === c }} onPress={() => setTab(c)} style={styles.tab}>
          <Text style={[styles.tabText, tab === c && styles.tabTextOn]}>{c}</Text>
          <View style={[styles.tabLine, tab === c && styles.tabLineOn]} />
        </Pressable>)}
      </View>

      {inTab.map((m) => <ScoringCard key={m.bet} market={m} alt={shown.find((x) => x.bet === m.bet && x.variant)} spread={m.bet === "teamWinner" ? shown.find((x) => x.bet === "teamSpread") : undefined} pools={pools} onPick={(pool, outcome) => setTrade({ pool, outcome })} player={{ tappable, onPress: onPlayer }} onOpen={(title, items, focus) => setBet({ title, items, focus })} />)}
      {loading && <Text style={styles.empty} accessibilityRole="text">Working out the odds…</Text>}
      {!loading && !inTab.length && <Text style={styles.empty}>No {tab.toLowerCase()} bets are on for this trip.</Text>}

      {/* My positions moved to the Slips screen (owner 2026-12-04). */}

      {trade && <TradeSheet pool={trade.pool} outcome={trade.outcome} balance={book.balance} busy={wallet.busy} error={wallet.error}
        format={money === "price" ? (p) => `${Math.round(p * 100)}¢` : times}
        preview={(spend) => buyShares(tradeOf(trade.pool.key) ?? trade.pool.chances, wallet.flow[trade.pool.key] ?? [], wallet.liquidity, trade.outcome, spend)}
        onBuy={async (spend) => { const chances = tradeOf(trade.pool.key); const shown = trade.pool.chances[trade.outcome], shares = buyShares(chances ?? trade.pool.chances, wallet.flow[trade.pool.key] ?? [], wallet.liquidity, trade.outcome, spend);
          if (await wallet.trade({ kind: "buy", key: trade.pool.key, outcome: trade.outcome, chance: chances?.[trade.outcome] ?? shown, chances, spend, price: shares > 0 ? spend / shares : shown, oddsAt: loadedAt })) setTrade(null); }}
        onClose={() => setTrade(null)} />}
      {slips && <PredictSlipsSheet onClose={() => setSlips(false)}
        slips={open.map((p) => ({ id: `${p.index}`, index: p.index, at: p.at, bet: p.pool!.title, paid: p.paid, bought: p.shares > 0 ? p.paid / p.shares : 0, now: p.pool!.chances[p.outcome], value: p.value,
          // "Cam · Yes" on a bet with several options (a Yes / No pool's names already say Yes / No; two-sided bets keep their wording).
          name: p.pool!.outcomes.length > 2 ? `${p.pool!.outcomes[p.outcome]} · Yes` : p.pool!.outcomes[p.outcome] }))}
        onSell={(index) => { const p = book.positions[index], held = open.find((o) => o.index === index); if (p && !wallet.busy) void wallet.trade({ kind: "sell", index, key: p.key, chance: tradeOf(p.key)?.[p.outcome] ?? 0.5, chances: tradeOf(p.key), price: held && p.shares > 0 ? held.value / p.shares : undefined, oddsAt: loadedAt }); }}
        busy={wallet.busy} />}
      {player && <PredictPlayerSheet name={player} username={usernames.get(player)!} onClose={() => setPlayer(null)} />}
      {bet && <PredictBetSheet tripId={tripId} sample={sample} title={bet.title} volume={wallet.volume} focus={bet.focus} money={money} modelOf={(key) => poolByKey(models, key)?.chances}
        items={bet.items.map((it) => ({ ...it, pool: pools.get(it.pool.key) ?? it.pool }))}
        onClose={() => setBet(null)} onBuy={(pool, outcome) => { setBet(null); setTimeout(() => setTrade({ pool, outcome }), 450); }} />}
    </View>
    </PriceFormat.Provider>
  );
}

/** Net trip (owner 2026-12-02): a scoring bet's card with a Gross | Net switch when it comes both ways. */
type PlayerTap = { tappable: (name: string) => boolean; onPress?: (name: string) => void };
type OpenBet = (title: string, items: { label: string; pool: Pool }[], focus?: { key: string; outcome: number }) => void;
function ScoringCard({ market, alt, ...rest }: { market: Market; alt?: Market; spread?: Market; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void; player?: PlayerTap; onOpen?: OpenBet }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [choice, setChoice] = useState<"gross" | "net">(market.bet === "individualWinner" ? "net" : "gross");
  if (!alt) return <MarketCard market={market} {...rest} />;
  // The default version is net for Individual Winner (alt = gross) and gross for the rest (alt = net).
  const active = choice === alt.variant ? alt : market;
  const net = active === alt ? alt.variant === "net" : market.bet === "individualWinner";
  const toggle = <View style={styles.switch} accessibilityRole="tablist" accessibilityLabel="Gross or net">
    {(["gross", "net"] as const).map((id) => <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: choice === id }} onPress={() => setChoice(id)} style={[styles.switchItem, choice === id && styles.tabOn]}>
      <Text style={[styles.tabText, choice === id && styles.tabTextOn]}>{id === "gross" ? "Gross" : "Net"}</Text>
    </Pressable>)}
  </View>;
  return <MarketCard key={marketKey(active)} market={active} toggle={toggle} net={net} {...rest} />;
}

/** One bet's card (same layout rules as the website: a moneyline's spread sits under it; long player lists show the top 3). */
function MarketCard({ market, spread, pools, onPick, toggle, net = false, player, onOpen }: { market: Market; spread?: Market; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void; toggle?: ReactNode; net?: boolean; player?: PlayerTap; onOpen?: OpenBet }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const pct = useContext(PriceFormat); // % or × (the Predict screen's switch)
  // A price (a number) opens the bet slip; anywhere else on the card opens the chart page (owner 2026-12-04).
  // A player's name opens their scores + stats; the rest of the row still picks the bet. A tappable Text (iOS gives it the
  // grey pressed imprint), not a button inside the row's button: that crashed Expo (owner 2026-12-02).
  const nameText = (name: string) => {
    const tap = player?.onPress && player.tappable(name) ? player.onPress : undefined;
    return <Text style={styles.outcomeName} numberOfLines={1} suppressHighlighting={false}
      {...(tap ? { onPress: () => tap(name), accessibilityRole: "button" as const, accessibilityLabel: `${name}: scores and stats` } : {})}>{name}</Text>;
  };
  const bet = marketKey(market); // where this version's pools live
  const def = betDef(market.bet);
  const [side, setSide] = useState<"most" | "least">("most");
  const [stat, setStat] = useState<StatKey>("gir");
  // The line each wheel sits on (by value, so a live refresh keeps it); none yet = the 50 / 50 line.
  const [ladderLine, setLadderLine] = useState<number | null>(null);
  const [rowLine, setRowLine] = useState<Record<string, number>>({});
  const [expanded, setExpanded] = useState(false);
  // Head To Head: the two players (ids), Today or Trip, A's spread, and which name is being picked.
  const [h2h, setH2h] = useState<{ a: string | null; b: string | null; scope: "today" | "trip"; spread: number | null; picking: "a" | "b" | null }>({ a: null, b: null, scope: "today", spread: null, picking: null });
  const topThree = (items: ReactNode[]) => items.length <= 3 ? items : <>
    {expanded ? items : items.slice(0, 3)}
    <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={styles.showAll}><Text style={styles.link}>{expanded ? "Show top 3" : `Show all ${items.length}`}</Text></Pressable>
  </>;
  const row = (pool: Pool, outcome: number, label: string, key: string | number) => {
    const price = pool.chances[outcome];
    return <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${label} ${pct(price)}`} onPress={() => onPick(pool, outcome)} style={styles.outcome}>
      <View style={styles.nameSlot}>{nameText(label)}</View>
      <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.round(price * 100)}%` }]} /></View>
      <Text style={styles.price}>{pct(price)}</Text>
    </Pressable>;
  };
  // Yes (green) / No (red) side by side, label then price (website .pair .yes / .no).
  const pair = (pool: Pool, labels: [string, string]) => <View style={styles.pair}>
    {[0, 1].map((i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${labels[i]} ${pct(pool.chances[i])}`} onPress={() => onPick(pool, i)} style={[styles.pairButton, i === 1 ? styles.no : styles.yes]}>
      <Text style={[styles.pairLabel, { color: i === 1 ? "#ffd0d0" : "#bff0cd" }]} numberOfLines={1}>{labels[i]}</Text>
      <Text style={[styles.pairPrice, { color: i === 1 ? "#ffd0d0" : "#bff0cd" }]}>{pool.chances[i] < 0.01 ? "<1%" : pool.chances[i] > 0.99 ? ">99%" : pct(pool.chances[i])}</Text>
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
    const line = lines[index].line, pool = pools.get(keyOf(r, line))!;
    const shown = par !== undefined ? toParText(line - par) : String(line);
    const soFar = par !== undefined && r.parSoFar !== undefined ? toParText(r.count - r.parSoFar) : String(r.count);
    const move = (step: number) => { const next = lines[index + step]; if (next) setRowLine((m) => ({ ...m, [id]: next.line })); };
    const price = (o: 0 | 1) => <Pressable accessibilityRole="button" accessibilityLabel={`${r.name} ${o ? "under" : "over"} ${shown}, ${pct(pool.chances[o])}`} onPress={() => onPick(pool, o)}
      style={[styles.priceCell, styles.priceChip, o ? styles.no : styles.yes]}>
      <Text style={[styles.priceText, { color: o ? "#ffd0d0" : "#bff0cd" }]}>{pool.chances[o] < 0.01 ? "<1%" : pool.chances[o] > 0.99 ? ">99%" : pct(pool.chances[o])}</Text>
    </Pressable>;
    return <View key={r.id} style={styles.lineRow}>
      <View style={styles.lineName}>{nameText(r.name)}{r.count > 0 && <Text style={styles.soFar}>{soFar} so far</Text>}</View>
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
  const switcher = <T extends string>(items: [T, string][], value: T, set: (v: T) => void, label: string) => <View style={styles.switch} accessibilityRole="tablist" accessibilityLabel={label}>
    {items.map(([id, text]) => <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: value === id }} onPress={() => set(id)} style={[styles.switchItem, value === id && styles.tabOn]}>
      <Text style={[styles.tabText, value === id && styles.tabTextOn]} numberOfLines={1}>{text}</Text>
    </Pressable>)}
  </View>;

  const spreadMarket = market.kind === "spread" ? market : spread?.kind === "spread" ? spread : null;
  const spreadLines = spreadMarket?.lines ?? [];
  const [spreadIndex, setSpreadIndex] = useState(() => Math.max(0, spreadLines.findIndex((l) => l.spread === spreadMarket?.defaultSpread)));
  const spreadBody = spreadMarket && spreadLines.length > 0 ? (() => {
    const index = Math.min(spreadIndex, spreadLines.length - 1), line = spreadLines[index];
    const pool = pools.get(`${spreadMarket.bet}:${line.spread}`)!;
    return <>
      <View style={styles.spreadHead}><Text style={styles.spreadLabel}>Spread</Text><View style={styles.spreadPill}><Text style={styles.spreadPillText}>{pool.outcomes[0]}</Text></View></View>
      <Wheel label="Spread" labels={spreadLines.map((l) => l.spread > 0 ? `+${l.spread}` : String(l.spread))} index={index} onChange={setSpreadIndex} />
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
    {lineHeader(market.round === null ? "Trip" : `Round ${market.round + 1}`)}
    {topThree(lineRows(market.rows, (r, line) => `${bet}:${market.round}:${r.id}:${line}`, "row", market.par))}
  </>;
  else if (market.kind === "statLines") body = <>
    {switcher((Object.keys(STAT_LABELS) as StatKey[]).map((s) => [s, STAT_LABELS[s]]), stat, setStat, "Stat")}
    {lineHeader(market.round === null ? "Trip" : `Round ${market.round + 1}`)}
    {topThree(lineRows(market.stats[stat], (r, line) => `${bet}:${stat}:${r.id}:${line}`, stat))}
  </>;
  else if (market.kind === "matches") body = <>
    <Text style={styles.small}>Round {market.round + 1} · odds update hole by hole</Text>
    {market.matches.map((m, i) => {
      const pool = pools.get(`${bet}:${market.round}:${i}`)!;
      return <View key={i} style={{ gap: 6 }}>
        <View style={styles.matchHead}><Text style={styles.label}>Match {i + 1}</Text><Text style={styles.small}>{m.status}</Text></View>
        <View style={styles.pair}>
          {[m.left, "Halved", m.right].map((label, o) => <Pressable key={o} accessibilityRole="button" onPress={() => onPick(pool, o)} style={[styles.pairButton, o === 1 && styles.pairNo]}>
            <Text style={styles.pairLabel} numberOfLines={2}>{label}</Text><Text style={styles.price}>{pct(pool.chances[o])}</Text>
          </Pressable>)}
        </View>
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
        {[0, 1].map((o) => <Pressable key={o} accessibilityRole="button" accessibilityLabel={`${r.name} ${o ? "no" : "yes"}, ${pct(pool.chances[o])}`} onPress={() => onPick(pool, o)}
          style={[styles.priceCell, styles.priceChip, o ? styles.no : styles.yes]}>
          <Text style={[styles.priceText, { color: o ? "#ffd0d0" : "#bff0cd" }]}>{pct(pool.chances[o])}</Text>
        </Pressable>)}
      </View>;
    }))}
  </>;
  else if (market.kind === "headToHead") {
    // Two name pills (tap one to pick from the list), Today | Trip, the spread wheel, then each side's price.
    const people = [...new Map(market.pairs.flatMap((p) => [[p.a, p.names[0]], [p.b, p.names[1]]] as [string, string][])).entries()].map(([id, name]) => ({ id, name }));
    const a = h2h.a ?? people[0]?.id, b = h2h.b && h2h.b !== a ? h2h.b : people.find((p) => p.id !== a)?.id;
    const pairFound = market.pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
    const lines = pairFound?.[h2h.scope] ?? [];
    const found = lines.findIndex((l) => l.spread === h2h.spread);
    const index = found >= 0 ? found : lines.reduce((best, l, i) => Math.abs(l.chanceA - 0.5) < Math.abs(lines[best].chanceA - 0.5) ? i : best, 0);
    const line = lines[index], sign = (n: number) => n > 0 ? `+${n}` : String(n);
    const pick = (id: string) => setH2h((x) => x.picking === "a" ? { ...x, a: id, b: id === b ? a ?? null : b ?? null, spread: null, picking: null } : { ...x, b: id, a: id === a ? b ?? null : a ?? null, spread: null, picking: null });
    // Two drop-down menus (owner 2026-12-03): the chosen name with a ▾; tap to open the player list under it.
    const select = (side: "a" | "b", id: string | undefined) => <Pressable accessibilityRole="combobox" accessibilityLabel={`Player ${side === "a" ? 1 : 2}: ${people.find((p) => p.id === id)?.name ?? "none"}`}
      accessibilityState={{ expanded: h2h.picking === side }} onPress={() => setH2h((x) => ({ ...x, picking: x.picking === side ? null : side }))}
      style={[styles.h2hSelect, h2h.picking === side && styles.h2hSelectOpen]}>
      <Text style={styles.h2hSelectText} numberOfLines={1}>{people.find((p) => p.id === id)?.name ?? "Pick"}</Text>
      <Text style={styles.h2hChevron}>{h2h.picking === side ? "▴" : "▾"}</Text>
    </Pressable>;
    const chosen = h2h.picking === "a" ? a : b;
    const pool = pairFound && line ? pools.get(headToHeadKey(bet, h2h.scope, pairFound, line.spread)) : undefined;
    h2hPool = pool;
    body = <>
      <View style={styles.h2hRow}>{select("a", a)}<Text style={styles.small}>vs</Text>{select("b", b)}</View>
      {h2h.picking && <View style={styles.h2hMenu} accessibilityRole="menu">
        {people.map((p, i) => <Pressable key={p.id} accessibilityRole="menuitem" accessibilityState={{ selected: p.id === chosen }} onPress={() => pick(p.id)}
          style={({ pressed }) => [styles.h2hOption, i > 0 && styles.h2hOptionLine, pressed && styles.h2hOptionPressed]}>
          <Text style={[styles.h2hOptionText, p.id === chosen && styles.h2hOptionOn]} numberOfLines={1}>{p.name}</Text>
          {p.id === chosen && <Text style={styles.h2hCheck}>✓</Text>}
        </Pressable>)}
      </View>}
      {switcher([["today", `Round ${market.round + 1}`], ["trip", "Trip"]], h2h.scope, (scope) => setH2h((x) => ({ ...x, scope, spread: null })), "Today or trip")}
      {pairFound && line && pool ? <>
        <Text style={styles.wheelWord}>{pairFound.names[0]} spread</Text>
        <LineWheel label={`${pairFound.names[0]} spread`} labels={lines.map((l) => sign(l.spread))} index={index} onChange={(i) => setH2h((x) => ({ ...x, spread: lines[i].spread }))} />
        {pair(pool, [`${pairFound.names[0]} ${sign(line.spread)}`, `${pairFound.names[1]} ${sign(-line.spread)}`])}
      </> : <Text style={styles.small}>Pick two players.</Text>}
    </>;
  }
  else body = pair(pools.get(bet)!, ["Yes", "No"]);

  // Tap the title (owner 2026-12-04): the bet page with its chart. Every pool this card can chart, each with a short label.
  const cardTitle = spreadBody && market.kind === "outcomes" ? `${def.title} & spread` : def.title;
  const chartItems = market.kind === "headToHead" ? (h2hPool ? [{ label: h2hPool.title.split(" · ").pop() ?? def.title, pool: h2hPool }] : [])
    : headlineKeys(market).flatMap((key) => { const pool = pools.get(key); return pool ? [{ label: chartLabel(market, pool, def.title), pool }] : []; });
  // The whole card opens the bet page (owner 2026-12-04: "the cards don't do anything when I press them"). A plain touch
  // handler on the card, not a button: the buttons inside answer first (the deepest touch handler wins), and a scroll
  // takes the touch back, so only a tap on the card itself (title, blurb, gaps) opens it. No button inside a button
  // (that crashed Expo, owner 2026-12-02).
  const canOpen = !!onOpen && chartItems.length > 0;
  return <GoldBox style={styles.card} accessibilityLabel={def.title}>
    <View style={styles.cardInner} onStartShouldSetResponder={() => canOpen} onResponderTerminationRequest={() => true}
      onResponderRelease={() => { if (canOpen) onOpen!(cardTitle, chartItems); }}
      accessible={false}>
      <View style={styles.titleRow} accessible accessibilityRole="button" accessibilityLabel={`${cardTitle}: open chart`}
        onAccessibilityTap={() => { if (canOpen) onOpen!(cardTitle, chartItems); }}>
        <Text style={[styles.cardTitle, { flex: 1 }]}>{cardTitle}</Text>
      </View>
      <Text style={styles.small}>{def.blurb}{net ? " After handicaps." : ""}</Text>
      {toggle}
      <View style={{ gap: 8, marginTop: 6 }}>{body}</View>
    </View>
  </GoldBox>;
}

/**
 * The spread wheel (TestFlight look): a dark strip showing the chosen line boxed in gold in the middle, two lines either
 * side fading out. Tap a line to pick it.
 */
function Wheel({ label, labels, index, onChange }: { label: string; labels: string[]; index: number; onChange: (i: number) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.wheel} accessibilityRole="adjustable" accessibilityLabel={`${label} ${labels[index]}`}
    accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
    onAccessibilityAction={(e) => onChange(Math.max(0, Math.min(labels.length - 1, index + (e.nativeEvent.actionName === "increment" ? 1 : -1))))}>
    {[-2, -1, 0, 1, 2].map((offset) => {
      const i = index + offset, text = labels[i];
      return <Pressable key={offset} disabled={text === undefined || offset === 0} onPress={() => onChange(i)} style={[styles.wheelSlot, offset === 0 && styles.wheelOn]} importantForAccessibility="no">
        <Text style={[styles.wheelText, { opacity: offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.6 : 0.3 }, offset === 0 && styles.wheelTextOn]}>{text ?? ""}</Text>
      </Pressable>;
    })}
  </View>;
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
      onScroll={(e) => { const i = clamp(Math.round(e.nativeEvent.contentOffset.x / SLOT)); if (i !== middleRef.current) { middleRef.current = i; setMiddle(i); } }}
      onScrollEndDrag={(e) => { if (!e.nativeEvent.velocity?.x) settle(e.nativeEvent.contentOffset.x); }}
      onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.x)}>
      {labels.map((text, i) => {
        const away = Math.abs(i - middle);
        return <View key={i} style={[styles.lineSlot, { width: SLOT }]}>
          <Text numberOfLines={1} onPress={away ? () => go(i) : undefined} style={[styles.lineNumber, away === 0 ? styles.lineNumberOn : { color: away === 1 ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)" }]}>{text}</Text>
        </View>;
      })}
    </ScrollView>}
  </View>;
}

/**
 * The bet slip (owner 2026-12-04: a box to type any amount, refreshed look): the pick and its price at the top, a big
 * coin box (empty to start) with quick +10 / +25 / +100 / Max, then what the bet gets you at the house's fill, and Buy.
 */
function TradeSheet({ pool, outcome, balance, busy, error, preview, onBuy, onClose, format }: { pool: Pool; outcome: number; balance: number; busy: boolean; error: string | null; preview: (spend: number) => number; onBuy: (spend: number) => void; onClose: () => void; format: (p: number) => string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [text, setText] = useState("");
  const max = Math.floor(balance);
  const spend = Math.min(max, Number(text) || 0);
  const over = (Number(text) || 0) > max;
  const now = pool.chances[outcome];
  const shares = spend > 0 ? preview(spend) : 0; // the house's fill: the price rises as this bet buys
  const avg = spend > 0 && shares > 0 ? spend / shares : now;
  const add = (by: number) => setText(String(Math.min(max, (Number(text) || 0) + by)));
  const drag = useDragToClose(onClose, useWindowDimensions().height, true, true);
  const ok = !busy && spend > 0 && !over;
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View {...drag.panHandlers} style={{ transform: [{ translateY: drag.y }] }}><SafeAreaView edges={["bottom"]} style={styles.slip}>
        <View {...drag.handlePanHandlers} accessible accessibilityRole="button" accessibilityLabel="Close sheet" accessibilityHint="Tap or drag down to close" onAccessibilityTap={drag.dismiss} style={{ minHeight: 32, alignItems: "center", justifyContent: "center" }}><View style={styles.slipGrab} /></View>
        <View style={styles.sheetTop}>
          <Text style={styles.slipBet} numberOfLines={1}>{pool.title}</Text>
          <SheetClose onPress={onClose} />
        </View>
        <View style={styles.slipPick}>
          <Text style={styles.slipName} numberOfLines={2}>{pool.outcomes[outcome]}</Text>
          <View style={styles.slipPrice}><Text style={styles.slipPriceText}>{format(now)}</Text></View>
        </View>

        <View style={[styles.amountBox, over && styles.amountBoxOver]}>
          <SymbolView name="circle.fill" size={14} tintColor={TAN} />
          <TextInput value={text} onChangeText={(t) => setText(t.replace(/\D/g, "").slice(0, 7))} placeholder="0" placeholderTextColor={white(0.3)}
            keyboardType="number-pad" returnKeyType="done" accessibilityLabel="Coins to bet" style={styles.amountInput} autoFocus={false} />
          <Text style={styles.amountUnit}>coins</Text>
        </View>
        <View style={styles.quick}>
          {[10, 25, 100].map((n) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Add ${n} coins`} onPress={() => add(n)} style={styles.quickChip}><Text style={styles.quickText}>+{n}</Text></Pressable>)}
          <Pressable accessibilityRole="button" accessibilityLabel="Bet all my coins" onPress={() => setText(String(max))} style={styles.quickChip}><Text style={styles.quickText}>Max</Text></Pressable>
        </View>
        <Text style={[styles.small, over && { color: colors.errorOnMaroon }]}>{over ? `You have ${coins(balance)} coins.` : `${coins(balance)} coins available`}</Text>

        <View style={styles.slipRows}>
          <View style={styles.slipRow}><Text style={styles.slipLabel}>Avg price</Text><Text style={styles.slipValue}>{format(avg)}</Text></View>
          <View style={styles.slipRow}><Text style={styles.slipLabel}>Shares</Text><Text style={styles.slipValue}>{shares.toFixed(1)}</Text></View>
          <View style={styles.slipRow}><Text style={styles.slipLabel}>Payout if right</Text><Text style={[styles.slipValue, { color: UP }]}>{coins(shares)}{spend > 0 ? `  (+${coins(shares - spend)})` : ""}</Text></View>
        </View>
        {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
        <Pressable accessibilityRole="button" disabled={!ok} onPress={() => onBuy(spend)} style={[styles.buy, !ok && { opacity: 0.4 }]}>
          <Text style={styles.buyText}>{busy ? "Saving…" : spend > 0 ? `Buy · ${coins(spend)} coins` : "Enter an amount"}</Text>
        </Pressable>
      </SafeAreaView></Animated.View>
    </KeyboardAvoidingView>
  </Modal>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  // TestFlight look (website GolfTripPredict.module.css, compact pass): Spectral titles, Barlow for everything else.
  wallet: { marginHorizontal: gutter, gap: 6 },
  walletTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  walletTitle: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 30, color: colors.cream },
  walletCoinsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  walletCoins: { fontFamily: fonts.bold, fontSize: 22, color: TAN, fontVariant: ["tabular-nums"] },
  walletStats: { flexDirection: "row", alignItems: "center", gap: 22 },
  moneySwitch: { marginLeft: "auto", flexDirection: "row", padding: 2, borderRadius: 999, borderWidth: 1, borderColor: white(0.18) },
  moneyItem: { minWidth: 30, height: 24, paddingHorizontal: 8, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  moneyOn: { backgroundColor: white(0.85) },
  moneyText: { fontFamily: fonts.semibold, fontSize: 12, color: white(0.7) },
  moneyTextOn: { color: colors.maroon900 },
  walletStat: { flexDirection: "row", alignItems: "baseline", gap: 7 },
  label: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.9, color: "rgba(220,196,149,0.85)", textTransform: "uppercase" },
  value: { fontFamily: fonts.capsBold, fontSize: 16, color: colors.white, fontVariant: ["tabular-nums"] },
  note: { fontFamily: fonts.capsSemibold, fontSize: 12, color: white(0.6) },
  error: { marginHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 13, color: colors.errorOnMaroon },
  empty: { marginHorizontal: gutter, fontFamily: fonts.capsSemibold, fontSize: 14, color: "rgba(220,196,149,0.8)", textAlign: "center", paddingVertical: 12 },
  tabs: { flexDirection: "row", paddingHorizontal: gutter, borderBottomWidth: 2, borderBottomColor: "rgba(251,248,241,0.18)" },
  tab: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", marginBottom: -2 },
  tabOn: { backgroundColor: TAN, borderColor: TAN },
  tabText: { fontFamily: fonts.capsBold, fontSize: 15, letterSpacing: 0.3, color: "rgba(255,255,255,0.55)" },
  tabTextOn: { color: colors.cream, textShadowColor: "rgba(251,248,241,0.55)", textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  tabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  tabLineOn: { backgroundColor: colors.avatarGold },
  card: { marginHorizontal: gutter, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: white(0.12), backgroundColor: white(0.05), gap: 6 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 19, color: colors.cream },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardInner: { gap: 6 },
  small: { fontFamily: fonts.capsSemibold, fontSize: 12, lineHeight: 17, color: white(0.6) },
  subhead: { fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 1.1, color: "rgba(220,196,149,0.85)", textTransform: "uppercase", marginTop: 6 },
  outcome: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: white(0.1), backgroundColor: white(0.03) },
  outcomeName: { flex: 1, fontFamily: fonts.capsBold, fontSize: 13, color: colors.white },
  nameSlot: { flex: 1, minWidth: 0 },
  bar: { width: "30%", height: 6, borderRadius: 999, backgroundColor: white(0.1), overflow: "hidden" },
  barFill: { height: 6, borderRadius: 999, backgroundColor: TAN },
  price: { minWidth: 44, textAlign: "right", fontFamily: fonts.capsBold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  pair: { flexDirection: "row", gap: 8 },
  pairButton: { flex: 1, flexDirection: "row", minHeight: minTap, padding: 5, borderRadius: 10, borderWidth: 1, borderColor: white(0.2), alignItems: "center", justifyContent: "center", gap: 8 },
  pairNo: { borderColor: white(0.12) },
  yes: { borderColor: "rgba(127,211,154,0.5)", backgroundColor: "rgba(127,211,154,0.12)" },
  no: { borderColor: "rgba(255,154,154,0.45)", backgroundColor: "rgba(255,154,154,0.1)" },
  pairLabel: { flexShrink: 1, fontFamily: fonts.capsBold, fontSize: 12, color: colors.cream, textAlign: "center" },
  pairPrice: { fontFamily: fonts.capsBold, fontSize: 16, fontVariant: ["tabular-nums"] },
  spreadHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  spreadLabel: { fontFamily: fonts.capsSemibold, fontSize: 14, color: white(0.75) },
  spreadPill: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: "rgba(220,196,149,0.45)", backgroundColor: "rgba(220,196,149,0.18)" },
  spreadPillText: { fontFamily: fonts.capsBold, fontSize: 14, color: "#f3e3c0" },
  wheel: { flexDirection: "row", alignItems: "center", padding: 6, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.25)" },
  wheelSlot: { flex: 1, minHeight: minTap, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  wheelOn: { borderWidth: 1.5, borderColor: "rgba(220,196,149,0.7)", backgroundColor: "rgba(220,196,149,0.12)" },
  wheelText: { fontFamily: fonts.capsBold, fontSize: 15, color: colors.white, fontVariant: ["tabular-nums"] },
  wheelTextOn: { fontSize: 18 },
  lineRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  h2hRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  h2hSelect: { flex: 1, minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: white(0.25), backgroundColor: "rgba(0,0,0,0.2)" },
  h2hSelectOpen: { borderColor: colors.goldBright },
  h2hSelectText: { flex: 1, fontFamily: fonts.capsBold, fontSize: 13, color: colors.cream },
  h2hChevron: { fontSize: 12, color: colors.goldBright },
  h2hMenu: { borderRadius: 8, borderWidth: 1, borderColor: white(0.2), backgroundColor: "rgba(0,0,0,0.35)", overflow: "hidden" },
  h2hOption: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  h2hOptionLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: white(0.15) },
  h2hOptionPressed: { backgroundColor: white(0.08) },
  h2hOptionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  h2hOptionOn: { fontFamily: fonts.bold, color: colors.goldBright },
  h2hCheck: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  lineName: { flex: 1, minWidth: 0 },
  lineCell: { width: 78 },
  priceCell: { width: 54 },
  colHead: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: white(0.45), textAlign: "center" },
  soFar: { fontFamily: fonts.regular, fontSize: 11, color: white(0.5) },
  lineStep: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  lineArrow: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 22, color: colors.goldBright, paddingHorizontal: 4 },
  lineArrowOff: { opacity: 0.25 },
  lineValue: { fontFamily: fonts.bold, fontSize: 15, color: "#fff", fontVariant: ["tabular-nums"] },
  priceChip: { height: 32, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  priceText: { fontFamily: fonts.capsBold, fontSize: 13, fontVariant: ["tabular-nums"] },
  lineWheel: { height: 44, justifyContent: "center" },
  lineSlot: { alignItems: "center", justifyContent: "center" },
  lineNumber: { fontFamily: fonts.semibold, fontSize: 17, textAlign: "center" },
  lineNumberOn: { fontFamily: fonts.bold, fontSize: 22, color: "#fff" },
  wheelWord: { textAlign: "center", fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 1, color: white(0.6) },
  chip: { minHeight: 36, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  switch: { flexDirection: "row", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, padding: 3 },
  switchItem: { flex: 1, minHeight: 32, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, paddingHorizontal: 4 },
  showAll: { minHeight: 36, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardLink },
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
  slipBet: { flex: 1, fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 0.8, color: white(0.55) },
  slipPick: { flexDirection: "row", alignItems: "center", gap: 12 },
  slipName: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  slipPrice: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: "rgba(127,211,154,0.14)", borderWidth: 1, borderColor: "rgba(127,211,154,0.5)" },
  slipPriceText: { fontFamily: fonts.bold, fontSize: 18, color: "#bff0cd", fontVariant: ["tabular-nums"] },
  amountBox: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 64, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: white(0.25), backgroundColor: "rgba(0,0,0,0.25)" },
  amountBoxOver: { borderColor: colors.errorOnMaroon },
  amountInput: { flex: 1, fontFamily: fonts.bold, fontSize: 32, color: colors.cream, fontVariant: ["tabular-nums"], paddingVertical: 8 },
  amountUnit: { fontFamily: fonts.capsSemibold, fontSize: 13, color: white(0.5) },
  quick: { flexDirection: "row", gap: 8 },
  quickChip: { flex: 1, minHeight: 38, borderRadius: 10, borderWidth: 1, borderColor: white(0.2), backgroundColor: white(0.05), alignItems: "center", justifyContent: "center" },
  quickText: { fontFamily: fonts.capsBold, fontSize: 14, color: colors.cream },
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
