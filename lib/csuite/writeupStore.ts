/**
 * Saving Claude's write-up together with its drafts (final review #4): the write-up row first (one per Central date),
 * then every draft in one insert. If the drafts fail, the write-up row is removed so the writer can post again.
 * The database calls are passed in, so this is tested without Supabase (csuiteServer.ts supplies the real ones).
 */
import type { Writeup } from "./writeup.ts";

export type StoreOps = {
  insertWriteup: (writeup: Writeup) => Promise<"ok" | "duplicate" | "not_installed" | "failed">;
  insertDrafts: (rows: { agent: string; kind: string; title: string; body: string }[]) => Promise<string[] | null>;
  insertEvents: (rows: { item_id: string; action: "created"; note: string }[]) => Promise<boolean>;
  deleteWriteup: (date: string) => Promise<void>;
  emailAlreadySent: (date: string) => Promise<boolean>;
};
export type StoreResult = { status: "stored"; emailAlreadySent: boolean } | { status: "already_received" } | { status: "not_installed" } | { status: "failed" };

export async function storeWriteupWith(ops: StoreOps, writeup: Writeup): Promise<StoreResult> {
  const saved = await ops.insertWriteup(writeup);
  if (saved === "duplicate") return { status: "already_received" };
  if (saved !== "ok") return { status: saved };
  if (writeup.drafts.length) {
    const ids = await ops.insertDrafts(writeup.drafts.map((d) => ({ agent: d.agent, kind: d.kind, title: d.title, body: d.body })));
    if (!ids) {
      await ops.deleteWriteup(writeup.date);
      return { status: "failed" };
    }
    await ops.insertEvents(ids.map((id) => ({ item_id: id, action: "created" as const, note: "Drafted by Claude's morning write-up" })));
  }
  return { status: "stored", emailAlreadySent: await ops.emailAlreadySent(writeup.date) };
}
