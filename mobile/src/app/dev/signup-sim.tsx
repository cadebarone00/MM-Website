import React, { useEffect, useRef, useState } from "react";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { SymbolView } from "expo-symbols";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NAME_MAX, suggestUsername, usernameProblem } from "@/lib/profile/profileEdit";
import { AuthField, AuthFrame, AuthLink, AuthMessage, AuthSmall } from "~/components/auth/AuthFrame.tsx";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { Button } from "~/components/Button.tsx";
import { LaunchBackdrop } from "~/components/LaunchBackdrop.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { LegalDocSheet, type LegalDoc } from "~/components/dev/LegalDocSheet.tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { CODE_LENGTH, cleanCode, isEmail, passwordCheck, statusWords } from "~/lib/onboardingFlow.ts";
import {
  SIM_CODE, SIM_PASSWORD, SIM_PEOPLE, SIM_PROBLEMS, SIM_SCREENS, simBack, simBirthday, simCode, simLogIn, simPassword, simProgress, simSave, simSignUp,
  simStartBirthday, type SimPerson, type SimProblem, type SimScreen,
} from "~/lib/signupSim.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/** How long a pretend server call "takes", so the loading words (Sending code…, Saving…) show like the real thing. */
const WAIT_MS = 700;
const wait = () => new Promise((resolve) => setTimeout(resolve, WAIT_MS));

type Notice = "ineligible" | "password-saved" | null;
type Sim = {
  person: SimPerson; problem: SimProblem; termsNeeded: boolean; email: string;
  go: (screen: SimScreen, notice?: Notice) => void; showDoc: (doc: LegalDoc) => void; notice: Notice;
};

/**
 * Dev only: Account Creation simulator (project_specs.md "Account Creation simulator"). Every Sign up / Log in screen with
 * the same pieces and words as the real ones (app/start/*, app/onboarding/*), answered by a pretend server
 * (lib/signupSim.ts): no account is made, no email is sent, nothing is saved, and this phone's own login is never touched.
 * Terms of Service / Privacy Policy open the drafts from docs/legal. Every box has autofill off, so the iPhone never offers
 * to save a pretend password to the Keychain.
 */
export default function SignupSimulator() {
  const [screen, setScreen] = useState<SimScreen>("welcome");
  const [visit, setVisit] = useState(0); // a new visit = fresh boxes, like opening the real screen again
  const [person, setPerson] = useState<SimPerson>("new");
  const [problem, setProblem] = useState<SimProblem>("none");
  const [termsNeeded, setTermsNeeded] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [doc, setDoc] = useState<LegalDoc | null>(null);
  const [email, setEmail] = useState("golfer@example.com");

  const go = (next: SimScreen, nextNotice: Notice = null) => { setNotice(nextNotice); setScreen(next); setVisit((v) => v + 1); };
  const sim: Sim = { person, problem, termsNeeded, email, go, showDoc: setDoc, notice };
  const props = { sim, setEmail };

  return (
    <SimulatorShell title="Account Creation simulator" ownsSafeArea controls={<>
      <SimRow label="Person" items={SIM_PEOPLE} value={person} onChange={setPerson} />
      <SimRow label="Problem" items={SIM_PROBLEMS} value={problem} onChange={setProblem} />
      <SimRow label="Terms on Last step" items={[[false, "Already agreed"], [true, "Still needed"]]} value={termsNeeded} onChange={setTermsNeeded} />
      <SimRow label="Jump to" items={SIM_SCREENS.map(([id, label]) => [id, label])} value={screen} onChange={(next) => go(next)} />
      <SimRow label="Read" items={[["terms", "Terms"], ["privacy", "Privacy"]]} value={doc ?? ("" as LegalDoc)} onChange={setDoc} />
      <SimButton label="Start over" onPress={() => go("welcome")} />
    </>}>
      <React.Fragment key={`${screen}-${visit}`}>
        {screen === "welcome" && <Welcome {...props} />}
        {screen === "sign-up" && <SignUp {...props} />}
        {screen === "verify" && <Code {...props} kind="signup" />}
        {screen === "password" && <NewPassword {...props} kind="create" />}
        {screen === "name" && <Name {...props} />}
        {screen === "birthday" && <Birthday {...props} />}
        {screen === "photo" && <Photo {...props} />}
        {screen === "settings" && <LastStep {...props} />}
        {screen === "created" && <Created {...props} />}
        {screen === "play" && <PlayEnd {...props} />}
        {screen === "log-in" && <LogIn {...props} />}
        {screen === "forgot" && <Forgot {...props} />}
        {screen === "reset-code" && <Code {...props} kind="recovery" />}
        {screen === "reset-password" && <NewPassword {...props} kind="reset" />}
      </React.Fragment>
      {doc && <LegalDocSheet doc={doc} onClose={() => setDoc(null)} />}
    </SimulatorShell>
  );
}

