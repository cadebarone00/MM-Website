import { BackButton } from "~/components/BackButton.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SaveButton } from "~/components/SaveButton.tsx";
import { useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { showActionSheet } from "~/lib/actionSheet";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import type { RoundsVisibility } from "@/lib/platform/playerRoundsPrivacy";
import { BIO_MAX, bioProblem, GENDERS, genderLabel, limitBio, NAME_MAX, nameProblem, USERNAME_RULE, usernameProblem, type ProfileEditInput } from "@/lib/profile/profileEdit";
import { PRIVACY_EXPLAIN } from "@/lib/profile/privacyExplain";
import type { EngagementSetting } from "@/lib/platform/liveRoundEngagement";
import { SOCIAL_PLATFORMS, SOCIALS_MAX, socialDisplay, socialFromInput, socialLabel, type ProfileSocial, type SocialPlatform } from "@/lib/profile/profileSocials";
import { Avatar } from "~/components/Avatar.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { SocialIcon } from "~/components/profile/SocialIcon.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiGet, apiJson, assetUrl } from "~/lib/api.ts";
import { uploadProfilePhoto } from "~/lib/shrinkPhoto.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";

type Gender = (typeof GENDERS)[number]["value"];
/** What GET /api/app/profile?view=edit sends (website EditProfileInitial). */
type Initial = {
  displayName: string; username: string; bio: string; bioAvailable: boolean; gender: Gender | ""; genderAvailable: boolean;
  links: ProfileSocial[]; linksAvailable: boolean; photoUrl: string | null; photoAvailable: boolean; visibility: RoundsVisibility | null;
};

/**
 * Edit profile (website EditProfileScreen, Instagram's layout; project_specs.md "Expo app Step 3", part 3b): Back ·
 * Edit profile · Save; photo + avatar; Name, Username, Bio typed in place; Socials and Gender on their own screens;
 * Private profile. Save (dim until something changes) saves Name / Username / Bio / Gender together; photo, socials
 * and Private profile save the moment they change. The rules are the website's (lib/profile/profileEdit.ts).
 */
export default function EditProfile() {
  useLightStatusBar();
  const [initial, setInitial] = useState<Initial | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    apiGet<{ status: string; form?: Initial }>("/api/app/profile?view=edit").then((reply) => {
      if (reply.ok && reply.data.status === "ok" && reply.data.form) setInitial(reply.data.form);
      else setLoadError(reply.ok ? "Finish setting up your profile first." : reply.error);
    });
  }, []);
  if (!initial) {
    return (
      <SafeAreaView style={styles.page} edges={["top"]}>
        <StateSlot height={240} tone="dark" state={loadError ? { kind: "error", message: loadError, onRetry: () => router.back() } : { kind: "loading" }} />
      </SafeAreaView>
    );
  }
  return <EditForm initial={initial} />;
}

