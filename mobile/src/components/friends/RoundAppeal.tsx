import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { appealHeading, type AppealInfo } from "@/lib/platform/roundAppeals";
import { SlideUp } from "~/components/SlideUp.tsx";
import { Button } from "~/components/Button.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";
import { showToast } from "~/components/Toast.tsx";

/**
 * Appeal an imported score (owner 2026-12-14, supabase/imported_round_appeals.sql): on my own round from an imported trip,
 * an Appeal button sits left of the gear. The form shows the round, course, date and imported score; I enter the correct
 * score (hole by hole when the round has holes) and Send. The importer gets a chat card with Accept / Decline; while it's
 * open the button says Under Appeal. The importer's own round is fixed straight away.
 * A League or Tourney round a scorekeeper submitted for me (owner 2026-12-30, supabase/scored_round_appeals.sql) gets
 * the same button: the appeal goes to that scorekeeper, and I can take it back while it waits. (A Play round I can
 * edit myself; a trip round goes through Corrections.)
 * `roundId` = the saved round's own id (a uuid), NOT its key: null until the sheet has loaded it.
 */
export function useRoundAppeal(roundId: string | null, source: string, mine: boolean) {
  const [info, setInfo] = useState<AppealInfo | null>(null);
  const [open, setOpen] = useState(false);
  const load = useCallback(async () => {
    // Any of my own rounds: the server says whether it can be appealed (an imported trip's, or one a scorekeeper submitted).
    void source;
    if (!mine || !roundId) { setInfo(null); return; }
    const reply = await apiGet<AppealInfo | null>(`/api/app/rounds/${encodeURIComponent(roundId)}/appeal`);
    setInfo(reply.ok ? reply.data : null);
  }, [roundId, source, mine]);
  useEffect(() => { void load(); }, [load]);

  if (!info) return { appealButton: null, appealSheet: null };
  const pending = info.appeal?.status === "pending";
  // My own waiting appeal on a scorekeeper's round can be taken back (the round counts again as it did).
  const canWithdraw = pending && info.kind === "scored";
  const withdraw = () => Alert.alert("Take Your Appeal Back?", "Your round will count again with the score it has now.", [
    { text: "Keep Waiting", style: "cancel" },
    { text: "Take It Back", style: "destructive", onPress: () => void apiJson(`/api/app/rounds/${encodeURIComponent(roundId ?? "")}/appeal`, { method: "DELETE" }).then((reply) => {
      showToast(reply.ok ? "Appeal taken back. Your round counts again." : reply.error);
      void load();
    }) },
  ]);
  const appealButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={canWithdraw ? "Under appeal. Take it back" : pending ? "Under appeal" : "Appeal score"} hitSlop={6} disabled={pending && !canWithdraw} onPress={() => (canWithdraw ? withdraw() : setOpen(true))}
      style={({ pressed }) => [styles.pill, pending && styles.pillWaiting, pressed && styles.pressed]}>
      <Text style={[styles.pillText, pending && styles.pillTextWaiting]}>{pending ? "Under Appeal" : "Appeal"}</Text>
    </Pressable>
  );
  const appealSheet = open && roundId ? <SlideUp onClose={() => setOpen(false)}>
    <AppealForm info={info} roundId={roundId} onDone={() => { setOpen(false); void load(); }} />
  </SlideUp> : null;
  return { appealButton, appealSheet };
}