type Props = { sim: Sim; setEmail: (email: string) => void };

/** The real frame, with the back arrow going to the previous simulator screen. */
function Frame({ screen, sim, ...rest }: { screen: SimScreen; sim: Sim; title: string; subtitle?: string; children: React.ReactNode }) {
  const back = simBack(screen);
  return <AuthFrame {...rest} progress={simProgress(screen)} back={!!back} onBack={back ? () => sim.go(back) : undefined} />;
}

/** "Terms of Service" and "Privacy Policy" as tappable gold words inside small print. */
function LegalLinks({ sim }: { sim: Sim }) {
  return <>
    <Text style={styles.legal} accessibilityRole="link" onPress={() => sim.showDoc("terms")}>Terms of Service</Text>
    {" and "}
    <Text style={styles.legal} accessibilityRole="link" onPress={() => sim.showDoc("privacy")}>Privacy Policy</Text>
  </>;
}

/** Busy + error for one screen's button. `run` gives back an error message, or nothing when it worked. */
function useCall() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  async function run(task: () => string | null | void) {
    setBusy(true); setError(null);
    await wait();
    if (!alive.current) return;
    const problem = task();
    if (!alive.current) return;
    setBusy(false);
    if (problem) setError(problem);
  }
  return { busy, error, setError, run };
}

function Welcome({ sim }: Props) {
  useLightStatusBar();
  const ineligible = sim.notice === "ineligible" ? statusWords("ineligible") : null;
  return (
    <View style={styles.welcome}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}><LaunchBackdrop /></View>
      <SafeAreaView style={styles.welcomePage} edges={["top", "bottom"]}>
        <View style={styles.mark}><BalataLogo light /></View>
        {ineligible && (
          <View style={styles.notice} accessibilityRole="alert">
            <Text style={styles.noticeTitle}>{ineligible.title}</Text>
            <Text style={styles.noticeBody}>{ineligible.body}</Text>
          </View>
        )}
        <View style={styles.buttons}>
          <Button label="Sign up" onPress={() => sim.go("sign-up")} />
          <Button label="Log in" variant="secondaryOnDark" onPress={() => sim.go("log-in")} />
        </View>
      </SafeAreaView>
    </View>
  );
}

function SignUp({ sim, setEmail }: Props) {
  const [email, setTyped] = useState(sim.email);
  const [exists, setExists] = useState(false);
  const call = useCall();
  const ready = isEmail(email) && !call.busy;
  const signUp = () => call.run(() => {
    const reply = simSignUp(sim.person, sim.problem);
    if (!reply.ok && reply.code === "account_exists") { setExists(true); return reply.error; }
    if (!reply.ok) return reply.error;
    setEmail(email.trim());
    sim.go("verify");
  });
  const logIn = () => { setEmail(email.trim()); sim.go("log-in"); };
  return (
    <Frame screen="sign-up" sim={sim} title="Sign up">
      <AuthField placeholder="Email" value={email} keyboardType="email-address" autoCapitalize="none" textContentType="none" autoComplete="off" importantForAutofill="no"
        onChangeText={(v) => { setTyped(v); setExists(false); call.setError(null); }} returnKeyType="next" onSubmitEditing={() => { if (exists) logIn(); else if (ready) void signUp(); }} />
      <AuthMessage error={call.error} />
      {exists ? <Button label="Log in" onPress={logIn} />
        : <Button label={call.busy ? "Sending code…" : "Continue"} onPress={() => void signUp()} disabled={!ready} loading={call.busy} />}
      <AuthSmall>By continuing, you agree to Balata&apos;s <LegalLinks sim={sim} />.</AuthSmall>
    </Frame>
  );
}