function EditForm({ initial }: { initial: Initial }) {
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [username, setUsername] = useState(initial.username);
  const [bio, setBio] = useState(initial.bio);
  const [gender, setGender] = useState<Gender | "">(initial.gender);
  const [links, setLinks] = useState(initial.links);
  const [photoUrl, setPhotoUrl] = useState(initial.photoUrl);
  // The photo just picked, shown (dimmed, spinner on top) while it uploads; cleared when the upload ends.
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [photoChoice, setPhotoChoice] = useState<{ uri: string; name?: string | null; type?: string | null } | null>(null);
  const [visibility, setVisibility] = useState(initial.visibility);
  const [panel, setPanel] = useState<null | "links" | "gender">(null);
  const [busy, setBusy] = useState<null | "save" | "photo" | "visibility">(null);
  const [error, setError] = useState("");

  const usernameChanged = username.trim() !== initial.username;
  const changes: ProfileEditInput = {
    ...(displayName.trim() !== initial.displayName.trim() && { displayName }),
    ...(usernameChanged && { username: username.trim() }),
    ...(initial.bioAvailable && bio.trim() !== initial.bio.trim() && { bio }),
    ...(initial.genderAvailable && gender !== initial.gender && { gender }),
  };
  const dirty = Object.keys(changes).length > 0;
  const name = displayName.trim() || username.trim() || "?";

  async function save() {
    if (!dirty) return;
    const problem = nameProblem(displayName) ?? (usernameChanged ? usernameProblem(username.trim()) : null) ?? ("bio" in changes ? bioProblem(bio.trim()) : null);
    if (problem) { showSaveError(problem); return; }
    setBusy("save"); setError("");
    const reply = await apiJson("/api/account/profile", { method: "PATCH", body: changes });
    setBusy(null);
    if (reply.ok) router.back();
    else showSaveError(reply.error || "Couldn't save your profile. Try again.");
  }
  // A pop-up as well as the red line: the red line sits at the bottom of the page, under the keyboard while typing a bio.
  function showSaveError(message: string) {
    setError(message);
    showToast(`Didn't save. ${message}`);
  }
  const back = () => dirty ? Alert.alert("Discard changes?", "Your changes to name, username, bio or gender won't be saved.", [
    { text: "Keep editing", style: "cancel" }, { text: "Discard", style: "destructive", onPress: () => router.back() },
  ]) : router.back();

  async function pickPhoto() {
    let result: ImagePicker.ImagePickerResult;
    try { result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 }); }
    catch { showToast("Couldn’t open photo. Please try choosing your photo again."); return; }
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPhotoChoice({ uri: asset.uri, name: asset.fileName, type: asset.mimeType });
  }
  async function confirmPhoto() {
    if (!photoChoice) return;
    const choice = photoChoice;
    setPhotoChoice(null); setBusy("photo"); setError(""); setPendingPhoto(choice.uri);
    const reply = await uploadProfilePhoto(choice);
    setBusy(null); setPendingPhoto(null);
    if (reply.ok) setPhotoUrl(reply.url ?? choice.uri);
    else { setError(reply.error); showToast(`Photo didn't upload. ${reply.error}`); }
  }
  async function removePhoto() {
    setBusy("photo"); setError("");
    const reply = await apiJson("/api/account/photo", { method: "DELETE" });
    setBusy(null);
    if (reply.ok) setPhotoUrl(null); else setError(reply.error || "Couldn't change your photo. Try again.");
  }
  const editPicture = () => showActionSheet({ title: "Edit photo", choices: [
    ...(initial.photoAvailable ? [{ label: photoUrl ? "Change photo" : "Add a photo", onPress: () => void pickPhoto() }] : []),
    ...(photoUrl ? [{ label: "Remove photo", destructive: true, onPress: () => void removePhoto() }] : []),
  ] });
  async function toggleVisibility() {
    if (!visibility || busy) return;
    const previous = visibility;
    const next: RoundsVisibility = visibility === "private" ? "public" : "private";
    setVisibility(next); setBusy("visibility"); setError("");
    const reply = await apiJson("/api/account/privacy", { method: "PUT", body: { visibility: next } });
    setBusy(null);
    if (!reply.ok) { setVisibility(previous); setError(reply.error || "We couldn't save that. Try again."); }
  }

  return (
    <>
    <Modal visible={photoChoice !== null} transparent animationType="fade" onRequestClose={() => setPhotoChoice(null)}>
      <View style={styles.previewBackdrop}><View style={styles.previewCard} accessibilityViewIsModal>
        <Text style={styles.previewTitle}>Profile photo</Text>
        {photoChoice && <Image source={{ uri: photoChoice.uri }} style={styles.previewPhoto} contentFit="cover" accessibilityLabel="Circular profile photo preview" />}
        <View style={styles.previewActions}><Pressable accessibilityRole="button" onPress={() => setPhotoChoice(null)} style={styles.previewCancel}><Text style={styles.previewCancelText}>Cancel</Text></Pressable><Pressable accessibilityRole="button" onPress={() => void confirmPhoto()} style={styles.previewSave}><Text style={styles.previewSaveText}>Use Photo</Text></Pressable></View>
      </View></View>
    </Modal>
    <SafeAreaView style={styles.page} edges={["top"]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.topBar}>
          {/* Title on the left next to Back, like Invites and Range. */}
          <BackButton onPress={back} />
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>Edit profile</Text>
          <SaveButton onPress={() => void save()} disabled={!dirty} saving={busy === "save"} />
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {/* One circle: your photo, or the default picture until you add one. */}
          <Pressable accessibilityRole="button" accessibilityLabel="Edit photo" disabled={busy === "photo" || !initial.photoAvailable} onPress={editPicture} style={styles.circles}>
            {pendingPhoto || photoUrl ? <View style={styles.photoRing}><Image source={{ uri: pendingPhoto ?? assetUrl(photoUrl ?? "") }} cachePolicy="memory-disk" style={styles.photo} contentFit="cover" /></View>
              : <Avatar name={name} size={92} />}
            {busy === "photo" && <View style={styles.photoBusy}><ActivityIndicator color={colors.cream} /></View>}
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy === "photo" || !initial.photoAvailable} onPress={editPicture} style={styles.editPicture}>
            {busy === "photo" ? <ActivityIndicator color={colors.goldBright} /> : <Text style={[styles.editPictureText, !initial.photoAvailable && styles.off]}>Edit photo</Text>}
          </Pressable>
          {!initial.photoAvailable && <Text style={styles.hint}>Profile photos are coming soon.</Text>}

          <Row label="Name"><TextInput value={displayName} onChangeText={setDisplayName} maxLength={NAME_MAX} placeholder="Name" placeholderTextColor={colors.wizardDisabledInk} style={styles.input} accessibilityLabel="Name" /></Row>
          <Row label="Username">
            <TextInput value={username} onChangeText={setUsername} maxLength={30} autoCapitalize="none" autoCorrect={false} placeholder="Username" placeholderTextColor={colors.wizardDisabledInk} style={styles.input} accessibilityLabel="Username" />
            {usernameChanged && <Text style={styles.hint}>{USERNAME_RULE}</Text>}
          </Row>
          {initial.bioAvailable && (
            <Row label="Bio">
              <TextInput value={bio} onChangeText={(t) => setBio(limitBio(t))} maxLength={BIO_MAX} multiline placeholder="Bio" placeholderTextColor={colors.wizardDisabledInk} style={[styles.input, styles.bio]} accessibilityLabel="Bio" />
              <Text style={styles.hint}>{bio.length} / {BIO_MAX}</Text>
            </Row>
          )}
          {initial.linksAvailable && <NavRow label="Socials" value={`${links.length} of ${SOCIALS_MAX}`} onPress={() => setPanel("links")} />}
          {initial.genderAvailable && <NavRow label="Gender" value={genderLabel(gender) || "Not set"} onPress={() => setPanel("gender")} />}
          {visibility && (
            <View style={styles.privacy}>
              <PillToggle tone="dark" label="Private profile" note={PRIVACY_EXPLAIN[visibility]} value={visibility === "private"} disabled={busy === "visibility"} onChange={() => void toggleVisibility()} />
              <LiveEngagementChoice visibility={visibility} />
            </View>
          )}
          {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={panel === "gender"} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPanel(null)}>
        <View style={styles.sheet}>
          <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Gender</Text></View>
          <Text style={styles.hintBig}>This won&apos;t be part of your public profile. Only you can see it. It saves when you tap Save.</Text>
          {GENDERS.map((option) => (
            <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected: gender === option.value }} onPress={() => { setGender(option.value); setPanel(null); }} style={styles.option}>
              <Text style={styles.optionText}>{option.label}</Text>
              {gender === option.value && <SymbolView name="checkmark" size={16} tintColor={colors.goldBright} />}
            </Pressable>
          ))}
        </View>
      </Modal>
      <Modal visible={panel === "links"} animationType="slide" presentationStyle="pageSheet" closeButton={false} onRequestClose={() => setPanel(null)}>
        <SocialsPanel initial={links} onSaved={setLinks} onClose={(saved) => { if (saved) setLinks(saved); setPanel(null); }} />
      </Modal>
    </SafeAreaView>
    </>
  );
}

