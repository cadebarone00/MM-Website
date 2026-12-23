import { useState } from "react";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthFrame, AuthMessage } from "~/components/auth/AuthFrame.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { Button } from "~/components/Button.tsx";
import { CircleCropper, type CropPhoto } from "~/components/photo/CircleCropper.tsx";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { showActionSheet } from "~/lib/actionSheet.ts";
import { cropToCircle, type CroppedPhoto } from "~/lib/cropPhoto.ts";
import { PHOTO_SIM_PROBLEMS, PHOTO_SIM_SCREENS, photoSize, simUpload, type PhotoSimProblem, type PhotoSimScreen } from "~/lib/photoSim.ts";
import { uploadProfilePhoto } from "~/lib/shrinkPhoto.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";

const NAME = "Cade Barone";
const wait = () => new Promise((resolve) => setTimeout(resolve, 900));

type Picked = CropPhoto & { bytes: number | null };
type Step = { kind: "idle" } | { kind: "crop"; photo: Picked } | { kind: "preview"; photo: Picked; cropped: CroppedPhoto };

/**
 * Dev only: Profile Photo simulator (project_specs.md "Profile Photo simulator"). Look-alikes of the sign-up photo step
 * (app/onboarding/photo.tsx) and Edit profile's photo (app/profile/edit.tsx) with the new circle cropper: pick → move and
 * pinch the circle → Preview → Submit. The picker, the cut and the shrink are real; the upload is pretend (SIM → Problem)
 * unless SIM → Upload is set to Real, which really changes the signed-in account's photo. Keep the words in step with the real screens.
 */
