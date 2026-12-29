"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Coins, X } from "lucide-react";
import { marketRound, BET_CATEGORIES, betDef, NEW_BETS, type BetCategory, type Market, type PlayerLine } from "@/lib/platform/predictBets";
import { parseBook, type Trade } from "@/lib/platform/predictBook";
import { buyShares, pricedPool } from "@/lib/platform/predictMarket";
import { pickIdOf, poolOfPick, positionValue } from "@/lib/platform/predictPicks";
import { poolsFor, type Pool, statRound } from "@/lib/platform/predictPools";
import { STAT_LABELS, type StatKey } from "@/lib/platform/predictStats";
import { usePredictSettings } from "@/lib/platform/predictSetting";
import { loadingWallet, openWallet, walletTrade, type DeviceWallet, type WalletRequest, type WalletState } from "@/lib/platform/predictWalletClient";
import { useSavedTripSetup } from "./SavedTripSetupProvider";
import { Wheel } from "./Wheel";
import styles from "./GolfTripPredict.module.css";
import home from "./GolfTripHome.module.css";

/**
 * Golf Trip → Golf → Predict: a prediction market in Maroon Coins (play only, no cash value). Every price is the model's
 * chance (lib/platform/predictBets.ts): from history before the trip, then re-run with the live scores, so odds move
 * with play, never with bets (owner decision 2026-10-11). Buying locks in today's price: shares = coins ÷ price, and
 * each share pays 1 coin if it comes true. Selling cashes out at the current price. Three tabs: Winners · Scoring ·
 * Props. My coins and picks are saved on my account for this trip (one wallet per player per trip), so every device shows the
 * same ones; before the account table is installed they stay on this browser.
 */

const BOOK_KEY = "golfTripPredictBook";
const MOVED_KEY = "golfTripPredictBookMoved";
const pct = (p: number) => `${Math.round(p * 100)}%`;
const coins = (n: number) => Math.round(n).toLocaleString();

