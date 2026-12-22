import { useEffect, useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { statsEditBody, statsEditStart } from "@/lib/platform/playerRoundStatEdits";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { showToast } from "~/components/Toast.tsx";
import { ScoringSheet } from "~/components/round/ScoringSheet.tsx";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { apiJson } from "~/lib/api.ts";
import { takeRoundForStats } from "~/lib/statsEditStore.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

/**
 * Edit my stats after a round is submitted (owner 2026-12-10, project_specs.md "Edit my stats after a round is
 * submitted"): THE scorecard (ScoringSheet `statsEdit`) with my scores frozen and putts / fairways / greens / penalties
 * live. Save Stats → PATCH /api/app/rounds/mine/stats → back to my round (Profile reloads on return).
 */
export default function EditStats() {
  const [round] = useState(takeRoundForStats);
  useEffect(() => { if (!round) router.back(); }, [round]);
  if (!round) return <View />;
  return <EditStatsPage round={round} onDone={() => router.back()} />;
}

/** The page itself; `save` = the simulator's pretend save (default: the real server). */
export function EditStatsPage({ round, onDone, save }: { round: ProfileHistoryRound; onDone: () => void; save?: (stats: ReturnType<typeof statsEditBody>) => Promise<string | null> }) {
  useLightStatusBar();
  const start = useMemo(() => statsEditStart(round), [round]);
  const [stats, setStats] = useState<MyStats>(start.stats);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(stats) !== JSON.stringify(start.stats);

  async function submit() {
    setSaving(true);
    const body = statsEditBody(round, stats);
    const problem = save ? await save(body) : await apiJson("/api/app/rounds/mine/stats", { method: "PATCH", body: { id: round.id, stats: body } })
      .then((reply) => (reply.ok ? null : reply.error || "Couldn't save that. Try again."));
    setSaving(false);
    if (problem) { showToast(`Couldn't save. ${problem}`); return; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onDone();
  }
  const back = () => {
    if (!dirty) { onDone(); return; }
    Alert.alert("Discard changes?", "Your stat changes won't be saved.", [
      { text: "Keep Editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: onDone },
    ]);
  };

  return (
    <ScoringSheet page={{ onBack: back }} statsEdit open onOpenChange={() => {}} people={[{ key: "me", name: "Me", strokes: start.strokes }]} meKey="me"
      par={start.par} range={start.range} stats myStats={stats} onMyStats={setStats} onStrokes={() => {}}
      onFinish={() => {}} holeAlert={() => false} game={null} gameFits sideGames={undefined} inputs={Array.from({ length: 18 }, () => ({}))} onPick={() => {}}
      onSubmit={() => void submit()} submitting={saving} locked={false} parDefault={false} />
  );
}
