import "server-only";
import { after } from "next/server";

/**
 * Work that runs after the reply (owner 2026-12-08: "not receiving consistent notifs"): Next's `after` keeps the server
 * running until it's done. A plain fire-and-forget promise could be cut off once the reply was sent, so notifications went
 * missing at random. Outside a request (a cron job, a test) it just runs. Never throws.
 */
export function inBackground(task: () => Promise<unknown>): void {
  const run = () => task().catch(() => undefined);
  try { after(run); } catch { void run(); }
}