function Code({ sim, kind }: Props & { kind: "signup" | "recovery" }) {
  const signup = kind === "signup";
  const [code, setCode] = useState("");
  const [resent, setResent] = useState(false);
  const call = useCall();
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const complete = code.length === CODE_LENGTH && !call.busy;
  const verify = (typed = code) => call.run(() => {
    const reply = simCode(typed, sim.problem);
    if (!reply.ok) { setCode(""); return reply.error; }
    sim.go(signup ? "password" : "reset-password");
  });
  return (
    <Frame screen={signup ? "verify" : "reset-code"} sim={sim} title={signup ? "Email Verification" : "Enter Code To Reset"} subtitle={`We sent a 6-digit code to ${sim.email}.`}>
      <Pressable accessibilityLabel="6-digit code" onPress={() => input.current?.focus()} style={styles.boxes}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <View key={i} style={[styles.box, i === Math.min(code.length, CODE_LENGTH - 1) && styles.current]}>
            <Text style={styles.digit}>{code[i] ?? ""}</Text>
          </View>
        ))}
        <TextInput ref={input} value={code} autoFocus keyboardType="number-pad" maxLength={CODE_LENGTH}
          onChangeText={(v) => { const next = cleanCode(v); setCode(next); if (next.length === CODE_LENGTH) void verify(next); }} style={styles.hidden} caretHidden />
      </Pressable>
      <AuthMessage error={call.error} notice={resent ? "New code sent." : null} />
      <Button label={call.busy ? "Checking…" : "Verify"} onPress={() => void verify()} disabled={!complete} loading={call.busy} />
      <AuthLink label={resent ? "New code sent" : "Resend code"} onPress={() => { const r = simSave(sim.problem); if (r.ok) { setCode(""); setResent(true); call.setError(null); } else call.setError(r.error); }} />
      <AuthSmall>Experiencing issues? Email our team:</AuthSmall>
      <AuthLink label="balatagolfapp@gmail.com" onPress={() => {}} />
      <Text style={styles.simHint}>Simulator: the code is {SIM_CODE}</Text>
    </Frame>
  );
}

function NewPassword({ sim, kind }: Props & { kind: "create" | "reset" }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const call = useCall();
  const check = passwordCheck(password, confirm);
  const save = () => { if (check.ready && !call.busy) void call.run(() => {
    const reply = simPassword(password, sim.problem);
    if (!reply.ok) return reply.error;
    if (kind === "create") sim.go("name"); else sim.go("log-in", "password-saved");
  }); };
  return (
    <Frame screen={kind === "create" ? "password" : "reset-password"} sim={sim} title={kind === "create" ? "Create a password" : "Set a new password"}>
      <AuthField label="Password" password value={password} onChangeText={setPassword} autoCapitalize="none" textContentType="none" autoComplete="off" importantForAutofill="no" />
      <AuthField label="Confirm Password" password value={confirm} onChangeText={setConfirm} autoCapitalize="none" textContentType="none" autoComplete="off" importantForAutofill="no" onSubmitEditing={save} />
      <AuthMessage error={call.error ?? check.problem} />
      <Button label={call.busy ? "Saving…" : kind === "create" ? "Continue" : "Save password"} onPress={save} disabled={!check.ready || call.busy} loading={call.busy} />
      <Text style={styles.simHint}>Simulator: the password is {SIM_PASSWORD}</Text>
    </Frame>
  );
}

