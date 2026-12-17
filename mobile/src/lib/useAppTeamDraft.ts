import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { draftBoardFor, type DraftCaptains, type TeamDraftResponse } from "@/lib/platform/teamDraftPicks";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { apiRaw } from "./api.ts";
import { useTripLive } from "./tripLive.ts";

/**
 * A saved trip's Team Draft in the app (website useTeamDraft, project_specs.md Golf Trips part 2e): loads
 * /api/golf-trips/<trip>/team-draft, refreshes the moment the server says a pick was made (owner 2026-12-15: picks show up fast;
 * docs/architecture/scaling.md), every 3s only while that signal isn't connected, and when the app comes back, and sends
 * start / pick / reset / confirm. The server decides every pick (only the captain on the clock or the organizer).
 */
export function useAppTeamDraft(tripId: string, open: boolean) {
  const [data, setData] = useState<TeamDraftResponse | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}/team-draft`;

  const refresh = useCallback(async () => {
    const ask = ++latest.current;
    const reply = await apiRaw<TeamDraftResponse & { error?: string }>(path);
    if (ask !== latest.current) return;
    if (reply.status === 0) { setMessage("No connection. The draft will update when you're back online."); return; }
    if (reply.status !== 200 || !reply.body) { setMessage(reply.body?.error || "Couldn't load the draft."); return; }
    setData(reply.body);
    setMessage("");
  }, [path]);

  const signalled = useTripLive(open ? tripId : null, "draft", () => void refresh());
  const every = checkEveryMs(signalled, 3_000);
  useEffect(() => {
    if (!open) return;
    void refresh();
    const poll = setInterval(() => void refresh(), every);
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void refresh(); });
    return () => { clearInterval(poll); sub.remove(); };
  }, [open, refresh, every]);

  const send = useCallback(async (payload: Record<string, unknown>) => {
    setBusy(true);
    const reply = await apiRaw<TeamDraftResponse & { error?: string }>(path, { method: "POST", body: payload });
    latest.current++; // newer than any reload still on its way
    setBusy(false);
    if (reply.status === 200 && reply.body) { setData(reply.body); setMessage(""); return; }
    setMessage(reply.status === 0 ? "No connection. That pick wasn't saved — try again." : reply.body?.error || "Couldn't save the pick.");
    void refresh();
  }, [path, refresh]);

  return {
    data, message, busy, refresh,
    start: () => send({ action: "start" }),
    reset: () => send({ action: "reset" }),
    confirm: () => send({ action: "confirm" }),
    // The name shows on this phone straight away (owner 2026-12-15); the server's answer replaces it, and a refused pick
    // (send reloads the draft) takes it back off.
    pick: (profileId: string) => {
      if (data) {
        const captains = Object.fromEntries(data.captains.flatMap((id, team) => id ? [[String(team), id]] : [])) as DraftCaptains;
        const team = draftBoardFor(data.members, captains, data.settings, data.draft.picks).turn;
        if (team !== null) {
          latest.current++; // drop a reload that was already on its way (it doesn't have this pick)
          setData({ ...data, draft: { ...data.draft, picks: [...data.draft.picks, { pickNumber: data.draft.picks.length + 1, profileId, team, pickedBy: data.viewer.profileId, pickedAt: new Date().toISOString() }] } });
        }
      }
      return send({ action: "pick", player: profileId, pickNumber: (data?.draft.picks.length ?? 0) + 1 });
    },
  };
}
