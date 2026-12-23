import { useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { router } from "expo-router";
import { requireOptionalNativeModule } from "expo";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "~/components/PageHeader.tsx";
import { showToast } from "~/components/Toast.tsx";
import { scanResult } from "~/lib/qrScan.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

const CAMERA_AVAILABLE = requireOptionalNativeModule("ExpoCamera") != null;

/** The Friends page's Camera button (spec "QR Invites" 2026-12-08): scan a Balata QR code to join or add a friend. */
export default function QrScanPage() {
  useLightStatusBar();
  return (
    <View style={styles.page}>
      {CAMERA_AVAILABLE ? <Scanner /> : <Note title="Update the app to scan" body="This version of Balata can't use the camera yet. Get the newest version, or scan with your phone's Camera app." />}
      <SafeAreaView edges={["top"]} style={styles.header} pointerEvents="box-none">
        <PageHeader title="Scan a code" back tone="dark" />
      </SafeAreaView>
    </View>
  );
}

function Scanner() {
  const { CameraView, useCameraPermissions } = require("expo-camera") as typeof import("expo-camera");
  const [permission, requestPermission] = useCameraPermissions();
  const handled = useRef(false);
  const [lastBad, setLastBad] = useState<string | null>(null);

  if (!permission) return <View style={styles.page} />;
  if (!permission.granted) {
    return permission.canAskAgain
      ? <Note title="Scan invite codes" body="Balata needs the camera to scan QR codes for rounds, trips, tourneys, leagues and friends." action="Allow camera" onAction={() => void requestPermission()} />
      : <Note title="Camera is off for Balata" body="Turn it on in Settings to scan codes, or use your phone's Camera app." action="Open Settings" onAction={() => void Linking.openSettings()} />;
  }
  return (
    <>
      <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={({ data }) => {
          if (handled.current) return;
          const result = scanResult(data);
          if ("path" in result) { handled.current = true; router.replace(result.path as never); return; }
          if (data !== lastBad) { setLastBad(data); showToast("That isn't a Balata code."); }
        }} />
      <View style={styles.aim} pointerEvents="none" />
      <Text style={styles.hint} pointerEvents="none">Point at a Balata QR code</Text>
    </>
  );
}

function Note({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.note}>
      <Text style={styles.noteTitle}>{title}</Text>
      <Text style={styles.noteBody}>{body}</Text>
      {action && onAction && <Pressable accessibilityRole="button" onPress={onAction} style={styles.noteButton}><Text style={styles.noteButtonText}>{action}</Text></Pressable>}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  header: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: gutter },
  aim: { position: "absolute", alignSelf: "center", top: "30%", width: 240, height: 240, borderRadius: radius.sheet, borderWidth: 3, borderColor: colors.goldBright },
  hint: { position: "absolute", alignSelf: "center", top: "30%", marginTop: 256, fontFamily: fonts.semibold, fontSize: 16, color: colors.searchInk },
  note: { flex: 1, justifyContent: "center", paddingHorizontal: 24, gap: 12 },
  noteTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.goldBright, textAlign: "center" },
  noteBody: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.searchInk, textAlign: "center" },
  noteButton: { alignSelf: "center", marginTop: 8, minHeight: 44, paddingHorizontal: 22, justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.goldBright },
  noteButtonText: { fontFamily: fonts.bold, fontSize: 15, color: colors.page },
});