function Name({ sim }: Props) {
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [typedUsername, setTypedUsername] = useState<string | null>(null);
  const call = useCall();
  const username = typedUsername ?? suggestUsername(first, last);
  const problem = username ? usernameProblem(username) : null;
  const ready = first.trim() !== "" && username !== "" && !problem && !call.busy;
  const save = () => { if (ready) void call.run(() => { const r = simSave(sim.problem); if (!r.ok) return r.error; sim.go("birthday"); }); };
  return (
    <Frame screen="name" sim={sim} title="What's your name?">
      <AuthField label="First Name" value={first} onChangeText={setFirst} maxLength={NAME_MAX} textContentType="none" autoComplete="off" importantForAutofill="no" />
      <AuthField label="Last Name" value={last} onChangeText={setLast} maxLength={NAME_MAX} textContentType="none" autoComplete="off" importantForAutofill="no" />
      <AuthField label="Username (@)" value={username} onChangeText={(v) => setTypedUsername(v.replace(/\s/g, ""))} maxLength={30} autoCapitalize="none" textContentType="none" autoComplete="off" importantForAutofill="no" onSubmitEditing={save} />
      <AuthMessage error={call.error ?? problem} />
      <Button label={call.busy ? "Saving…" : "Continue"} onPress={save} disabled={!ready} loading={call.busy} />
    </Frame>
  );
}

function Birthday({ sim }: Props) {
  const [date, setDate] = useState(() => simStartBirthday(sim.person));
  const [picked, setPicked] = useState(sim.person === "under13");
  const [androidOpen, setAndroidOpen] = useState(false);
  const call = useCall();
  const today = new Date();
  const save = () => { if (picked && !call.busy) void call.run(() => {
    const reply = simBirthday(date, sim.problem);
    if (!reply.ok) return reply.error;
    if ("eligible" in reply && !reply.eligible) sim.go("welcome", "ineligible"); // the real app closes the account and signs out
    else sim.go("photo");
  }); };
  const pick = (_event: unknown, next?: Date) => { setAndroidOpen(false); if (next) { setDate(next); setPicked(true); } };
  return (
    <Frame screen="birthday" sim={sim} title="What's your birthday?">
      {Platform.OS === "ios" ? (
        <View style={styles.wheel}>
          <DateTimePicker value={date} mode="date" display="spinner" onChange={pick} minimumDate={new Date(1900, 0, 1)} maximumDate={today} themeVariant="dark" textColor={colors.cream} accessibilityLabel="Birthday" />
        </View>
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Pick your birthday" onPress={() => setAndroidOpen(true)} style={styles.dateBox}>
            <Text style={[styles.dateValue, !picked && styles.placeholder]}>{picked ? date.toLocaleDateString() : "MM / DD / YYYY"}</Text>
          </Pressable>
          {androidOpen && <DateTimePicker value={date} mode="date" onChange={pick} minimumDate={new Date(1900, 0, 1)} maximumDate={today} />}
        </>
      )}
      <AuthSmall>We require your date of birth to assist us in complying with privacy laws, as well as manage and personalize your account.</AuthSmall>
      <AuthMessage error={call.error} />
      <Button label={call.busy ? "Saving…" : "Continue"} onPress={save} disabled={!picked || call.busy} loading={call.busy} />
    </Frame>
  );
}

function Photo({ sim }: Props) {
  const [photo, setPhoto] = useState<string | null>(null);
  const call = useCall();
  async function choose() {
    call.setError(null);
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    const asset = result.canceled ? null : result.assets[0];
    if (asset) setPhoto(asset.uri);
  }
  const next = () => {
    if (!photo) { sim.go("settings"); return; }
    void call.run(() => { const r = simSave(sim.problem); if (!r.ok) return r.error; sim.go("settings"); }); // nothing is uploaded
  };
  return (
    <Frame screen="photo" sim={sim} title="Add a profile image" subtitle="Pick a photo so your golf buddies know it's you.">
      <Pressable accessibilityRole="button" accessibilityLabel={photo ? "Change your photo" : "Choose a photo"} onPress={() => void choose()} style={styles.tile}>
        {photo ? <Image source={{ uri: photo }} style={styles.photo} accessibilityLabel="Your profile photo" />
          : <><SymbolView name="person.crop.circle.badge.plus" size={44} tintColor={colors.goldBright} /><Text style={styles.tap}>Tap to choose a photo</Text></>}
      </Pressable>
      <AuthMessage error={call.error} />
      <Button label={call.busy ? "Uploading…" : photo ? "Continue" : "Skip for now"} onPress={next} disabled={call.busy} loading={call.busy} />
    </Frame>
  );
}

