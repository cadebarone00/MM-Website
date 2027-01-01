import { useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { shareLink, SHARE_ICON } from "~/lib/shareLink.ts";
import { joinPath } from "@/lib/platform/codeInvites";
import { formatCode, roundTeeSheet, scorekeepersAfterPick, tourneyRoundMode, type CodeTournament, type TournamentCut } from "@/lib/platform/codeTournaments";
import { SCORING_MODES } from "@/lib/platform/tripScorekeeping";
import { tapInPath } from "@/lib/platform/tapIn";
import { liveSettingsFrom, type LiveVisibility } from "@/lib/platform/liveVisibility";
import { TournamentAddRound } from "~/components/tourneys/TournamentAddRound.tsx";
import { TournamentInvites } from "~/components/tourneys/TournamentInvites.tsx";
import { TournamentDocuments } from "~/components/tourneys/TournamentDocuments.tsx";
import { TournamentTeeEditor } from "~/components/tourneys/TournamentTeeEditor.tsx";
import { apiJson, shareUrl } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";
import { saveTournamentSettings } from "~/lib/tournamentSettingsSave.ts";

export function TournamentSettings({ tournament, reload, onDeleted }: { tournament: CodeTournament; reload: () => Promise<boolean>; onDeleted: () => void }) {
  const { session } = useAuth();
  const [expanded, setExpanded] = useState(false); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const [tvBoard, setTvBoard] = useState<"both" | "individual" | "match">("both");
  const [kind, setKind] = useState<"none" | "top" | "score">(tournament.cut?.kind ?? "none");
  const [cutValue, setCutValue] = useState(tournament.cut ? String(tournament.cut.value) : "");
  const [after, setAfter] = useState(tournament.cut?.after ?? 1);
  const [cutBaseline, setCutBaseline] = useState(JSON.stringify(tournament.cut ?? null));
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [reviewCut, setReviewCut] = useState(false);
  if (session?.user.id !== tournament.organizer) return null;
  const visibility = liveSettingsFrom(tournament.liveVisibility, tournament.livePlayersCanShare, tournament.isPublic ? "public" : "private");
  const livePath = needsRefresh || visibility.visibility === "private" ? null : tapInPath(tournament.watchCode);
  const liveUrl = livePath ? shareUrl(livePath) : null;
  async function send(body: object, nextCut?: TournamentCut | null) {
    setBusy(true); setMessage("");
    const result = await saveTournamentSettings(() => apiJson<Record<string, unknown>>(`/api/app/code-tournaments/${encodeURIComponent(tournament.id)}`, { method: "POST", body }), reload);
    setNeedsRefresh(result.needsRefresh); setMessage(result.message);
    if (result.needsRefresh && nextCut !== undefined) setReviewCut(true);
    if (result.saved && !result.needsRefresh && nextCut !== undefined) { setCutBaseline(JSON.stringify(nextCut)); setReviewCut(false); }
    setBusy(false);
  }
  async function refreshSettings() {
    setBusy(true);
    let refreshed = false;
    try { refreshed = await reload(); } catch { /* Keep recovery controls available. */ }
    setNeedsRefresh(!refreshed);
    setMessage(refreshed ? "Settings refreshed. Review the current settings before continuing." : "Could not refresh settings. Try again when connected.");
    setBusy(false);
  }
  function loadSavedCut() {
    setKind(tournament.cut?.kind ?? "none"); setCutValue(tournament.cut ? String(tournament.cut.value) : ""); setAfter(tournament.cut?.after ?? 1);
    setCutBaseline(JSON.stringify(tournament.cut ?? null)); setReviewCut(false); setMessage("Loaded the current saved cut.");
  }
  async function deleteTournament() {
    setBusy(true); setMessage("");
    let result: { ok: true } | { ok: false; error: string };
    try { result = await apiJson<Record<string, unknown>>(`/api/app/code-tournaments/${encodeURIComponent(tournament.id)}`, { method: "DELETE" }); } catch { result = { ok: false, error: "Could not reach the server." }; }
    setBusy(false);
    if (result.ok) onDeleted();
    else { setNeedsRefresh(true); setMessage(`${result.error} The tournament may have been deleted. Refresh before retrying.`); }
  }
  function changeVisibility(next: LiveVisibility, playersCanShare: boolean) {
    const apply = () => void send({ action: "visibility", visibility: next, playersCanShare });
    if (next === "public" && visibility.visibility !== "public") Alert.alert("Make tournament public?", "Anyone can find this tournament and view its public leaderboard.", [{ text: "Cancel", style: "cancel" }, { text: "Make public", onPress: apply }]); else apply();
  }
  function saveCut() {
    if (reviewCut || cutBaseline !== JSON.stringify(tournament.cut ?? null)) { setMessage("The saved cut may have changed. Load it and review your changes before saving."); return; }
    let cut: TournamentCut | null = null;
    if (kind !== "none") {
      const text = cutValue.trim(); const n = text.toUpperCase() === "E" ? 0 : Number(text);
      if (tournament.rounds.length < 2 || !/^[+-]?\d+$|^E$/i.test(text) || !Number.isInteger(n) || (kind === "top" ? n < 1 || n > 500 : n < -50 || n > 100) || after < 1 || after >= tournament.rounds.length) { setMessage("Enter a valid cut and choose a round before the final round."); return; }
      cut = { kind, value: n, after };
    }
    void send({ action: "cut", cut }, cut);
  }
  return <View style={styles.panel}><Button label={expanded ? "Close organizer settings" : "Organizer settings"} disabled={busy} onPress={() => setExpanded(!expanded)} />
    {expanded && <><Text style={styles.heading}>Tournament code · {formatCode(tournament.code)}</Text><View style={styles.row}><Button label="Share" icon={SHARE_ICON} disabled={busy} onPress={() => { void shareLink({ url: shareUrl(joinPath("tourney", tournament.code)), text: `Join ${tournament.name} on Balata with code ${formatCode(tournament.code)}` }).then(ok => { if (!ok) setMessage("Couldn't share. Press and hold the code to copy it."); }); }} /></View>
      {needsRefresh && <Button label="Refresh settings" disabled={busy} onPress={() => void refreshSettings()} />}<Text style={styles.heading}>Who can watch</Text><Text style={styles.text}>Current: {visibility.visibility}</Text><View style={styles.row}>{(["private", "link", "public"] as const).map(v => <Button key={v} label={v === "link" ? "Link only" : v === "public" ? "Public" : "Private"} selected={visibility.visibility === v} disabled={busy || needsRefresh} onPress={() => changeVisibility(v, visibility.playersCanShare)} />)}</View>
      <View style={styles.row}><Text style={styles.text}>Players can share the live link</Text><Switch accessibilityLabel="Players can share the live link" disabled={busy || needsRefresh} value={visibility.playersCanShare} onValueChange={v => changeVisibility(visibility.visibility, v)} /></View>
      {liveUrl && <><Text style={styles.heading}>Balata Live</Text><Text selectable style={styles.text}>{liveUrl}</Text><View style={styles.row}><Button label="Open live" disabled={busy} onPress={() => { void Linking.openURL(liveUrl).catch(() => setMessage("Could not open the live link.")); }} /><Button label="Share" icon={SHARE_ICON} disabled={busy} onPress={() => { void shareLink({ url: liveUrl, text: `Follow ${tournament.name} on Balata Live` }).then(ok => { if (!ok) setMessage("Could not share. Press and hold the link to copy it."); }); }} /></View><Text style={styles.heading}>TV mode</Text><View style={styles.row}>{(["both", "individual", "match"] as const).map(board => <Button key={board} label={board === "both" ? "Both" : board === "individual" ? "Individual" : "Match play"} selected={tvBoard === board} disabled={busy} onPress={() => setTvBoard(board)} />)}</View><View style={styles.row}><Button label="Open TV mode" disabled={busy} onPress={() => { void Linking.openURL(`${liveUrl}/tv?show=${tvBoard}`).catch(() => setMessage("Could not open TV mode.")); }} /><Button label="Share TV link" icon={SHARE_ICON} disabled={busy} onPress={() => { void shareLink({ url: `${liveUrl}/tv?show=${tvBoard}`, text: `${tournament.name} on Balata Live TV` }).then(ok => { if (!ok) setMessage("Could not share the TV link."); }); }} /></View></>}
      {tournament.status === "live" && <TournamentInvites tournamentId={tournament.id} net={tournament.scoring === "Net"} />}
      <TournamentAddRound tournament={tournament} reload={reload} />
      <TournamentTeeEditor tournament={tournament} reload={reload} />
      {/* The three ways to score (owner 2026-12-30, docs/architecture/scoring-modes.md), once supabase/tournament_scorekeeper.sql is run; until then the attesting On / Off switch. */}
      {tournament.scorekeeperAvailable ? <>
        <Text style={styles.heading}>How Each Round Is Scored</Text><Text style={styles.text}>Choose before scoring starts. In a Scorekeeper round one player of each tee sheet group keeps the whole group's card.</Text>
        {tournament.rounds.map(r => { const mode = tourneyRoundMode(tournament, r.number); const fixed = busy || needsRefresh || tournament.status !== "live" || !!r.scoringStartedAt; return <View key={r.number} style={{ gap: 6 }}>
          <Text style={styles.text}>Round {r.number}</Text>
          <View style={styles.row}>{SCORING_MODES.map(option => <Button key={option.id} label={option.label} selected={mode === option.id} disabled={fixed} onPress={() => { if (mode !== option.id) void send({ action: "scoringMode", round: r.number, mode: option.id }); }} />)}</View>
          <Text style={styles.text}>{SCORING_MODES.find(option => option.id === mode)?.note}</Text>
          {/* Who keeps each group's card: the first player unless another is picked. Can change during play (a phone died); scores already saved stay. */}
          {mode === "scorekeeper" && roundTeeSheet(tournament, r.number).groups.map((group, g) => { const picked = r.scorekeepers ?? []; const keeper = group.players.find(id => picked.includes(id)) ?? group.players[0]; return <View key={g} style={{ gap: 6 }}>
            <Text style={styles.text}>{`Group ${g + 1} scorekeeper`}</Text>
            <View style={styles.row}>{group.players.map(id => <Button key={id} label={tournament.players.find(p => p.profileId === id)?.name ?? "Player"} selected={keeper === id} disabled={busy || needsRefresh || tournament.status !== "live"}
              onPress={() => { if (keeper !== id) void send({ action: "scorekeepers", round: r.number, keepers: scorekeepersAfterPick(picked, group.players, id) }); }} />)}</View>
          </View>; })}
        </View>; })}
      </> : <>
        <Text style={styles.heading}>Round attestation</Text><Text style={styles.text}>Choose before scoring starts. When on, players verify one another's cards.</Text>
      {tournament.rounds.map(r => <View style={styles.row} key={r.number}><Text style={styles.text}>Round {r.number}: {r.attestationRequired === false ? "Off" : "On"}</Text><Switch accessibilityLabel={`Require attestation for round ${r.number}`} value={r.attestationRequired !== false} disabled={busy || needsRefresh || tournament.status !== "live" || !!r.scoringStartedAt || r.attestationRequired === undefined} onValueChange={required => void send({ action: "attestationSetting", round: r.number, required })} /></View>)}
      </>}
      <TournamentDocuments tournament={tournament} reload={async () => { await reload(); }} />
      <Text style={styles.heading}>Cut</Text>{(reviewCut || cutBaseline !== JSON.stringify(tournament.cut ?? null)) && <Button label="Load saved cut" disabled={busy || needsRefresh} onPress={loadSavedCut} />}{tournament.rounds.length < 2 ? <Text style={styles.text}>A cut needs two or more rounds.</Text> : <><View style={styles.row}>{(["none", "top", "score"] as const).map(k => <Button key={k} label={k === "none" ? "No cut" : k === "top" ? "Top players" : "Cut number"} disabled={busy || needsRefresh || tournament.status !== "live"} selected={kind === k} onPress={() => setKind(k)} />)}</View>{kind !== "none" && <><TextInput accessibilityLabel={kind === "top" ? "Players making the cut" : "Cut score to par"} value={cutValue} onChangeText={setCutValue} placeholder={kind === "top" ? "Number of players" : "e.g. +4 or E"} style={styles.input} /><Text style={styles.text}>Cut after round</Text><View style={styles.row}>{tournament.rounds.slice(0, -1).map(r => <Button key={r.number} label={String(r.number)} selected={after === r.number} disabled={busy || needsRefresh || tournament.status !== "live"} onPress={() => setAfter(r.number)} />)}</View></>}<Button label="Save cut" disabled={busy || needsRefresh || tournament.status !== "live"} onPress={saveCut} /></>}
      {tournament.status === "live" && <Button label="End tournament" disabled={busy || needsRefresh} onPress={() => Alert.alert("End tournament?", "Scores will lock and the event moves to past tournaments.", [{ text: "Cancel", style: "cancel" }, { text: "End tournament", style: "destructive", onPress: () => void send({ action: "end" }) }])} />}
      <Button label={busy ? "Working..." : "Delete tournament"} disabled={busy || needsRefresh} onPress={() => Alert.alert(`Delete ${tournament.name}?`, "This removes the tournament for everyone, including its rounds, scores and tee sheets. PDF file removal is attempted. Players keep their accounts. This cannot be undone.", [{ text: "Cancel", style: "cancel" }, { text: "Delete tournament", style: "destructive", onPress: () => void deleteTournament() }])} />
      {message ? <Text accessibilityRole="alert" style={styles.text}>{message}</Text> : null}
    </>}
  </View>;
}
function Button({ label, disabled, selected, onPress, icon }: { label: string; disabled: boolean; selected?: boolean; onPress: () => void; icon?: SFSymbol }) { return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected: !!selected }} disabled={disabled} onPress={onPress} style={[styles.button, icon && styles.iconRow, selected && styles.selected, disabled && { opacity: 0.4 }]}>{icon && <SymbolView name={icon} size={15} weight="semibold" tintColor={colors.cream} />}<Text style={styles.text}>{label}</Text></Pressable>; }
const styles = StyleSheet.create({ panel: { gap: 12, borderTopWidth: 1, borderTopColor: colors.avatarGold, paddingTop: 16 }, heading: { fontFamily: fonts.bold, color: colors.avatarGold, fontSize: 18 }, text: { fontFamily: fonts.regular, color: colors.cream, fontSize: 15 }, row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }, button: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.35), backgroundColor: withAlpha(colors.cream, 0.1) }, iconRow: { flexDirection: "row", alignItems: "center", gap: 6 }, selected: { backgroundColor: withAlpha(colors.goldBright, 0.25), borderColor: colors.goldBright }, input: { backgroundColor: colors.white, color: colors.page, padding: 12, borderRadius: 10 } });
