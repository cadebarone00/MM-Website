import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { checkEveryMs, playRoundChannel } from "@/lib/platform/liveSignals";
import { apiJson } from "./api.ts";
import { useCheckWhileOpen, useLiveSignal } from "./liveSignal.ts";

/** How often a live screen checks when it has no working "look again" signal (website POLL_MS). */
export const POLL_MS = 4000;

export type LiveRound =
  | { status: "loading" }
  | { status: "ready"; round: SharedRound; me: string; inviteCode: string | null; problem: string | null; photos: Record<string, string> }
  | { status: "gone" }
  | { status: "error"; message: string };

/**
 * A round with friends. Loads when the server says the round changed (docs/architecture/scaling.md), plus a slow
 * safety check while the screen is open and the app is in front (every few seconds when the signal isn't connected). A failed refresh keeps the last good round on screen with a note; a round the server no longer
 * lets you see (deleted, or you were removed) is "gone".
 */
export function useLiveRound(id: string) {
  const [state, setState] = useState<LiveRound>({ status: "loading" });
  const last = useRef<LiveRound>(state);
  last.current = state;

  const load = useCallback(async () => {
    const reply = await apiJson<{ round?: SharedRound; me?: string; inviteCode?: string | null; photos?: Record<string, string> }>(`/api/rounds/shared/${encodeURIComponent(id)}`);
    if (reply.ok && reply.body.round && reply.body.me) {
      setState({ status: "ready", round: reply.body.round, me: reply.body.me, inviteCode: reply.body.inviteCode ?? null, problem: null, photos: reply.body.photos ?? {} });
      return;
    }
    if (!reply.ok && reply.code === "not_in_round") { setState({ status: "gone" }); return; }
    const message = !reply.ok && reply.code === null ? "No connection. The round updates again when you're back." : "Can't reach the round right now. Scores already sent are safe.";
    const before = last.current;
    setState(before.status === "ready" ? { ...before, problem: message } : { status: "error", message });
  }, [id]);

  const signalled = useLiveSignal(useMemo(() => ({ channel: playRoundChannel(id), event: "round" as const }), [id]), () => void load());
  useCheckWhileOpen(load, checkEveryMs(signalled, POLL_MS));

  useEffect(() => { setState({ status: "loading" }); }, [id]);
  return { state, reload: load };
}
