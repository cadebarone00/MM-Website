import { useCallback, useMemo, useRef } from "react";
import { attestCard, cardFor, tournamentMoved, tourneyCardRows, tourneyKeeperRows, tourneyScorekeeperSeat, type CodeTournament } from "@/lib/platform/codeTournaments";
import { apiJson } from "./api.ts";
import { nudgeMyLiveActivity } from "./liveActivityNudge.ts";
import { useScoreOutbox } from "./useScoreOutbox.ts";

/**
 * Keeping score in a Tourney round on the round sheet (owner 2026-12-30, Part 5b). Scores are saved on this phone first
 * and resent until the server has them (useScoreOutbox.ts, shared with Play); this hook says where a Tourney's changes
 * go and how to read them back. Keys: "p:<me>:<hole>" (my score), "k:<player>:<hole>" (a Scorekeeper round: a score I
 * enter as my group's scorekeeper, my own included), "a:<player>:<hole>" (the score I keep for the player
 * I attest); hole = index 0–17. Stored per account, tournament and round.
 * `reload` = load the tournament again (after a score reaches the server, so the card and everyone's colours are current).
 */
export function useTourneyScoring(tournament: CodeTournament, round: number, me: string, reload: () => Promise<boolean>) {
  const id = tournament.id;
  const saved = useCallback((key: string): unknown => {
    const [kind, who, hole] = key.split(":");
    if (kind === "p") return cardFor(tournament, who, round)[Number(hole)] ?? null;
    if (kind === "a") return attestCard(tournament, me, who, round)[Number(hole)] ?? null;
    if (kind === "k") return cardFor(tournament, who, round)[Number(hole)] ?? null;
    return undefined;
  }, [tournament, round, me]);
  // One reload at a time; a score that lands while one is running asks for one more after it.
  const reloading = useRef(false), again = useRef(false);
  const loadAgain = useCallback(() => {
    if (reloading.current) { again.current = true; return; }
    reloading.current = true;
    void reload().catch(() => false).finally(() => { reloading.current = false; if (again.current) { again.current = false; loadAgain(); } });
  }, [reload]);
  const refresh = useCallback(() => { nudgeMyLiveActivity(); loadAgain(); }, [loadAgain]);
  const post = useCallback(async (body: unknown) => {
    const reply = await apiJson<unknown>(`/api/app/code-tournaments/${encodeURIComponent(id)}`, { method: "POST", body });
    // Someone else saved at the same moment: not a real no. Keep the score (it is sent again) and load the latest first.
    if (!reply.ok && tournamentMoved(reply.code, reply.error)) { loadAgain(); return { ok: false as const, code: "changed", error: reply.error }; }
    return reply;
  }, [id, loadAgain]);
  const { pending, send, problem, waitingToSend, hasPending } = useScoreOutbox({ storageId: `tourney:${id}:${round}`, me, post, saved, data: tournament, onSent: refresh });

  // What is still on this phone, by hole index: it shows instead of the saved number and is grey until it is sent.
  const typed = useMemo(() => {
    const own: Record<number, number | null> = {}, kept: Record<string, Record<number, number | null>> = {}, keeper: Record<string, Record<number, number | null>> = {};
    for (const [key, value] of Object.entries(pending)) {
      const [kind, who, hole] = key.split(":");
      if (kind === "p" && who === me) own[Number(hole)] = value as number | null;
      if (kind === "a") (kept[who] ??= {})[Number(hole)] = value as number | null;
      if (kind === "k") (keeper[who] ??= {})[Number(hole)] = value as number | null;
    }
    return { own, kept, keeper };
  }, [pending, me]);
  const attesteeNow = useMemo(() => tourneyCardRows(tournament, me, round).attesteeId, [tournament, me, round]);
  const card = useMemo(() => tourneyCardRows(tournament, me, round, { own: typed.own, kept: attesteeNow ? typed.kept[attesteeNow] : undefined }), [tournament, me, round, typed, attesteeNow]);

  // A Scorekeeper round: my group, who keeps its card, and (when that is me) every player's row.
  const seat = useMemo(() => tourneyScorekeeperSeat(tournament, me, round), [tournament, me, round]);
  const keeper = useMemo(() => (seat?.iKeep ? tourneyKeeperRows(tournament, round, seat.players, typed.keeper) : null), [tournament, round, seat, typed]);
  /** Scorekeeper: a player's score on a hole (my own card goes this way too in a Scorekeeper round). */
  const setFor = useCallback((player: string, hole: number, strokes: number | null) =>
    void send(`k:${player}:${hole}`, strokes, { action: "keeperStrokes", round, hole: hole + 1, player, strokes }), [send, round]);

  const setStrokes = useCallback((hole: number, strokes: number | null) =>
    void send(`p:${me}:${hole}`, strokes, { action: "strokes", round, hole: hole + 1, strokes }), [send, me, round]);
  const setKept = useCallback((player: string, hole: number, strokes: number | null) =>
    void send(`a:${player}:${hole}`, strokes, { action: "attest", round, hole: hole + 1, player, strokes }), [send, round]);

  return { card, seat, keeper, setStrokes, setKept, setFor, problem, waitingToSend, hasPending };
}