function LastStep({ sim }: Props) {
  const [publicProfile, setPublicProfile] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const call = useCall();
  const finish = () => { if (!call.busy) void call.run(() => { const r = simSave(sim.problem); if (!r.ok) return r.error; sim.go("created"); }); };
  return (
    <Frame screen="settings" sim={sim} title="Last step!" subtitle="Choose who can see your profile and how we keep you in the loop. You can change both later in Settings.">
      <View style={styles.cards}>
        <PillToggle tone="dark" label="Public profile" value={publicProfile} onChange={setPublicProfile}
          note={publicProfile ? "Anyone on Balata can find you and see your profile and rounds." : "Off: your profile is private. Only people you play with can see it and your rounds."} />
        <PillToggle tone="dark" label="Notifications" value={notifications} onChange={setNotifications}
          note="We only notify you about your trips and rounds: tee times, live scores and results." />
      </View>
      <AuthSmall>We take your privacy seriously.{sim.termsNeeded ? <>{"\n"}By tapping Finish, you agree to the current <LegalLinks sim={sim} />.</> : null}</AuthSmall>
      <AuthMessage error={call.error} />
      <Button label={call.busy ? "Finishing…" : "Finish"} onPress={finish} disabled={call.busy} loading={call.busy} />
    </Frame>
  );
}

function Created({ sim }: Props) {
  useLightStatusBar();
  const [grow] = useState(() => new Animated.Value(0));
  const [done, setDone] = useState(false);
  useEffect(() => {
    const buzz = setInterval(() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); }, 300);
    Animated.timing(grow, { toValue: 1, duration: 2400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      clearInterval(buzz);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDone(true);
    });
    return () => clearInterval(buzz);
  }, [grow]);
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.middle}>
        <Animated.View style={{ opacity: grow, transform: [{ scale: grow.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
          <BalataLogo light style={styles.bigLogo} />
        </Animated.View>
        <View style={[styles.words, !done && styles.hiddenView]}>
          <Text accessibilityRole="header" style={styles.title}>Profile Created!</Text>
          <Text style={styles.subtitle}>Time to play some golf</Text>
        </View>
      </View>
      <View style={[styles.bottom, !done && styles.hiddenView]}>
        <Button label="Let's go" onPress={() => sim.go("play")} disabled={!done} />
      </View>
    </SafeAreaView>
  );
}

/** Pretend end: in the real app the Play tab opens here. */
function PlayEnd({ sim }: Props) {
  useLightStatusBar();
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.middle}>
        <SymbolView name="flag.checkered" size={48} tintColor={colors.goldBright} />
        <Text accessibilityRole="header" style={styles.title}>You&apos;re in</Text>
        <Text style={styles.subtitle}>In the real app, the Play tab opens here.</Text>
      </View>
      <View style={styles.bottom}>
        <Button label="Start over" onPress={() => sim.go("welcome")} />
      </View>
    </SafeAreaView>
  );
}

