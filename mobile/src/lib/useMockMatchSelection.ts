import { useCallback, useEffect, useMemo, useState } from "react";
import type { MatchSelectionResponse } from "@/lib/platform/matchSelection";
import { boxRoundView, type BoxAction, type BoxResponse, type BoxState } from "@/lib/platform/matchSelectionBox";
import { mockAct, mockBaseFromBox, mockBaseFromRound, mockResponse, mockTick, type MockBase, type MockType } from "@/lib/platform/mockSelection";
import { apiRaw } from "./api.ts";

/**
 * Mock Selection on the phone (docs/superpowers/specs/2026-12-06-mock-selection-design.md). Same shape as
 * useAppMatchSelection so the Selection Room draws it unchanged, but it only READS the real box once (players, teams,
 * rounds, the organizer's timers), then runs the shared rules locally. Nothing is ever sent; closing the room drops it.
 * The mock runs the organizer's own format (owner 2026-12-17: the format pills are gone); `setType` is kept for the dev screen.
 */
export function useMockMatchSelection(tripId: string, round: string | null, box: string | null) {
  const [base, setBase] = useState<MockBase | null>(null);
  const [type, setTypeState] = useState<MockType>("Response");
  const [state, setState] = useState<BoxState | null>(null);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now);
  const base_ = `/api/golf-trips/${encodeURIComponent(tripId)}/match-selection`;
  // A box loads once for all its rounds; a round with no box is its own mock.
  const source = box ? `${base_}/box?box=${encodeURIComponent(box)}` : round ? `${base_}?round=${encodeURIComponent(round)}` : null;

  useEffect(() => {
    if (!source) return;
    let alive = true;
    setBase(null); setState(null); setMessage("");
    void apiRaw<(BoxResponse | MatchSelectionResponse) & { error?: string }>(source).then((reply) => {
      if (!alive) return;
      if (reply.status !== 200 || !reply.body) { setMessage(reply.status === 0 ? "No connection. Try the mock again when you're back online." : reply.body?.error || "Couldn't load match selection."); return; }
      const next = "box" in reply.body ? mockBaseFromBox(reply.body) : mockBaseFromRound(reply.body);
      setBase(next); setTypeState(next.organizerType);
    });
    return () => { alive = false; };
  }, [source]);

  // Timers: a 1s tick finishes any turn whose time ran out, exactly like the server.
  useEffect(() => {
    if (!base || !state || state.completedAt) return;
    const id = setInterval(() => {
      const at = Date.now();
      setNow(at);
      setState((current) => mockTick(base, type, current, at));
    }, 1000);
    return () => clearInterval(id);
  }, [base, type, state]);

  const boxData = useMemo(() => base ? mockResponse(base, type, state, now) : null, [base, type, state, now]);
  const data = useMemo<MatchSelectionResponse | null>(() => boxData && round ? boxRoundView(boxData, round) : null, [boxData, round]);

  const act = useCallback(async (payload: Record<string, unknown>) => {
    if (!base) return false;
    const at = Date.now();
    const out = mockAct(base, type, mockTick(base, type, state, at), payload as BoxAction, at);
    if (out.error) { setMessage(out.error); return false; }
    setState(out.state); setNow(at); setMessage("");
    return true;
  }, [base, type, state]);

  // Owner 2026-12-17: no Start button in a mock; it starts the moment it loads.
  useEffect(() => {
    if (!base || state) return;
    const at = Date.now();
    const out = mockAct(base, type, null, { action: type === "Randomized" ? "randomize" : "start" } as BoxAction, at);
    if (!out.error) { setState(out.state); setNow(at); }
  }, [base, type, state]);

  const setType = useCallback((next: MockType) => { setTypeState(next); setState(null); setMessage(""); }, []);

  /** Clear Selection: drops every pick; the mock starts over by itself. */
  const clear = useCallback(() => { setState(null); setMessage(""); }, []);

  return { data, boxData, message, busy: false, clockOffset: 0, act, type, setType, clear, organizerType: base?.organizerType ?? null };
}
