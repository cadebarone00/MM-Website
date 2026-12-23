import { useEffect, useState } from "react";
import * as Haptics from "expo-haptics";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { router } from "expo-router";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView } from "~/components/ScrollView.tsx";
import { Medal } from "~/components/DrillMedal.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { PageHeader } from "~/components/PageHeader.tsx";
import { AROUND_WORLD_ATTEMPTS, aroundWorldResult } from "~/lib/aroundWorld.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";

type Difficulty = "Easy" | "Medium" | "Hard";
type Step = "setup" | "playing" | "results";
const HAS_LIQUID_GLASS = Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
const distances: Record<Difficulty, number> = { Easy: 3, Medium: 5, Hard: 8 };

export default function DrillStart() {
  useLightStatusBar();
  const [difficulty, setDifficulty] = useState<Difficulty>("Easy");
  const [me, setMe] = useState<{ name: string; photo: string | null }>({ name: "You", photo: null });
  const [bests, setBests] = useState<Partial<Record<Difficulty, number>>>({});
  useEffect(() => {
    let active = true;
    void apiGet<MyProfileReply>("/api/app/profile").then((reply) => {
      if (!active || !reply.ok || reply.data?.page?.status !== "ok") return;
      const { displayName, avatarSrc } = reply.data.page.profile.identity;
      setMe({ name: displayName || "You", photo: avatarSrc ?? null });
    });
    void apiJson<{ bests: Partial<Record<Difficulty, number>> }>("/api/app/drills").then((reply) => { if (active && reply.ok) setBests(reply.body.bests); });
    return () => { active = false; };
  }, []);
  const [session, setSession] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("setup");
  const [shots, setShots] = useState<boolean[]>([]);
  const result = aroundWorldResult(shots.filter(Boolean).length);
  const reset = () => { setShots([]); setStep("setup"); };
  const start = async () => {
    if (busy) return; setBusy(true); setProblem(null);
    const reply = await apiJson<{ sessionId: string }>("/api/app/drills", { method: "POST", body: { drillId: "around-the-world", drillName: "Around the World", section: "Putting", difficulty } });
    setBusy(false);
    if (!reply.ok) { setProblem(reply.error); return; }
    setShots([]); setSession(reply.body.sessionId); setStep("playing");
  };
  const finish = async () => {
    if (shots.length !== AROUND_WORLD_ATTEMPTS || !result || !session || busy) return;
    setBusy(true); setProblem(null);
    const reply = await apiJson(`/api/app/drills/${session}`, { method: "PATCH", body: { finish: true, made: shots.filter(Boolean).length } });
    setBusy(false); if (!reply.ok) { setProblem(reply.error); return; }
    setBests((old) => ({ ...old, [difficulty]: Math.max(old[difficulty] ?? 0, result.score) }));
    setSession(null); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setStep("results");
  };
  const back = () => {
    if (step === "setup") { router.back(); return; }
    if (step === "results") { reset(); return; }
    Alert.alert("Cancel drill?", "Your unfinished drill will not count as played.", [
      { text: "Keep playing", style: "cancel" },
      { text: "Cancel drill", style: "destructive", onPress: () => { void (async () => {
        if (!session || busy) return; setBusy(true); setProblem(null);
        const reply = await apiJson(`/api/app/drills/${session}`, { method: "PATCH", body: { cancel: true } });
        setBusy(false); if (!reply.ok) { setProblem(reply.error); return; }
        setSession(null); reset();
      })(); } },
    ]);
  };
  return <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
    <View style={styles.header}><PageHeader title="Around the World" back onBack={back} tone="dark" /></View>
    <ScrollView contentContainerStyle={styles.content}>
      {problem && <Text accessibilityRole="alert" style={styles.description}>{problem}</Text>}
      {step === "setup" && <>
        <LiftedBox outline="none" style={styles.lobbyBox} contentStyle={styles.setupBox}>
          <View style={styles.setupHeader}><View style={styles.flex}><Text style={styles.cardTitle}>Around the World</Text><Text style={styles.drillType}>Putting</Text></View><View style={styles.best}><Medal medal={bests[difficulty] == null ? "No medal" : aroundWorldResult(bests[difficulty]! / 10)?.medal ?? "No medal"} width={42} /><Text style={styles.bestValue}>{bests[difficulty] == null ? "--" : bests[difficulty]}</Text></View></View>
          <View style={styles.parameters}><Text style={styles.distance}>{distances[difficulty]} feet from the hole</Text><Text style={styles.copy}>1 point per make</Text></View>
          <View style={styles.lobbyTabs} accessibilityRole="tablist">{(["Easy", "Medium", "Hard"] as const).map((d) => <Pressable key={d} accessibilityRole="tab" accessibilityState={{ selected: difficulty === d }} onPress={() => { if (difficulty !== d) { Haptics.selectionAsync().catch(() => {}); setDifficulty(d); } }} style={({ pressed }) => [styles.lobbyTab, difficulty === d && styles.lobbyTabActive, pressed && styles.lobbyTabPressed]}>{difficulty === d && HAS_LIQUID_GLASS && <GlassView pointerEvents="none" glassEffectStyle="regular" colorScheme="dark" style={styles.lobbyGlass} />}<Text style={[styles.lobbyTabText, difficulty === d && styles.lobbyTabTextActive]}>{d}</Text>{difficulty === d && <Svg pointerEvents="none" style={styles.lobbyGlow} viewBox="0 0 100 20" preserveAspectRatio="none"><Defs><RadialGradient id="drillTabGlow" cx="50%" cy="100%" rx="50%" ry="100%"><Stop offset="0" stopColor={colors.goldBright} stopOpacity={0.4} /><Stop offset="1" stopColor={colors.goldBright} stopOpacity={0} /></RadialGradient></Defs><Ellipse cx="50" cy="20" rx="50" ry="20" fill="url(#drillTabGlow)" /></Svg>}</Pressable>)}</View>
        </LiftedBox>
        <Text style={styles.sectionTitle}>Rules</Text><View style={styles.ruleLine} />
        <View style={styles.bulletRow}><View style={styles.diamond} /><Text style={styles.bullet}>Place ten balls around the hole, {distances[difficulty]} feet away.</Text></View><View style={styles.bulletRow}><View style={styles.diamond} /><Text style={styles.bullet}>Putt each ball once.</Text></View>
        <Text style={styles.sectionTitle}>Scoring</Text><View style={styles.ruleLine} />
        <View style={styles.bulletRow}><View style={styles.diamond} /><Text style={styles.bullet}>Earn 1 point for each putt made.</Text></View><View style={styles.bulletRow}><View style={styles.diamond} /><Text style={styles.bullet}>The goal is 10/10.</Text></View>
        <View style={styles.playerSpace} />
        <LiftedBox outline="none" contentStyle={styles.playerCard}><View style={styles.playerContents}><View style={styles.avatarOffset}><Avatar name={me.name} photoUrl={me.photo} size={40} /></View><View style={styles.flex}><Text style={styles.playerName}>{me.name}</Text><Text style={styles.playerDrill}>Around the World</Text><Text style={styles.playerType}>Putting</Text></View><View style={styles.medalGroup}><View style={styles.difficultyPill}><Text style={styles.difficultyPillText}>{difficulty}</Text></View><Medal medal={bests[difficulty] == null ? "No medal" : aroundWorldResult(bests[difficulty]! / 10)?.medal ?? "No medal"} width={42} /></View></View></LiftedBox>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void start()} style={styles.button}><Text style={styles.buttonText}>Start Drill</Text></Pressable>
      </>}
      {step === "playing" && <>
        <Text style={styles.eyebrow}>{difficulty.toUpperCase()} ? {distances[difficulty]} FEET</Text><Text style={styles.title}>Your putts</Text>
        <Text style={styles.description}>Record each putt as you play or enter them after all ten.</Text>
        <View style={styles.counterCard}><Text style={styles.cardTitle}>{shots.length} OF 10 RECORDED</Text><Text style={styles.count}>{shots.filter(Boolean).length}<Text style={styles.countTotal}> made</Text></Text><View style={styles.dots}>{Array.from({ length: 10 }, (_, i) => <View key={i} style={[styles.dot, i < shots.length && (shots[i] ? styles.dotMade : styles.dotMiss)]} />)}</View></View>
        {shots.length < 10 ? <View style={styles.options}><Pressable accessibilityRole="button" onPress={() => setShots([...shots, false])} style={styles.secondary}><Text style={styles.optionTitle}>Missed</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setShots([...shots, true])} style={[styles.secondary, styles.selected]}><Text style={styles.optionTitle}>Made</Text></Pressable></View> : <Pressable accessibilityRole="button" disabled={busy} onPress={() => void finish()} style={styles.button}><Text style={styles.buttonText}>See Results</Text></Pressable>}
        {shots.length > 0 && <Pressable accessibilityRole="button" onPress={() => setShots(shots.slice(0, -1))} style={styles.undo}><Text style={styles.undoText}>Undo last putt</Text></Pressable>}
      </>}
      {step === "results" && result && <><Text style={styles.eyebrow}>DRILL COMPLETE · {difficulty.toUpperCase()}</Text><Text style={styles.title}>Nice work.</Text><View style={styles.resultCard}><Medal medal={result.medal} width={130} /><Text style={styles.resultScore}>{result.score}<Text style={styles.countTotal}> / 100</Text></Text><Text style={styles.resultMedal}>{result.medal.toUpperCase()}</Text><Text style={styles.optionSub}>{result.mastered ? "Drill mastered" : `${shots.filter(Boolean).length} of 10 putts made`}</Text></View><Pressable accessibilityRole="button" onPress={start} style={styles.button}><Text style={styles.buttonText}>Try Again</Text></Pressable><Pressable accessibilityRole="button" onPress={reset} style={styles.undo}><Text style={styles.undoText}>Change difficulty</Text></Pressable><Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.undo}><Text style={styles.undoText}>Back to library</Text></Pressable></>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({drillType:{fontFamily:fonts.semibold,color:colors.goldBright,fontSize:14,marginTop:2},lobbyBox:{marginTop:4,shadowColor:colors.gold,shadowOpacity:0.2,shadowRadius:18,shadowOffset:{width:0,height:7}},setupBox:{paddingTop:10,paddingHorizontal:14},lobbyTabs:{flexDirection:"row",marginTop:0,marginHorizontal:-14,paddingHorizontal:8,paddingTop:4,backgroundColor:withAlpha(colors.ink, 0.20),borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:withAlpha(colors.cream, 0.18)},lobbyTab:{flex:1,alignItems:"center",justifyContent:"center",minHeight:49,borderRadius:10},lobbyTabActive:{backgroundColor:withAlpha(colors.cream, 0.06)},lobbyTabPressed:{opacity:0.7,transform:[{scale:0.97}]},lobbyGlass:{position:"absolute",top:0,bottom:0,left:0,right:0,borderRadius:10,overflow:"hidden"},lobbyTabText:{fontFamily:fonts.semibold,fontSize:15,color:withAlpha(colors.cream, 0.65)},lobbyTabTextActive:{fontFamily:fonts.bold,color:colors.cream},lobbyGlow:{position:"absolute",bottom:0,width:"75%",height:5},setupHeader:{flexDirection:"row",alignItems:"flex-start",gap:12},flex:{flex:1},bestRow:{flexDirection:"row",alignItems:"flex-start",gap:8},best:{alignItems:"center",marginTop:-10},bestLabel:{fontFamily:fonts.bold,color:colors.goldBright,fontSize: 11},bestValue:{fontFamily:fonts.bold,color:colors.cream,fontSize:20},difficulty:{flex:1,alignItems:"center",borderWidth:1,borderColor:colors.searchLine,borderRadius:10,paddingVertical:9},distance:{fontFamily:fonts.bold,color:colors.cream,fontSize:22,lineHeight:28},ruleLine:{height:StyleSheet.hairlineWidth,backgroundColor:colors.wizardLine,marginBottom:9},parameters:{paddingTop:4,paddingBottom:8,gap:2},bulletRow:{flexDirection:"row",alignItems:"flex-start",gap:10,marginBottom:4},diamond:{width:6,height:6,backgroundColor:colors.goldBright,transform:[{rotate:"45deg"}],marginTop:8,marginLeft:2},bullet:{flex:1,fontFamily:fonts.regular,color:colors.cream,fontSize:15,lineHeight:22,marginBottom:4},playerSpace:{flexGrow:1,minHeight:16},playerName:{fontFamily:fonts.semibold,color:colors.cream,fontSize:15,lineHeight:17},medalGroup:{flexDirection:"row",alignItems:"flex-start",gap:4},difficultyPill:{borderWidth:1,borderColor:colors.wizardLine,borderRadius:radius.chip,paddingHorizontal:5,paddingVertical:0},difficultyPillText:{fontFamily:fonts.semibold,color:colors.goldBright,fontSize: 11,lineHeight: 14,transform:[{translateY:1}]},playerType:{fontFamily:fonts.regular,color:colors.searchMuted,fontSize:13,lineHeight:15},playerDrill:{fontFamily:fonts.semibold,color:colors.goldBright,fontSize:13,lineHeight:15},playerCard:{paddingHorizontal:12,paddingVertical:9},avatarOffset:{transform:[{translateY:-2}]},playerContents:{flexDirection:"row",alignItems:"center",gap:12,transform:[{translateY:2}]},page:{flex:1,backgroundColor:colors.page},header:{paddingHorizontal:gutter},content:{flexGrow:1,paddingHorizontal:gutter,paddingTop:14,paddingBottom:16},eyebrow:{fontFamily:fonts.bold,color:colors.goldBright,fontSize:11,letterSpacing:1.3},title:{fontFamily:fonts.bold,color:colors.cream,fontSize:32,marginTop:4},description:{fontFamily:fonts.regular,color:colors.searchMuted,fontSize:16,lineHeight:23,marginTop:6,marginBottom:18},card:{backgroundColor:colors.searchField,borderRadius:radius.card,padding:16,gap:9},cardTitle:{fontFamily:fonts.bold,color:colors.cream,fontSize:18},copy:{fontFamily:fonts.regular,color:colors.cream,fontSize:15,lineHeight:21},sectionTitle:{fontFamily:fonts.bold,color:colors.cream,fontSize:19,marginTop:18,marginBottom:6},options:{flexDirection:"row",gap:8},option:{flex:1,backgroundColor:colors.searchField,borderWidth:1,borderColor:colors.searchLine,borderRadius:radius.control,padding:12,minHeight:72,justifyContent:"center"},selected:{borderColor:colors.goldBright,backgroundColor:colors.avatarFill},optionTitle:{fontFamily:fonts.semibold,color:colors.cream,fontSize:15},optionSub:{fontFamily:fonts.regular,color:colors.searchMuted,fontSize:13,marginTop:4},threshold:{fontFamily:fonts.bold,color:colors.goldBright,fontSize: 11,letterSpacing:0.4,marginTop:20,textAlign:"center"},button:{backgroundColor:colors.gold,borderRadius:radius.control,minHeight:54,alignItems:"center",justifyContent:"center",marginTop:22},buttonText:{fontFamily:fonts.bold,color:colors.page,fontSize:17},counterCard:{backgroundColor:colors.searchField,borderRadius:radius.card,padding:24,alignItems:"center",gap:8},counter:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:24,marginTop:12},counterButton:{width:48,height:48,borderRadius:24,backgroundColor:colors.control,alignItems:"center",justifyContent:"center"},count:{fontFamily:fonts.bold,color:colors.cream,fontSize:44},countTotal:{fontFamily:fonts.regular,color:colors.searchMuted,fontSize:20},dots:{flexDirection:"row",gap:6,marginTop:12},dot:{width:20,height:20,borderRadius:10,backgroundColor:colors.searchLine},dotMade:{backgroundColor:colors.goldBright},dotMiss:{backgroundColor:colors.searchMuted},secondary:{flex:1,borderWidth:1,borderColor:colors.searchLine,backgroundColor:colors.searchField,borderRadius:radius.control,alignItems:"center",padding:17,marginTop:14},undo:{alignItems:"center",padding:14},undoText:{color:colors.goldBright,fontFamily:fonts.semibold,fontSize:15},resultCard:{backgroundColor:colors.searchField,borderRadius:18,padding:28,alignItems:"center",marginTop:20},resultScore:{fontFamily:fonts.bold,color:colors.cream,fontSize:54,marginTop:8},resultMedal:{fontFamily:fonts.bold,color:colors.goldBright,fontSize:19,letterSpacing:1}});