function LogIn({ sim, setEmail }: Props) {
  const [email, setTyped] = useState(sim.email);
  const [password, setPassword] = useState("");
  const call = useCall();
  const ready = email.trim() !== "" && password !== "" && !call.busy;
  const logIn = () => { if (ready) void call.run(() => {
    const reply = simLogIn(sim.person, sim.problem, password);
    if (!reply.ok && reply.code === "unverified") { setEmail(email.trim()); sim.go("verify"); return; }
    if (!reply.ok) return reply.error;
    sim.go("play");
  }); };
  return (
    <Frame screen="log-in" sim={sim} title="Log in">
      <AuthField placeholder="Email or username" value={email} onChangeText={setTyped} autoCapitalize="none" keyboardType="email-address" textContentType="none" autoComplete="off" importantForAutofill="no" returnKeyType="next" />
      <AuthField placeholder="Password" password value={password} onChangeText={setPassword} autoCapitalize="none" textContentType="none" autoComplete="off" importantForAutofill="no" onSubmitEditing={logIn} />
      <AuthMessage error={call.error} notice={sim.notice === "password-saved" ? "Password saved. Log in with your new password." : null} />
      <Button label={call.busy ? "Logging in…" : "Log in"} onPress={logIn} disabled={!ready} loading={call.busy} />
      <AuthLink label="Forgot password?" onPress={() => { setEmail(email.trim()); sim.go("forgot"); }} />
      <Text style={styles.simHint}>Simulator: the password is {SIM_PASSWORD}</Text>
    </Frame>
  );
}

function Forgot({ sim, setEmail }: Props) {
  const [email, setTyped] = useState(sim.email.includes("@") ? sim.email : "");
  const call = useCall();
  const ready = isEmail(email) && !call.busy;
  const send = () => { if (ready) void call.run(() => {
    const reply = simSave(sim.problem); // the real server answers the same with or without an account
    if (!reply.ok) return reply.error;
    setEmail(email.trim());
    sim.go("reset-code");
  }); };
  return (
    <Frame screen="forgot" sim={sim} title="Forgot password">
      <AuthField label="Email" value={email} onChangeText={setTyped} autoCapitalize="none" keyboardType="email-address" textContentType="none" autoComplete="off" importantForAutofill="no" onSubmitEditing={send} />
      <AuthMessage error={call.error} />
      <Button label={call.busy ? "Sending…" : "Send code"} onPress={send} disabled={!ready} loading={call.busy} />
    </Frame>
  );
}

const styles = StyleSheet.create({
  welcome: { flex: 1, backgroundColor: colors.maroon900 },
  welcomePage: { flex: 1, paddingHorizontal: gutter },
  mark: { flex: 1, alignItems: "center", justifyContent: "center" },
  notice: { gap: 4, marginBottom: 20 },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, textAlign: "center" },
  noticeBody: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted, textAlign: "center" },
  buttons: { gap: 12, paddingBottom: 24 },
  legal: { fontFamily: fonts.semibold, color: colors.goldBright, textDecorationLine: "underline" },
  boxes: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  box: { flex: 1, aspectRatio: 0.82, maxHeight: 64, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.inputOnMaroon },
  current: { borderColor: colors.goldBright, borderWidth: 2 },
  digit: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  hidden: { position: "absolute", opacity: 0, width: 1, height: 1 },
  simHint: { marginTop: 8, fontFamily: fonts.capsSemibold, fontSize: 12, color: colors.avatarGold, textAlign: "center" },
  wheel: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill, overflow: "hidden" },
  dateBox: { minHeight: 52, justifyContent: "center", paddingHorizontal: 14, borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.inputOnMaroon },
  dateValue: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  placeholder: { color: colors.wizardMuted },
  tile: { alignSelf: "center", width: 200, height: 200, borderRadius: 100, alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden", borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.gold, backgroundColor: colors.wizardFill },
  photo: { width: "100%", height: "100%", borderRadius: radius.pill },
  tap: { fontFamily: fonts.semibold, fontSize: 14, color: colors.wizardMuted },
  cards: { gap: 12 },
  page: { flex: 1, backgroundColor: colors.maroon900, paddingHorizontal: gutter },
  middle: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24 },
  bigLogo: { width: 280, height: 94 },
  words: { alignItems: "center", gap: 6 },
  title: { fontFamily: fonts.bold, fontSize: 32, color: colors.cream },
  subtitle: { fontFamily: fonts.regular, fontSize: 17, color: colors.wizardMuted, textAlign: "center" },
  bottom: { paddingBottom: 24 },
  hiddenView: { opacity: 0 },
});