/**
 * Socials (website SocialsPanel): up to 4, one per app. The list (with remove) and + Add social → pick an app → type
 * the username (or paste the profile link) → Save. Every add / remove saves right away (PUT /api/account/links).
 */
function SocialsPanel({ initial, onClose, onSaved }: { initial: ProfileSocial[]; onClose: (saved: ProfileSocial[] | null) => void; onSaved: (saved: ProfileSocial[]) => void }) {
  const [socials, setSocials] = useState(initial);
  const [step, setStep] = useState<"list" | "pick" | SocialPlatform>("list");
  const [typed, setTyped] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const used = new Set(socials.map((s) => s.platform));

  async function store(next: ProfileSocial[]) {
    setSaving(true); setError("");
    const reply = await apiJson<{ links?: ProfileSocial[] }>("/api/account/links", { method: "PUT", body: { links: next.map(({ platform, url }) => ({ platform, url })) } });
    setSaving(false);
    if (!reply.ok) { setError(reply.error || "Couldn't save your socials. Try again."); return; }
    const saved = reply.body.links ?? next;
    // The profile page's list updates as soon as it's saved, so closing the sheet by dragging keeps it (no X any more).
    setSocials(saved); setStep("list"); setTyped(""); onSaved(saved);
  }
  // Username apps start the box with "@" (it can't be erased); the website and Strava take a link or number instead.
  const usesAt = (platform: SocialPlatform) => platform !== "website" && platform !== "strava";
  const startTyping = (platform: SocialPlatform) => { setTyped(usesAt(platform) ? "@" : ""); setError(""); setStep(platform); };
  const onType = (platform: SocialPlatform, text: string) => setTyped(usesAt(platform) && !text.startsWith("@") ? `@${text}` : text);
  // What's in the box minus the auto "@" (so a pasted profile link still works).
  const handle = typed.replace(/^@/, "").trim();
  function add(platform: SocialPlatform) {
    const result = socialFromInput(platform, handle);
    if (!result.ok) { setError(result.error); return; }
    void store([...socials, result.social]);
  }
  const title = step === "list" ? "Socials" : step === "pick" ? "Add social" : socialLabel(step);
  return (
    <View style={styles.sheet}>
      <View style={styles.sheetTop}>
        {step !== "list" ? <BackButton onPress={() => { setError(""); setStep(step === "pick" ? "list" : "pick"); }} /> : null}
        <Text style={[styles.sheetTitle, styles.flex]}>{title}</Text>
        {step !== "list" && step !== "pick"
          ? <Pressable accessibilityRole="button" disabled={saving || !handle} onPress={() => add(step)}><Text style={[styles.save, (saving || !handle) && styles.off]}>{saving ? "Saving…" : "Save"}</Text></Pressable>
          : null}
      </View>
      {step === "list" && (
        <>
          {socials.map((s) => (
            <View key={s.platform} style={styles.option}>
              <View style={[styles.flex, styles.socialRow]}>
                <View style={styles.socialIcon}><SocialIcon platform={s.platform} color={colors.cream} /></View>
                <View style={styles.flex}><Text style={styles.optionText}>{socialDisplay(s)}</Text><Text style={styles.hint}>{socialLabel(s.platform)}</Text></View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${socialLabel(s.platform)}`} disabled={saving} onPress={() => void store(socials.filter((x) => x.platform !== s.platform))} style={styles.icon}>
                <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} />
              </Pressable>
            </View>
          ))}
          {socials.length < SOCIALS_MAX ? <Pressable accessibilityRole="button" onPress={() => setStep("pick")} style={styles.addSocial}><Text style={styles.editPictureText}>+ Add social</Text></Pressable>
            : <Text style={styles.hint}>You can add up to {SOCIALS_MAX}.</Text>}
        </>
      )}
      {step === "pick" && SOCIAL_PLATFORMS.filter((p) => !used.has(p.id)).map((p) => (
        <Pressable key={p.id} accessibilityRole="button" onPress={() => startTyping(p.id)} style={styles.option}>
          <View style={styles.socialRow}>
            <View style={styles.socialIcon}><SocialIcon platform={p.id} color={colors.cream} /></View>
            <Text style={styles.optionText}>{p.label}</Text>
          </View>
          <SymbolView name="chevron.right" size={14} tintColor={colors.wizardMuted} />
        </Pressable>
      ))}
      {step !== "list" && step !== "pick" && (
        <View style={styles.field}>
          <Text style={styles.label}>{SOCIAL_PLATFORMS.find((p) => p.id === step)?.hint}</Text>
          <View style={styles.typedRow}>
            <SocialIcon platform={step} color={colors.wizardMuted} size={16} />
            <TextInput value={typed} onChangeText={(t) => onType(step, t)} autoCapitalize="none" autoCorrect={false} autoFocus onSubmitEditing={() => add(step)} style={[styles.input, styles.flex]} accessibilityLabel={socialLabel(step)} />
          </View>
        </View>
      )}
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={styles.row}><Text style={styles.label}>{label}</Text><View style={styles.flex}>{children}</View></View>;
}

function NavRow({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.flex, styles.navValue]}>{value}</Text>
      <SymbolView name="chevron.right" size={14} tintColor={colors.wizardMuted} />
    </Pressable>
  );
}

/**
 * Live reactions & comments (owner 2026-12-07): WHO can react and comment on my live rounds. Public profile = Everyone /
 * Friends only; Private = Friends only (the server enforces it too). On / off is per round: Golf Settings → Start Round.
 */
const ENGAGE_LABEL: Record<EngagementSetting, string> = { everyone: "Everyone", friends: "Friends only", off: "Off" };
function LiveEngagementChoice({ visibility }: { visibility: RoundsVisibility }) {
  const [setting, setSetting] = useState<EngagementSetting | null>(null);
  const [choices, setChoices] = useState<EngagementSetting[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    let live = true;
    void apiJson<{ liveEngagement?: EngagementSetting; choices?: EngagementSetting[] }>("/api/account/privacy").then((reply) => {
      if (!live || !reply.ok) return;
      setSetting(reply.body.liveEngagement ?? null); setChoices(reply.body.choices ?? []);
    });
    return () => { live = false; };
  }, [visibility]);
  if (!setting || !choices.length) return null;
  const pick = async (next: EngagementSetting) => {
    if (next === setting) return;
    const previous = setting;
    setSetting(next); setNote("");
    const reply = await apiJson("/api/account/privacy", { method: "PUT", body: { liveEngagement: next } });
    if (!reply.ok) { setSetting(previous); setNote(reply.error || "We couldn't save that. Try again."); }
  };
  return (
    <View style={styles.engage}>
      <Text style={styles.engageLabel}>Live reactions & comments</Text>
      {choices.length > 1 && <View style={styles.engageRow} accessibilityRole="radiogroup" accessibilityLabel="Live reactions and comments">
        {choices.map((choice) => <Pressable key={choice} accessibilityRole="radio" accessibilityState={{ checked: setting === choice }} onPress={() => void pick(choice)}
          style={[styles.engagePill, setting === choice && styles.engagePillOn]}><Text style={[styles.engagePillText, setting === choice && styles.engagePillTextOn]}>{ENGAGE_LABEL[choice]}</Text></Pressable>)}
      </View>}
      <Text style={styles.engageNote}>{note || `${setting === "everyone" ? "Anyone who can watch your live round" : choices.length > 1 ? "Only your friends" : "Your profile is private, so only your friends"} can react and comment. Turn them on or off in Golf Settings, or for each round when you start it.`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  previewBackdrop: { flex: 1, backgroundColor: withAlpha(colors.black, 0.65), justifyContent: "center", paddingHorizontal: 24 },
  previewCard: { borderRadius: 22, padding: 24, alignItems: "center", gap: 20, backgroundColor: colors.darkBackground, borderWidth: 1, borderColor: colors.wizardLine },
  previewTitle: { fontFamily: fonts.bold, color: colors.cream, fontSize: 22 },
  previewPhoto: { width: 220, height: 220, borderRadius: 110, borderWidth: 2, borderColor: colors.avatarGold },
  previewActions: { flexDirection: "row", gap: 12, alignSelf: "stretch" },
  previewCancel: { flex: 1, minHeight: 48, justifyContent: "center", alignItems: "center", borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine },
  previewCancelText: { fontFamily: fonts.semibold, color: colors.cream },
  previewSave: { flex: 1, minHeight: 48, justifyContent: "center", alignItems: "center", borderRadius: radius.control, backgroundColor: colors.goldBright },
  previewSaveText: { fontFamily: fonts.semibold, color: colors.page },
  flex: { flex: 1, minWidth: 0 },
  page: { flex: 1, backgroundColor: colors.page },
  topBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, height: 52 },
  icon: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, minWidth: 0, marginLeft: 4, textAlign: "left", fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  save: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  off: { opacity: 0.4 },
  body: { paddingHorizontal: gutter, paddingBottom: 48, gap: 4 },
  circles: { alignSelf: "center", marginTop: 8 },
  socialRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  socialIcon: { width: 22, alignItems: "center" },
  typedRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  photoRing: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, borderColor: colors.avatarGold, overflow: "hidden" },
  photo: { width: "100%", height: "100%" },
  photoBusy: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: 46, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.black, 0.45) },
  editPicture: { alignSelf: "center", minHeight: minTap, justifyContent: "center", marginVertical: 4 },
  editPictureText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  label: { width: 88, paddingTop: 2, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  input: { padding: 0, minHeight: 24, fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  bio: { minHeight: 66, textAlignVertical: "top" },
  navValue: { fontFamily: fonts.regular, fontSize: 16, color: colors.wizardMuted },
  hint: { marginTop: 4, fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  hintBig: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.wizardMuted, marginBottom: 8 },
  privacy: { marginTop: 16 },
  engage: { marginTop: 18, gap: 8 },
  engageLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  engageRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  engagePill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.cream, 0.3) },
  engagePillOn: { backgroundColor: colors.cream, borderColor: colors.cream },
  engagePillText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  engagePillTextOn: { color: colors.page },
  engageNote: { fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.62) },
  error: { marginTop: 12, fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
  sheet: { flex: 1, padding: gutter, gap: 6, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  option: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  optionText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  addSocial: { minHeight: 52, justifyContent: "center" },
  field: { gap: 4, padding: 14, borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
});