function AppealForm({ info, roundId, onDone }: { info: AppealInfo; roundId: string; onDone: () => void }) {
  const [holes, setHoles] = useState<string[]>(() => (info.holes ?? []).map(String));
  const [total, setTotal] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The box grid's width, measured, so 9 boxes a row always fit inside the card (owner 2026-12-15: it ran off the left).
  const [gridWidth, setGridWidth] = useState(0);
  const GAP = 5;
  const cellWidth = gridWidth > 0 ? Math.floor((gridWidth - GAP * 8) / 9) : 0;
  const byHole = info.holes !== null;
  const scored = info.kind === "scored";
  const numbers = holes.map((h) => Number(h));
  const newTotal = byHole ? (numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 20) ? numbers.reduce((a, b) => a + b, 0) : null) : (/^\d+$/.test(total.trim()) ? Number(total) : null);

  async function send() {
    if (busy) return;
    if (newTotal === null || (!byHole && (newTotal < 18 || newTotal > 200))) { setProblem(byHole ? "Enter 1 to 20 on every hole." : "Enter a score from 18 to 200."); return; }
    setBusy(true);
    setProblem(null);
    const reply = await apiJson<{ data: { applied: boolean } }>(`/api/app/rounds/${encodeURIComponent(roundId)}/appeal`, { method: "POST", body: byHole ? { holes: numbers } : { total: newTotal } });
    setBusy(false);
    if (!reply.ok) { setProblem(reply.error); return; }
    if (reply.body.data.applied) showToast(`Score updated. Round ${info.roundNumber} now counts as ${newTotal}.`);
    else showToast(scored ? `Appeal sent. ${info.answererName ?? "The scorekeeper"} can accept or decline it.` : "Appeal sent. The trip's importer can accept or decline it.");
    onDone();
  }

  return (
    <GoldBox outline="none" style={styles.box}>
      <Text style={styles.title}>Appeal Score</Text>
      <Text style={styles.trip}>{info.tripName}</Text>
      <Text style={styles.line}>{appealHeading({ ...info, scored })}</Text>
      {scored && <Text style={styles.line}>{`Scored by ${info.answererName ?? "your scorekeeper"}. They can accept or decline your correction. The round doesn't count while it waits.`}</Text>}
      <View style={styles.scores}>
        <View style={styles.score}><Text style={styles.label}>{scored ? "Scored" : "Imported"}</Text><Text style={styles.big}>{info.total}</Text></View>
        <View style={styles.score}><Text style={styles.label}>Correct</Text><Text style={[styles.big, styles.gold]}>{newTotal ?? "—"}</Text></View>
      </View>
      {byHole ? (
        <View style={[styles.grid, { gap: GAP }]} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
          {cellWidth > 0 && holes.map((value, i) => (
            <View key={i} style={[styles.cell, { width: cellWidth }]}>
              <Text style={styles.hole}>{i + 1}</Text>
              <TextInput accessibilityLabel={`Hole ${i + 1}`} value={value} keyboardType="number-pad" maxLength={2} selectTextOnFocus
                onChangeText={(text) => setHoles((all) => all.map((h, j) => j === i ? text.replace(/\D/g, "") : h))}
                style={[styles.input, value !== String(info.holes![i]) && styles.inputChanged]} />
            </View>
          ))}
        </View>
      ) : (
        <TextInput accessibilityLabel="Correct score" value={total} onChangeText={(t) => setTotal(t.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={3}
          placeholder="Correct Score" placeholderTextColor={colors.searchFaint} style={[styles.input, styles.totalInput]} />
      )}
      {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
      <Button label={info.isImporter ? "Update Score" : "Send Appeal"} loading={busy} onPress={() => void send()} />
    </GoldBox>
  );
}

const styles = StyleSheet.create({
  pill: { height: 32, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.cream, alignItems: "center", justifyContent: "center" },
  pillWaiting: { borderColor: colors.goldBright },
  pillText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  pillTextWaiting: { color: colors.goldBright },
  pressed: { opacity: 0.7 },
  box: { paddingHorizontal: gutter, paddingVertical: 14, gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  trip: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  line: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  scores: { flexDirection: "row", gap: 24 },
  score: { gap: 2 },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.searchMuted },
  big: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream, fontVariant: ["tabular-nums"] },
  gold: { color: colors.goldBright },
  grid: { alignSelf: "stretch", flexDirection: "row", flexWrap: "wrap", minHeight: 44 },
  cell: { alignItems: "center", gap: 2 },
  hole: { fontFamily: fonts.semibold, fontSize: 11, color: colors.searchMuted },
  input: { width: "100%", height: 40, paddingVertical: 0, paddingHorizontal: 0, borderRadius: radius.chip, backgroundColor: colors.white, color: colors.page, textAlign: "center", textAlignVertical: "center", fontSize: 16, fontFamily: fonts.bold, includeFontPadding: false },
  inputChanged: { borderWidth: 2, borderColor: colors.goldBright },
  totalInput: { height: 46, fontSize: 18 },
  problem: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
});
