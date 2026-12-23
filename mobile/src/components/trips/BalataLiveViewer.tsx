import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { AppModal } from "~/components/AppModal.tsx";
import { Button } from "~/components/Button.tsx";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { Text } from "~/components/Text.tsx";
import { shareUrl } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { TripAreaHeader } from "./TripAreaHeader.tsx";

/**
 * Trip Home → the Balata Live row (owner 2026-12-22, Trip Home clarity): the trip's Balata Live web page, opened inside
 * the app in a full-screen pop-up with a Back control. A spinner while it loads; a plain line and "Try again" if it can't.
 * (The native in-app Balata Live is the separate "Balata Live finish" project.)
 */
export function BalataLiveViewer({ livePath, onClose }: { livePath: string; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const again = () => { setState("loading"); setAttempt((n) => n + 1); };
  return (
    <AppModal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <FullScreenPage style={styles.page}>
        <TripAreaHeader title="Balata Live" backLabel="Back to trip" onBack={onClose} />
        <View style={styles.body}>
          {state !== "failed" && <WebView
            key={attempt}
            source={{ uri: shareUrl(livePath) }}
            style={styles.web}
            allowsLinkPreview={false}
            onLoadEnd={() => setState((s) => s === "failed" ? s : "ready")}
            onError={() => setState("failed")}
            onHttpError={({ nativeEvent }) => { if (nativeEvent.statusCode >= 400) setState("failed"); }}
            onContentProcessDidTerminate={again}
          />}
          {state === "loading" && <View pointerEvents="none" style={styles.cover}><ActivityIndicator size="large" color={colors.cream} accessibilityLabel="Loading Balata Live" /></View>}
          {state === "failed" && <View style={styles.cover}>
            <Text style={styles.error} accessibilityRole="alert">Couldn't load Balata Live. Check your connection and try again.</Text>
            <Button label="Try again" onPress={again} />
          </View>}
        </View>
      </FullScreenPage>
    </AppModal>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { backgroundColor: colors.page },
  body: { flex: 1, marginTop: 8 },
  web: { flex: 1, backgroundColor: colors.page },
  cover: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: gutter, backgroundColor: colors.page },
  error: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: colors.cream },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
