/**
 * The score outbox (owner 2026-12-30, docs/superpowers/specs/2026-12-30-scoring-part-5a-play-never-loses-a-score-design.md):
 * a change the server doesn't have yet. Each one is saved on the phone before it is sent, stays on screen while it
 * waits, and is sent again until the server answers. One entry per `key` (one score, one attest copy, one game pick):
 * a newer change to the same thing replaces the older one. Pure: storage and the network live with the caller.
 * Used by Play rounds (mobile/src/lib/useRoundScoring.ts). Trips have their own queue with versions and conflicts
 * (scoringQueue.ts), because a trip is where two phones write about the same player.
 */
export interface OutboxEntry {
  /** What this change is for: "p:<profile>:<hole>", "g:<guest>:<hole>", "a:<partner>:<hole>", "pick:<hole>" (hole = index 0 to 17). */
  key: string;
  /** What the screen shows while it waits. */
  value: unknown;
  /** The request the server accepts for it. */
  body: unknown;
  /** Which change this is; a newer change to the same key has a higher number. */
  seq: number;
}

/** Add a change. A change to the same key replaces the waiting one and keeps its place in line. */
export function outboxPut(entries: OutboxEntry[], entry: OutboxEntry): OutboxEntry[] {
  return entries.some((e) => e.key === entry.key) ? entries.map((e) => (e.key === entry.key ? entry : e)) : [...entries, entry];
}

/** The server answered for this exact change (it took it, or refused it for good): it leaves. A newer change to the same key stays. */
export function outboxDone(entries: OutboxEntry[], key: string, seq: number): OutboxEntry[] {
  return entries.filter((e) => !(e.key === key && e.seq === seq));
}

/** The next change to send: the one that has waited longest. */
export const outboxNext = (entries: OutboxEntry[]): OutboxEntry | undefined => entries[0];

/**
 * What a failed send means, from the reply's code (mobile/src/lib/jsonReply.ts; null = no answer at all):
 *   "keep" = it never got a real answer (no connection, timeout, a server hiccup, signed out): stays, sent again later.
 *   "drop" = the server said no for good (not allowed, round over, not in the round, a request it can't read): comes off.
 */
export function outboxFailure(code: string | null | undefined): "keep" | "drop" {
  return code === "refused" || code === "bad_request" || code === "not_in_round" || code === "not_found" ? "drop" : "keep";
}

/**
 * Why a kept change is waiting, for the words on screen: "offline" = no answer at all (no signal, a timeout);
 * "signed-out" = the phone has to sign in again; "server" = the server answered but couldn't save it right now.
 */
export function outboxTrouble(code: string | null | undefined): "offline" | "signed-out" | "server" {
  return code === null || code === undefined || code === "aborted" ? "offline" : code === "signed_out" ? "signed-out" : "server";
}

/**
 * The server answered but couldn't take this exact change right now: it goes to the back of the line, so one score the
 * server keeps failing on never holds up the scores behind it. A newer change to the same key stays where it is.
 */
export function outboxDefer(entries: OutboxEntry[], key: string, seq: number): OutboxEntry[] {
  const entry = entries.find((e) => e.key === key && e.seq === seq);
  return entry ? [...entries.filter((e) => e !== entry), entry] : entries;
}

/** Saved entries read back from the phone: anything not shaped like an entry is left out, and each gets a fresh `seq` in order. */
export function outboxFromSaved(value: unknown, firstSeq: number): OutboxEntry[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: OutboxEntry[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { key, value: shown, body } = item as Record<string, unknown>;
    if (typeof key !== "string" || !key || seen.has(key) || !body || typeof body !== "object") continue;
    seen.add(key);
    out.push({ key, value: shown ?? null, body, seq: firstSeq + out.length });
  }
  return out;
}
