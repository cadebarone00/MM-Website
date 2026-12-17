import "server-only";
import { tripWallets } from "./predictBookServer";
import { loadOddsSnapshot } from "./predictOddsServer";
import { flowFrom, liquidity } from "./predictMarket";
import { poolsFor } from "./predictPools";
import { pnlBoard, walletPnl, type PnlRow } from "./predictLeaderboard";

/**
 * The trip's Predict leaderboard (owner 2026-12-08): every member's PnL (no wallet yet: 0), best first. Bets are valued at
 * the house's price now, from the server's odds snapshot (lib/platform/predictLeaderboard.ts).
 */
/** One member's bets (open and closed) for their slips (owner 2026-12-08); null when they have no wallet / can't be read. */
export async function memberSlips(tripId: string, profileId: string) {
  const wallets = await tripWallets(tripId);
  return wallets ? wallets.find((w) => w.profileId === profileId)?.book.positions ?? [] : null;
}

/** `due`: rounds started (owner 2026-12-17): profit counts against every coin given (start + round bonuses). */
export async function predictLeaderboard(tripId: string, members: { profileId: string; name: string }[], viewerId: string, players: number, due = 0): Promise<PnlRow[] | "failed"> {
  const wallets = await tripWallets(tripId, due);
  if (!wallets) return "failed";
  const books = new Map(wallets.map((w) => [w.profileId, w.book]));
  const given = new Map(wallets.map((w) => [w.profileId, w.granted]));
  const snapshot = await loadOddsSnapshot(tripId).catch(() => null);
  const models = new Map((snapshot?.markets ?? []).flatMap(poolsFor).map((p) => [p.key, p]));
  const flow = flowFrom([...books.values()]), b = liquidity(players);
  return pnlBoard(members.map((m) => {
    const book = books.get(m.profileId);
    const stats = book ? walletPnl(book, models, flow, b, given.get(m.profileId)) : { pnl: 0, bets: 0, open: 0, closed: 0, bestWin: 0, worstLoss: 0 };
    return { ...stats, id: m.profileId, name: m.name, pnl: Math.round(stats.pnl), bestWin: Math.round(stats.bestWin), worstLoss: Math.round(stats.worstLoss), me: m.profileId === viewerId };
  }));
}
