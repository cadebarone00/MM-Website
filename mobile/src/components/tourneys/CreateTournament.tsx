import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { shareLink, SHARE_ICON } from "~/lib/shareLink.ts";
import { joinPath } from "@/lib/platform/codeInvites";
import type { CodeRoundSetup } from "@/lib/platform/codeTournaments";
import type { ScoringCourse } from "@/lib/platform/personalRound";
import { TournamentInvites } from "~/components/tourneys/TournamentInvites.tsx";
import { apiJson, shareUrl } from "~/lib/api.ts";
import { courseLine, type CourseResult } from "~/lib/courses.ts";
import { shownJoinCode } from "~/lib/play.ts";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";

type Round = { date: string; setup: CodeRoundSetup };
export function CreateTournament({ visible, close, onOpen }: { visible: boolean; close: () => void; onOpen: (id: string) => void }) {
  const [name, setName] = useState(""); const [scoring, setScoring] = useState<"Gross" | "Net">("Gross");
  const [plays, setPlays] = useState(true); const [handicap, setHandicap] = useState("");
  const [rounds, setRounds] = useState<Round[]>([]); const [query, setQuery] = useState("");
  const [courses, setCourses] = useState<CourseResult[]>([]); const [course, setCourse] = useState<ScoringCourse | null>(null);
  const [teeIndex, setTeeIndex] = useState(0); const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [attribution, setAttribution] = useState("");
  const [made, setMade] = useState<{ id: string; code: string } | null>(null); const [copyMessage, setCopyMessage] = useState("");
  useEffect(() => {
    if (!visible || course || query.trim().length < 2) { setCourses([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => { void apiJson<{ courses?: CourseResult[]; attribution?: string }>(`/api/app/courses/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      if (result.ok && Array.isArray(result.body.courses)) { setCourses(result.body.courses); setAttribution(result.body.attribution ?? ""); }
      else { setCourses([]); setError(result.ok ? "Couldn't search courses." : result.error); }
    }); }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, course, visible]);
  async function select(result: CourseResult) {
    setBusy(true); setError("");
    const reply = await apiJson<{ course?: ScoringCourse }>(`/api/app/rounds/course/${encodeURIComponent(result.ref)}`);
    setBusy(false);
    if (!reply.ok || !reply.body.course || reply.body.course.custom || reply.body.course.par.length < 9) { setError(reply.ok ? "This course has no complete scorecard. Choose another." : reply.error); return; }
    setCourse(reply.body.course); setTeeIndex(0); setCourses([]);
  }
  function addRound() {
    if (!course) { setError("Choose a course with a scorecard."); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) { setError("Enter a valid round date (YYYY-MM-DD)."); return; }
    const holes = course.par.length >= 18 ? 18 : 9;
    const setup: CodeRoundSetup = { course: { ref: course.ref, name: course.name, place: course.place, par: course.par.slice(0, holes), ...(course.strokeIndex && { strokeIndex: course.strokeIndex.slice(0, holes) }) }, tee: course.tees[teeIndex] ?? null };
    setRounds(old => [...old, { date, setup }]); setCourse(null); setQuery(""); setError("");
  }
  async function create() {
    const h = Number(handicap); const needsHandicap = scoring === "Net" && plays;
    if (!name.trim() || !rounds.length) { setError("Enter a name and add at least one round."); return; }
    if (needsHandicap && (!handicap.trim() || !Number.isFinite(h) || h < -10 || h > 54)) { setError("Enter a handicap index from -10 to 54."); return; }
    setBusy(true); setError("");
    const reply = await apiJson<{ id?: string; code?: string }>("/api/app/code-tournaments", { method: "POST", body: { name: name.trim(), scoring, plays, handicap: needsHandicap ? h : null, rounds } });
    setBusy(false);
    if (reply.ok && reply.body.id && reply.body.code) setMade({ id: reply.body.id, code: reply.body.code });
    else setError(reply.ok ? "Couldn't confirm the tournament was created. Check your tournament list before trying again." : `${reply.error} Check your tournament list before retrying.`);
  }
  function finish() { if (busy) return; setName(""); setScoring("Gross"); setPlays(true); setHandicap(""); setRounds([]); setQuery(""); setCourse(null); setError(""); setMade(null); setCopyMessage(""); close(); }
  return <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={finish}><View style={styles.page}>
    <View style={styles.header}><Text style={styles.title}>{made ? "Tournament created" : "Create a Tournament"}</Text></View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {made ? <><Text style={styles.text}>{name}</Text><Text style={styles.title}>{shownJoinCode(made.code)}</Text><Button label="Share" icon={SHARE_ICON} disabled={busy} onPress={() => { void shareLink({ url: shareUrl(joinPath("tourney", made.code)), text: `Join ${name} on Balata with code ${shownJoinCode(made.code)}` }).then(ok => setCopyMessage(ok ? "" : "Couldn't share. Press and hold the code to copy it.")); }} />{copyMessage ? <Text style={styles.text}>{copyMessage}</Text> : null}<TournamentInvites tournamentId={made.id} net={scoring === "Net"} /><Button label="Open tournament" disabled={busy} onPress={() => { const id = made.id; finish(); onOpen(id); }} /></> : <>
        <Text style={styles.text}>Tournament name</Text><TextInput accessibilityLabel="Tournament name" value={name} onChangeText={setName} maxLength={60} placeholder="Tournament name" style={styles.input} />
        <Text style={styles.text}>Scoring</Text><View style={styles.buttons}>{(["Gross", "Net"] as const).map(value => <Button key={value} label={value} selected={scoring === value} disabled={busy} onPress={() => setScoring(value)} />)}</View>
        <View style={styles.switch}><Text style={styles.text}>I'm playing</Text><Switch accessibilityLabel="I'm playing" value={plays} onValueChange={setPlays} /></View>
        {plays && scoring === "Net" && <><Text style={styles.text}>Your handicap index</Text><TextInput accessibilityLabel="Handicap index" value={handicap} onChangeText={setHandicap} keyboardType="numbers-and-punctuation" placeholder="e.g. 12.3" style={styles.input} /></>}
        <Text style={styles.heading}>Rounds</Text>{rounds.map((r, i) => <View style={styles.switch} key={i}><Text style={styles.text}>Round {i + 1} · {courseDisplayName(r.setup.course.name)} · {r.date}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Remove round ${i + 1}`} onPress={() => setRounds(old => old.filter((_, j) => j !== i))}><Text style={styles.link}>Remove</Text></Pressable></View>)}
        {!course ? <><TextInput accessibilityLabel="Search courses" value={query} onChangeText={v => { setQuery(v); setError(""); }} placeholder="Search course or city" style={styles.input} />{courses.map(c => <Pressable key={c.ref} accessibilityRole="button" onPress={() => void select(c)} style={styles.result}><Text style={styles.resultName}>{courseDisplayName(c.name)}</Text><Text>{courseLine(c)}</Text></Pressable>)}{attribution ? <Text style={styles.text}>{attribution}</Text> : null}</> : <><Text style={styles.text}>{courseDisplayName(course.name)} · {course.par.length >= 18 ? 18 : 9} holes</Text><Button label="Change course" disabled={busy} onPress={() => setCourse(null)} />{course.tees.map((tee, i) => <Button key={i} label={tee.name} selected={teeIndex === i} disabled={busy} onPress={() => setTeeIndex(i)} />)}<TextInput accessibilityLabel="Round date, year month day" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" style={styles.input} /><Button label="Add round" disabled={busy} onPress={addRound} /></>}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}<Button label={busy ? "Working…" : "Create tournament"} disabled={busy} onPress={() => void create()} />
      </>}
    </ScrollView></View></Modal>;
}
function Button({ label, onPress, disabled, selected, icon }: { label: string; onPress: () => void; disabled?: boolean; selected?: boolean; icon?: SFSymbol }) { return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected: !!selected }} disabled={disabled} onPress={onPress} style={[styles.button, icon && styles.iconRow, selected && styles.selected, disabled && { opacity: 0.5 }]}>{icon && <SymbolView name={icon} size={15} weight="semibold" tintColor={colors.cream} />}<Text style={styles.text}>{label}</Text></Pressable>; }
const styles = StyleSheet.create({ iconRow: { flexDirection: "row", alignItems: "center", gap: 6 }, page: { flex: 1, padding: gutter, backgroundColor: colors.page }, header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream }, content: { gap: 12, paddingVertical: 20 }, text: { fontFamily: fonts.regular, fontSize: 16, color: colors.cream }, heading: { fontFamily: fonts.bold, fontSize: 19, color: colors.avatarGold }, input: { backgroundColor: colors.white, borderRadius: radius.control, padding: 13, fontSize: 16, color: colors.page }, buttons: { flexDirection: "row", gap: 10 }, button: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.35), backgroundColor: withAlpha(colors.cream, 0.1), alignItems: "center" }, selected: { backgroundColor: withAlpha(colors.goldBright, 0.25), borderColor: colors.goldBright }, switch: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }, link: { color: colors.avatarGold, fontFamily: fonts.bold }, result: { backgroundColor: colors.white, padding: 12, borderRadius: radius.control }, resultName: { fontFamily: fonts.bold, color: colors.page }, error: { color: colors.errorOnMaroon, fontFamily: fonts.regular, fontSize: 15 } });
