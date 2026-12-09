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
export async function predictLeaderboard(tripId: string, members: { profileId: string; name: string }[], viewerId: string, players: number): Promise<PnlRow[] | "failed"> {
  const wallets = await tripWallets(tripId);
  if (!wallets) return "failed";
  const books = new Map(wallets.map((w) => [w.profileId, w.book]));
  const snapshot = await loadOddsSnapshot(tripId).catch(() => null);
  const models = new Map((snapshot?.markets ?? []).flatMap(poolsFor).map((p) => [p.key, p]));
  const flow = flowFrom([...books.values()]), b = liquidity(players);
  return pnlBoard(members.map((m) => {
    const book = books.get(m.profileId);
    const { pnl, open } = book ? walletPnl(book, models, flow, b) : { pnl: 0, open: 0 };
    return { name: m.name, pnl: Math.round(pnl), open, me: m.profileId === viewerId };
  }));
}