/** This browser's wallet: used before the account table is installed, and moved onto the account once. */
const device: DeviceWallet = {
  read: () => { try { return parseBook(JSON.parse(localStorage.getItem(BOOK_KEY) ?? "null")); } catch { return null; } },
  write: (book) => { try { localStorage.setItem(BOOK_KEY, JSON.stringify(book)); } catch { /* private mode */ } },
  moved: () => { try { return localStorage.getItem(MOVED_KEY) === "1"; } catch { return false; } },
  markMoved: () => { try { localStorage.setItem(MOVED_KEY, "1"); } catch { /* private mode */ } },
};
const requestFor = (tripId: string): WalletRequest => async (method, body) => {
  const response = await fetch(`/api/golf-trips/${tripId}/predict-book?picks=1`, { method, cache: "no-store", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  return { status: response.status, body: await response.json().catch(() => ({})) };
};

/** My wallet for this trip (lib/platform/predictWalletClient.ts does the work). `device` must be the same object every render. */
function usePredictWallet(tripId: string | null, request: WalletRequest | null, device: DeviceWallet) {
  const [state, setState] = useState<WalletState>(loadingWallet);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    void openWallet(request, device).then((next) => { if (live) setState(next); });
    return () => { live = false; };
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

/** The order a list bet shows in: best odds first (the lists themselves keep one fixed order); teams and margins as listed. */
const shownOrder = (bet: string, pool: Pool) => { const all = pool.outcomes.map((_, i) => i).filter((i) => bet !== "matchMargin" || pool.chances[i] > 0); return bet === "teamWinner" || bet === "matchMargin" ? all : all.sort((a, b) => pool.chances[b] - pool.chances[a] || a - b); };

/** `markets`: the trip's odds, worked out once in the background by Home (useTripMarkets) and shared with the leaderboard's
 *  win-odds line. null = still being worked out (the Wallet shows, the numbers fill in a moment later). */
export function GolfTripPredict({ markets: ready }: { markets: Market[] | null }) {
  const settings = usePredictSettings();
  const loading = ready === null;
  const markets = useMemo(() => ready ?? [], [ready]);
  // Net trip Gross | Net versions (variant) are app-only (owner 2026-12-02, app-first): the website keeps one card per bet.
  // The app has every bet; the website (desktop companion) leaves out the app-only kinds (Top 3, Head To Head).
  // Round bets: the website shows the current round's only (the app has a round drop-down, owner 2026-12-07).
  const shown = markets.filter((m) => !m.variant && !settings.off.includes(m.bet) && m.kind !== "playerYesNo" && m.kind !== "headToHead" && !NEW_BETS.includes(m.bet) && (marketRound(m) === null || m.current));
  const models = useMemo(() => new Map(markets.flatMap(poolsFor).map((p) => [p.key, p])), [markets]);
  // My wallet on the account (same coins on every device), or this browser's before the account table is installed.
  const tripId = useSavedTripSetup()?.tripId ?? null;
  const request = useMemo(() => tripId ? requestFor(tripId) : null, [tripId]);
  const wallet = usePredictWallet(tripId, request, device);
  const book = wallet.book;
  // The prices shown and paid: the model's (owner 2026-12-29, predictMarket.ts). Trades send the model's chances.
  const pools = useMemo(() => new Map([...models].map(([key, p]) => [key, pricedPool(p)])), [models]);
  const priceOf = (pool: Pool) => pool.chances;
  const [tab, setTab] = useState<BetCategory>("Winners");
  const [trade, setTrade] = useState<{ pool: Pool; outcome: number } | null>(null);

  async function buy(pool: Pool, outcome: number, spend: number) {
    const chances = models.get(pool.key)?.chances;
    const shares = buyShares((chances ?? pool.chances)[outcome], spend);
    if (await wallet.trade({ kind: "buy", key: pool.key, outcome, pick: pickIdOf(models, pool.key, outcome), chance: chances?.[outcome] ?? pool.chances[outcome], chances, spend, price: shares > 0 ? spend / shares : pool.chances[outcome] })) setTrade(null);
  }
  /** Cash out at the model's current chance (100% = paid in full, 0% = nothing back). */
  function sell(index: number) {
    const pos = book.positions[index], on = poolOfPick(pos, models), { value } = positionValue(pos, models);
    if (on && !pos.legs) void wallet.trade({ kind: "sell", index, key: pos.key, chance: on.pool.chances[on.outcome], ...(value > 0 ? { price: value / pos.shares } : {}) });
  }

  // The same value rule as the app and the leaderboard (predictPicks.ts). A bet with no price right now counts at what was paid.
  const open = book.positions.map((pos, i) => ({ ...pos, index: i, on: poolOfPick(pos, models), ...positionValue(pos, models) }))
    .filter((p) => !p.settled); // paid-out bets aren't open (their coins are in the balance)
  const invested = open.reduce((a, p) => a + p.value, 0);
  const profit = book.balance + invested - wallet.granted;

  return <div className={styles.wrap}>
    {/* Wallet (owner 2026-11-13): "Wallet" with the coins top right, In play and Profit/Loss under it, then the bet tabs
        drawn like Home's trip tabs (Home … Itinerary). */}
    <header className={styles.walletHead} aria-label="Wallet">
      <div className={styles.walletTop}>
        <h2 className={styles.walletTitle}>Wallet</h2>
        <b className={styles.walletCoins} aria-label={`${coins(book.balance)} Maroon Coins`}><Coins size={16} aria-hidden="true" />{coins(book.balance)}</b>
      </div>
      <p className={styles.cardBlurb}>Play only Maroon Coins, no cash value</p>
      <dl className={styles.walletStats}>
        <div><dt>In play</dt><dd>{loading ? "…" : coins(invested)}</dd></div>
        <div><dt>Profit/Loss</dt>{loading ? <dd>…</dd> : <dd className={profit >= 0 ? styles.up : styles.down}>{profit >= 0 ? "+" : ""}{coins(profit)}</dd>}</div>
      </dl>
    </header>

    {wallet.error && <p className={styles.empty} role="alert">{wallet.error}</p>}

    <div className={`${home.tabs} ${home.tripTabs} ${styles.betTabs}`} role="tablist" aria-label="Bet categories">
      {BET_CATEGORIES.map((c) => <button key={c} type="button" role="tab" aria-selected={tab === c} className={`${home.tab} ${tab === c ? home.tabActive : ""}`} onClick={() => setTab(c)}>{c}</button>)}
    </div>

    <div className={styles.cards}>
      {shown.filter((m) => betDef(m.bet).category === tab && !(m.bet === "teamSpread" && shown.some((x) => x.bet === "teamWinner"))).map((m) =>
        <MarketCard key={m.bet} market={m} spread={m.bet === "teamWinner" ? shown.find((x) => x.bet === "teamSpread") : undefined} pools={pools} priceOf={priceOf} onPick={(pool, outcome) => setTrade({ pool, outcome })} />)}
      {loading && <p className={styles.empty} role="status">Working out the odds…</p>}
      {!loading && !shown.some((m) => betDef(m.bet).category === tab) && <p className={styles.empty}>No {tab.toLowerCase()} bets are on for this trip.</p>}
    </div>

    {open.length > 0 && <section className={styles.positions} aria-label="My positions">
      <h3 className={styles.sectionTitle}>My positions</h3>
      {open.map((p) => <div key={p.index} className={styles.positionRow}>
        <span><b>{p.legs ? `${p.legs.length}-leg parlay` : p.on ? p.on.pool.outcomes[p.on.outcome] : p.pick ?? "Your pick"}</b><small>{p.legs ? "Parlay" : p.on?.pool.title ?? "No price right now"}, {p.shares.toFixed(1)} shares, pays {coins(p.shares)} if right</small></span>
        <span className={styles.positionValue}><b className={p.value >= p.paid ? styles.up : styles.down}>{coins(p.value)}</b><small>paid {coins(p.paid)}</small></span>
        <button type="button" className={styles.sell} disabled={wallet.busy || !p.priced || !!p.legs || !(p.value > 0)} title={p.legs ? "Sell parlays in the app" : undefined} onClick={() => sell(p.index)}>Sell</button>
      </div>)}
    </section>}

    {trade && <TradeSheet pool={trade.pool} outcome={trade.outcome} balance={book.balance} busy={wallet.busy}
      preview={(spend) => buyShares((models.get(trade.pool.key)?.chances ?? trade.pool.chances)[trade.outcome], spend)}
      onBuy={(spend) => buy(trade.pool, trade.outcome, spend)} onClose={() => setTrade(null)} />}
  </div>;
}

/** One bet's card. `spread`: a moneyline's spread market, shown under it on the same card (owner rule 2026-10-11). */
function MarketCard({ market, spread, pools, priceOf, onPick }: { market: Market; spread?: Market; pools: Map<string, Pool>; priceOf: (pool: Pool) => number[]; onPick: (pool: Pool, outcome: number) => void }) {
  const def = betDef(market.bet);
  const [side, setSide] = useState<"most" | "least">("most");
  const [stat, setStat] = useState<StatKey>("gir");
  const [ladderIndex, setLadderIndex] = useState<number | null>(null);
  // Bets listing every player show the top 3; "Show all" opens the rest in a scrolling list (owner request 2026-10-11).
  const [expanded, setExpanded] = useState(false);
  const topThree = (items: ReactNode[]) => items.length <= 3 ? items : <>
    {expanded ? <div className={styles.scrollList}>{items}</div> : items.slice(0, 3)}
    <button type="button" className={styles.showAll} onClick={() => setExpanded(!expanded)}>{expanded ? "Show top 3" : `Show all ${items.length}`}</button>
  </>;
  const lineRows = (rows: PlayerLine[], keyOf: (r: PlayerLine) => string) => rows.map((r) => {
    const pool = pools.get(keyOf(r))!, [over] = priceOf(pool);
    return <div key={r.id} className={styles.lineRow}>
      <span className={styles.outcomeName}>{r.name}<small>{r.count > 0 ? `${r.count} so far, ` : ""}O/U {r.line}</small></span>
      <button type="button" className={styles.yes} onClick={() => onPick(pool, 0)}>Over {pct(over)}</button>
      <button type="button" className={styles.no} onClick={() => onPick(pool, 1)}>Under {pct(1 - over)}</button>
    </div>;
  });
  const spreadMarket = market.kind === "spread" ? market : spread?.kind === "spread" ? spread : null;
  const spreadLines = spreadMarket?.lines ?? [];
  const [spreadIndex, setSpreadIndex] = useState(() => Math.max(0, spreadLines.findIndex((l) => l.spread === spreadMarket?.defaultSpread)));
  const spreadBody = spreadMarket && spreadLines.length > 0 ? (() => {
    const line = spreadLines[Math.min(spreadIndex, spreadLines.length - 1)];
    const pool = pools.get(`${spreadMarket.bet}:${line.spread}`)!;
    const [a] = priceOf(pool);
    return <>
      <div className={styles.slider}><span>Spread <b key={pool.outcomes[0]}>{pool.outcomes[0]}</b></span>
        <Wheel label="Alternate spread" index={Math.min(spreadIndex, spreadLines.length - 1)} onChange={setSpreadIndex} items={spreadLines.map((l) => l.spread > 0 ? `+${l.spread}` : String(l.spread))} />
      </div>
      <div className={styles.pair}>
        <button type="button" className={styles.yes} onClick={() => onPick(pool, 0)}>{pool.outcomes[0]}<b>{pct(a)}</b></button>
        <button type="button" className={styles.no} onClick={() => onPick(pool, 1)}>{pool.outcomes[1]}<b>{pct(1 - a)}</b></button>
      </div>
    </>;
  })() : null;
  const row = (pool: Pool, outcome: number, label: string, key: string | number) => {
    const price = priceOf(pool)[outcome];
    return <button key={key} type="button" className={styles.outcome} onClick={() => onPick(pool, outcome)}>
      <span className={styles.outcomeName}>{label}</span>
      <span className={styles.bar} aria-hidden="true"><span style={{ width: pct(price) }} /></span>
      <b className={styles.outcomePrice}>{pct(price)}</b>
    </button>;
  };
  let body;
  if (market.kind === "outcomes") {
    const pool = pools.get(market.bet)!;
    body = <>
      {spreadBody && <p className={styles.subhead}>Moneyline</p>}
      {topThree(shownOrder(market.bet, pool).map((i) => row(pool, i, pool.outcomes[i], i)))}
      {spreadBody && <><p className={styles.subhead}>Spread</p>{spreadBody}</>}
    </>;
  }
  else if (market.kind === "twoSided") {
    const pool = pools.get(`${market.bet}:${side}`)!;
    body = <>
      <div className={styles.switch} role="group" aria-label="Most or fewest">
        {(["most", "least"] as const).map((s) => <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)}>{s === "most" ? "Most" : "Fewest"}</button>)}
      </div>
      {topThree(shownOrder(market.bet, pool).map((i) => row(pool, i, pool.outcomes[i], `${side}-${i}`)))}
    </>;
  } else if (market.kind === "ladder" && !market.lines.length) {
    // Every line is already (nearly) certain, e.g. the rounds it depends on are played: nothing left to bet on.
    body = <p className={styles.empty}>No open lines: this one is as good as decided.</p>;
  } else if (market.kind === "ladder") {
    // One line at a time: the slider moves between lines (owner request 2026-10-11); starts at the line nearest 50 / 50.
    const index = Math.min(ladderIndex ?? market.lines.reduce((best, l, i) => Math.abs(l.chance - 0.5) < Math.abs(market.lines[best].chance - 0.5) ? i : best, 0), market.lines.length - 1);
    const l = market.lines[index], pool = pools.get(`${market.bet}:${l.line}`)!, [yes] = priceOf(pool);
    body = <>
      <div className={styles.slider}><span>Line <b key={l.label}>{l.label}</b></span>
        <Wheel label="Line" index={index} onChange={setLadderIndex} items={market.lines.map((x) => x.label.replace(/^(Under|Over) /, ""))} />
      </div>
      <div className={styles.pair}>
        <button type="button" className={styles.yes} onClick={() => onPick(pool, 0)}>Yes<b>{pct(yes)}</b></button>
        <button type="button" className={styles.no} onClick={() => onPick(pool, 1)}>No<b>{pct(1 - yes)}</b></button>
      </div>
    </>;
  }
  else if (market.kind === "spread") body = spreadBody;
  else if (market.kind === "playerLines") body = <>
    <p className={styles.roundNote}>{market.round === null ? "Whole trip" : `Round ${market.round + 1}`}, updates hole by hole</p>
    {topThree(lineRows(market.rows, (r) => `${market.bet}:${market.round}:${r.id}:${r.line}`))}
  </>;
  else if (market.kind === "statLines") body = <>
    <div className={`${styles.switch} ${styles.switch3}`} role="group" aria-label="Stat">
      {(Object.keys(STAT_LABELS) as StatKey[]).map((s) => <button key={s} type="button" aria-pressed={stat === s} onClick={() => setStat(s)}>{STAT_LABELS[s]}</button>)}
    </div>
    <p className={styles.roundNote}>{market.round === null ? "Whole trip" : `Round ${market.round + 1}`}, updates hole by hole</p>
    {topThree(lineRows(market.stats[stat], (r) => `${market.bet}${statRound(market.round)}:${stat}:${r.id}:${r.line}`))}
  </>;
  else if (market.kind === "matches") body = <>
    <p className={styles.roundNote}>Round {market.round + 1}, odds update hole by hole</p>
    {market.matches.map((m, i) => {
      const pool = pools.get(`${market.bet}:${market.round}:${i}`)!, [l, h, r] = priceOf(pool);
      const done = m.status.includes(" won ") || m.status === "Halved";
      return <div key={i} className={styles.match}>
        <div className={styles.matchHead}><span>Match {i + 1}</span><b data-final={done || undefined}>{m.status}</b></div>
        <div className={styles.matchSides}>
          <button type="button" className={styles.matchSide} onClick={() => onPick(pool, 0)}><span>{m.left}</span><b>{pct(l)}</b></button>
          <button type="button" className={`${styles.matchSide} ${styles.matchHalve}`} onClick={() => onPick(pool, 1)}><span>Halved</span><b>{pct(h)}</b></button>
          <button type="button" className={styles.matchSide} onClick={() => onPick(pool, 2)}><span>{m.right}</span><b>{pct(r)}</b></button>
        </div>
      </div>;
    })}
  </>;
  else { const pool = pools.get(market.bet)!, [yes] = priceOf(pool);
    body = <div className={styles.pair}>
      <button type="button" className={styles.yes} onClick={() => onPick(pool, 0)}>Yes<b>{yes < 0.01 ? "<1%" : pct(yes)}</b></button>
      <button type="button" className={styles.no} onClick={() => onPick(pool, 1)}>No<b>{yes < 0.01 ? ">99%" : pct(1 - yes)}</b></button>
    </div>; }
  return <section className={styles.card} aria-label={def.title}>
    <h3 className={styles.cardTitle}>{spreadBody && market.kind === "outcomes" ? `${def.title} & spread` : def.title}</h3>
    <p className={styles.cardBlurb}>{def.blurb}</p>
    <div className={styles.cardBody}>{body}</div>
  </section>;
}

function TradeSheet({ pool, outcome, balance, busy, preview, onBuy, onClose }: { pool: Pool; outcome: number; balance: number; busy: boolean; preview: (spend: number) => number; onBuy: (spend: number) => void; onClose: () => void }) {
  const [spend, setSpend] = useState(Math.min(50, Math.floor(balance)));
  const now = pool.chances[outcome];
  const shares = preview(spend);
  // The spend wheel: steps of 5 coins up to my balance.
  const amounts = balance >= 5 ? Array.from({ length: Math.floor(balance / 5) }, (_, i) => (i + 1) * 5) : [Math.max(1, Math.floor(balance))];
  return <div className={styles.sheetOverlay} role="dialog" aria-modal="true" aria-label={`Buy ${pool.outcomes[outcome]}`}>
    <div className={styles.sheet}>
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close"><X size={18} aria-hidden="true" /></button>
      <p className={styles.sheetKicker}>{pool.title}</p>
      <h3 className={styles.sheetTitle}>{pool.outcomes[outcome]} <span>{pct(now)}</span></h3>
      <p className={styles.sheetNote}>Price moves with every bet, including yours. Average {spend > 0 && shares > 0 ? `${Math.round((spend / shares) * 100)}¢` : pct(now)} a share.</p>
      <div className={styles.chips}>{[10, 25, 50, 100, 250].map((n) => <button key={n} type="button" aria-pressed={spend === n} disabled={n > balance} onClick={() => setSpend(n)}>{n}</button>)}</div>
      <div className={styles.slider}><span>Spend <b key={spend}>{coins(spend)}</b> of {coins(balance)}</span>
        <Wheel label="Coins to spend" index={amounts.reduce((best, a, i) => Math.abs(a - spend) < Math.abs(amounts[best] - spend) ? i : best, 0)} onChange={(i) => setSpend(amounts[i])} items={amounts.map(coins)} />
      </div>
      <dl className={styles.quote}>
        <div><dt>Shares</dt><dd>{shares.toFixed(1)}</dd></div>
        <div><dt>Pays if right</dt><dd className={styles.up}>{coins(shares)}</dd></div>
        <div><dt>Profit if right</dt><dd className={styles.up}>+{coins(shares - spend)}</dd></div>
      </dl>
      <button type="button" className={styles.buy} disabled={busy || spend <= 0 || spend > balance} onClick={() => onBuy(spend)}>Buy for {coins(spend)} coins</button>
    </div>
  </div>;
}