export default function PhotoSimulator() {
  const [screen, setScreen] = useState<PhotoSimScreen>("edit");
  const [problem, setProblem] = useState<PhotoSimProblem>("none");
  const [real, setReal] = useState(false);
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [saved, setSaved] = useState<string | null>(null); // the photo that "uploaded"
  const [sizes, setSizes] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false); // sign-up: Continue pressed

  const reset = () => { setStep({ kind: "idle" }); setSaved(null); setSizes(null); setError(null); setFinished(false); };

  async function choose() {
    setError(null);
    let result: ImagePicker.ImagePickerResult;
    try { result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 1 }); }
    catch { setError("Couldn’t open that photo. Please try again."); return; }
    const asset = result.canceled ? null : result.assets[0];
    if (asset) setStep({ kind: "crop", photo: { uri: asset.uri, width: asset.width, height: asset.height, bytes: asset.fileSize ?? null } });
  }

  async function preview(photo: Picked, rect: Parameters<typeof cropToCircle>[1]) {
    const cropped = await cropToCircle(photo.uri, rect);
    if (!cropped) { Alert.alert("Couldn’t prepare that photo", "Try a different photo or a screenshot."); return; }
    setStep({ kind: "preview", photo, cropped });
  }

  async function submit(photo: Picked, cropped: CroppedPhoto) {
    setStep({ kind: "idle" }); setBusy(true); setError(null);
    const reply = real ? await uploadProfilePhoto(cropped) : (await wait(), simUpload(problem));
    setBusy(false);
    setSizes(`Before ${photoSize(photo.bytes)} → After ${photoSize(cropped.bytes)}${real ? (reply.ok ? "  Real upload worked" : "  Real upload failed") : ""}`);
    if (reply.ok) { setSaved(cropped.uri); return; }
    setError(reply.error);
    if (screen === "edit") Alert.alert("Photo didn't upload", reply.error);
  }

  const editPhoto = () => showActionSheet({ title: "Edit photo", choices: [
    { label: saved ? "Change photo" : "Add a photo", onPress: () => void choose() },
    ...(saved ? [{ label: "Remove photo", destructive: true, onPress: () => { setSaved(null); setSizes(null); } }] : []),
  ] });

  return (
    <SimulatorShell title="Profile Photo simulator" ownsSafeArea controls={<>
      <SimRow label="Screen" items={PHOTO_SIM_SCREENS} value={screen} onChange={(next) => { setScreen(next); reset(); }} />
      <SimRow label="Problem" items={PHOTO_SIM_PROBLEMS} value={problem} onChange={setProblem} />
      <SimRow label="Upload" items={[[false, "Pretend"], [true, "Real (changes MY photo)"]]} value={real} onChange={setReal} />
    </>}>
      {screen === "signup" ? (
        finished ? <WhereItShows photo={saved} sizes={sizes} onAgain={reset} /> : (
          <AuthFrame title="Add a profile image" subtitle="Pick a photo so your golf buddies know it's you." progress="photo" onBack={reset}>
            <Pressable accessibilityRole="button" accessibilityLabel={saved ? "Change your photo" : "Choose a photo"} onPress={() => void choose()} style={styles.tile}>
              {saved ? <Image source={{ uri: saved }} style={styles.fill} accessibilityLabel="Your profile photo" />
                : busy ? <ActivityIndicator color={colors.goldBright} />
                : <><SymbolView name="person.crop.circle.badge.plus" size={44} tintColor={colors.goldBright} /><Text style={styles.tap}>Tap to choose a photo</Text></>}
            </Pressable>
            <AuthMessage error={error} notice={sizes} />
            <Button label={busy ? "Uploading…" : saved ? "Continue" : "Skip for now"} onPress={() => setFinished(true)} disabled={busy} loading={busy} />
          </AuthFrame>
        )
      ) : (
        <SafeAreaView style={styles.page} edges={["top"]}>
          <Text style={styles.title} accessibilityRole="header">Edit profile</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit photo" disabled={busy} onPress={editPhoto} style={styles.circleWrap}>
            {saved ? <View style={styles.ring}><Image source={{ uri: saved }} style={styles.fill} contentFit="cover" /></View> : <Avatar name={NAME} size={92} />}
            {busy && <View style={styles.busy}><ActivityIndicator color={colors.cream} /></View>}
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={editPhoto} style={styles.editLink}><Text style={styles.editText}>Edit photo</Text></Pressable>
          {sizes && <Text style={styles.sizes}>{sizes}</Text>}
          {error && <Text style={styles.error}>{error}</Text>}
          <WhereItShows photo={saved} />
        </SafeAreaView>
      )}

      <Modal visible={step.kind !== "idle"} animationType="slide" onRequestClose={() => setStep({ kind: "idle" })}>
        <SafeAreaView style={styles.modal}>
          {step.kind === "crop" && <CircleCropper photo={step.photo} onCancel={() => setStep({ kind: "idle" })} onPreview={(rect) => void preview(step.photo, rect)} />}
          {step.kind === "preview" && (
            <View style={styles.previewPage}>
              <Text style={styles.title}>Preview</Text>
              <View style={styles.bigRing}><Image source={{ uri: step.cropped.uri }} style={styles.fill} contentFit="cover" accessibilityLabel="Your new profile photo" /></View>
              <View style={styles.sizesRow}>
                <View style={styles.sample}><Avatar name={NAME} photoUrl={step.cropped.uri} size={72} /><Text style={styles.sampleText}>Profile</Text></View>
                <View style={styles.sample}><Avatar name={NAME} photoUrl={step.cropped.uri} size={40} /><Text style={styles.sampleText}>Feed</Text></View>
              </View>
              <Text style={styles.sizes}>Before {photoSize(step.photo.bytes)} → After {photoSize(step.cropped.bytes)}</Text>
              <View style={styles.actions}>
                <Button label="Back" variant="secondaryOnDark" onPress={() => setStep({ kind: "crop", photo: step.photo })} style={styles.action} />
                <Button label="Submit" onPress={() => void submit(step.photo, step.cropped)} style={styles.action} />
              </View>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SimulatorShell>
  );
}

/** Where the photo shows once it's saved: the Profile header and a feed row (initials until there's a photo). */
function WhereItShows({ photo, sizes, onAgain }: { photo: string | null; sizes?: string | null; onAgain?: () => void }) {
  return (
    <SafeAreaView style={styles.page} edges={onAgain ? ["top"] : []}>
      <Text style={styles.label}>Where it shows</Text>
      <View style={styles.card}>
        <View style={styles.profileRow}><Avatar name={NAME} photoUrl={photo} size={72} /><View><Text style={styles.name}>{NAME}</Text><Text style={styles.muted}>@cadebarone</Text></View></View>
        <View style={styles.line} />
        <View style={styles.feedRow}><Avatar name={NAME} photoUrl={photo} size={36} /><Text style={styles.feedText}><Text style={styles.name}>{NAME}</Text> shot 78 at Pete Dye</Text></View>
      </View>
      {sizes && <Text style={styles.sizes}>{sizes}</Text>}
      {onAgain && <Button label="Start again" variant="secondaryOnDark" onPress={onAgain} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: gutter, gap: 12 },
  modal: { flex: 1, backgroundColor: colors.darkBackground },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream, textAlign: "center", marginTop: 8 },
  tile: { alignSelf: "center", width: 200, height: 200, borderRadius: 100, alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden", borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.gold, backgroundColor: colors.wizardFill },
  tap: { fontFamily: fonts.semibold, fontSize: 14, color: colors.wizardMuted },
  fill: { width: "100%", height: "100%" },
  circleWrap: { alignSelf: "center", marginTop: 12 },
  ring: { width: 92, height: 92, borderRadius: 46, overflow: "hidden", borderWidth: 1, borderColor: colors.avatarRing },
  busy: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 46, backgroundColor: withAlpha(colors.black, 0.45), alignItems: "center", justifyContent: "center" },
  editLink: { alignSelf: "center", minHeight: 44, justifyContent: "center" },
  editText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  sizes: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream, opacity: 0.8, textAlign: "center" },
  error: { fontFamily: fonts.semibold, fontSize: 15, color: colors.errorOnMaroon, textAlign: "center" },
  previewPage: { flex: 1, paddingHorizontal: gutter, paddingBottom: 12, gap: 16, alignItems: "center" },
  bigRing: { width: 240, height: 240, borderRadius: 120, overflow: "hidden", borderWidth: 2, borderColor: colors.goldBright, marginTop: 16 },
  sizesRow: { flexDirection: "row", gap: 32, alignItems: "flex-end" },
  sample: { alignItems: "center", gap: 6 },
  sampleText: { fontFamily: fonts.regular, fontSize: 13, color: colors.cream, opacity: 0.75 },
  actions: { flexDirection: "row", gap: 12, marginTop: "auto", alignSelf: "stretch" },
  action: { flex: 1 },
  label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream, opacity: 0.75, marginTop: 12 },
  card: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.tripBorder, padding: gutter, gap: 12 },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  feedRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  line: { height: 1, backgroundColor: colors.wizardLine },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream, opacity: 0.7 },
  feedText: { fontFamily: fonts.regular, fontSize: 15, color: colors.cream, flexShrink: 1 },
});
