import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import type { MatchSelectionResponse } from "@/lib/platform/matchSelection";
import { boxRoundView, type BoxResponse } from "@/lib/platform/matchSelectionBox";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { apiRaw } from "./api.ts";
import { useTripLive } from "./tripLive.ts";

/**
 * One round's Match Selection in the app (website useMatchSelection, project_specs.md Golf Trips part 2e): loads
 * /api/golf-trips/<trip>/match-selection?round=<key>, refreshes every 10s, when the app comes back and when a turn's timer
 * runs out (so the server finishes the turn), and sends start / place / remove / submit / lock / randomize / reset /
 * confirm. The server decides everything.
 *
 * Boxes (docs/superpowers/specs/2026-12-05-match-selection-boxes-design.md): when the round belongs to a box, the whole box
 * loads once from /match-selection/box?box=<id> (`boxData`), `data` is the shown round's view of it, and every action is
 * sent for the box (place / remove carry their round).
 */
/** Last reply per room (owner 2026-12-15: opening a room shouldn't wait for the server); refreshed straight after. */
const lastReply = new Map<string, MatchSelectionResponse | BoxResponse>();

export function useAppMatchSelection(tripId: string, round: string | null, box: string | null = null) {
  const [raw, setRaw] = useState<MatchSelectionResponse | BoxResponse | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [clockOffset, setClockOffset] = useState(0);
  const latest = useRef(0);
  const base = `/api/golf-trips/${encodeURIComponent(tripId)}/match-selection`;
  const path = box ? `${base}/box` : base;
  const query = box ? `?box=${encodeURIComponent(box)}` : round ? `?round=${encodeURIComponent(round)}` : null;
  const cacheKey = query ? `${path}${query}` : "";
  const accept = useCallback((body: MatchSelectionResponse | BoxResponse) => { setRaw(body); setClockOffset(Date.parse(body.now) - Date.now()); if (cacheKey) lastReply.set(cacheKey, body); }, [cacheKey]);

  const refresh = useCallback(async () => {
    if (!query) return;
    const ask = ++latest.current;
    const reply = await apiRaw<(MatchSelectionResponse | BoxResponse) & { error?: string }>(`${path}${query}`);
    if (ask !== latest.current) return;
    if (reply.status === 0) { setMessage("No connection. Match selection will update when you're back online."); return; }
    if (reply.status !== 200 || !reply.body) { setRaw(null); lastReply.delete(`${path}${query}`); setMessage(reply.body?.error || "Couldn't load match selection."); return; }
    accept(reply.body); setMessage("");
  }, [path, query, accept]);

  // Picks arrive on the "selection" signal (docs/architecture/scaling.md); every 3 s only while it isn't connected.
  const signalled = useTripLive(query ? tripId : null, "selection", () => void refresh());
  const every = checkEveryMs(signalled, 3_000);
  useEffect(() => {
    if (!query) return;
    setRaw(lastReply.get(`${path}${query}`) ?? null);
    setMessage("");
    void refresh();
    return () => { latest.current++; };
  }, [query, refresh]);
  useEffect(() => {
    if (!query) return;
    const poll = setInterval(() => void refresh(), every);
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void refresh(); });
    return () => { clearInterval(poll); sub.remove(); };
  }, [query, refresh, every]);

  const boxData = box && raw && "box" in raw && raw.box.id === box ? raw : null;
  const data = useMemo<MatchSelectionResponse | null>(() => {
    if (box) return boxData && round ? boxRoundView(boxData, round) : null;
    return raw && !("box" in raw) ? raw : null;
  }, [box, boxData, raw, round]);

  const deadline = raw?.deadline ? Date.parse(raw.deadline) : null;
  useEffect(() => {
    if (!deadline) return;
    const wait = Math.max(0, deadline - (Date.now() + clockOffset)) + 600;
    if (wait > 2 ** 31 - 1) return;
    const timer = setTimeout(() => void refresh(), wait);
    return () => clearTimeout(timer);
  }, [deadline, clockOffset, refresh]);

  const act = useCallback(async (payload: Record<string, unknown>) => {
    if (!query) return false;
    setBusy(true);
    const reply = await apiRaw<(MatchSelectionResponse | BoxResponse) & { error?: string }>(path, { method: "POST", body: box ? { ...payload, box } : { ...payload, round } });
    latest.current++;
    setBusy(false);
    if (reply.status === 200 && reply.body) { accept(reply.body); setMessage(""); return true; }
    setMessage(reply.status === 0 ? "No connection. That wasn't saved — try again." : reply.body?.error || "Couldn't save that.");
    void refresh();
    return false;
  }, [path, query, box, round, refresh, accept]);

  return { data, boxData, message, busy, clockOffset, act };
}
