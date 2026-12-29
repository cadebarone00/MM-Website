import { useEffect, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { BackButton } from "~/components/BackButton.tsx";
import { Button } from "~/components/Button.tsx";
import { locationAllowed } from "~/components/gps/HoleMap.tsx";
import { assetUrl } from "~/lib/api.ts";
import { course3dPath, viewer3dMessage } from "~/lib/course3d.ts";
import { useDarkStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Scout In 3D (owner 2026-12-19): a course's holes, tee to green. Play → Tee Sheet → Scout → a course → Scout In 3D. The 3D
 * page comes from our website (/course-3d, built by scripts/scenery/courseHoles.ts). At the course, the phone's location
 * moves the blue dot; it is only read while this screen is open and never leaves the phone.
 */
export default function ScoutScreen() {
  useDarkStatusBar(); // light sky behind the clock
  // `hole` (1 to 18): the scorecard's GPS button opens on the hole being scored (owner 2026-12-29). Missing = hole 1.
  const { folder, hole } = useLocalSearchParams<{ folder: string; hole?: string }>();
  const firstHole = /^([1-9]|1[0-8])$/.test(hole ?? "") ? Number(hole) : 1;
  const { top } = useSafeAreaInsets();
  const web = useRef<WebView<object>>(null);
  const spot = useRef<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0); // a new number opens the page again from scratch

  useEffect(() => {
    let stopped = false;
    let watch: Location.LocationSubscription | null = null;
    void (async () => {
      if (!(await locationAllowed()) || stopped) return;
      const started = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 2 }, ({ coords }) => {
        spot.current = `window.scoutAt?.(${Number(coords.longitude)}, ${Number(coords.latitude)}); true;`;
        web.current?.injectJavaScript(spot.current);
      }).catch(() => null);
      if (stopped) started?.remove(); else watch = started;
    })();
    return () => { stopped = true; watch?.remove(); };
  }, []);

  const again = () => { setState("loading"); setAttempt((n) => n + 1); };
  const folderOk = /^[a-z0-9-]+$/.test(folder ?? "");
  return (
    <View style={styles.page}>
      {folderOk && state !== "failed" && (
        <WebView<object>
          key={attempt}
          ref={web}
          source={{ uri: assetUrl(course3dPath(folder, firstHole)) }}
          style={styles.web}
          scrollEnabled={false}
          bounces={false}
          contentInsetAdjustmentBehavior="never"
          allowsLinkPreview={false}
          // Only our own 3D page opens here, nothing else on the web.
          onShouldStartLoadWithRequest={({ url }) => { const ours = url.startsWith(assetUrl("/course-3d/")); if (!ours) setState("failed"); return ours; }}
          onMessage={({ nativeEvent }) => {
            const said = viewer3dMessage(nativeEvent.data);
            if (!said) return;
            setState(said.state);
            if (said.state === "ready" && spot.current) web.current?.injectJavaScript(spot.current);
          }}
          onError={() => setState("failed")}
          onHttpError={({ nativeEvent }) => { if (nativeEvent.url.includes("viewer")) setState("failed"); }}
          onContentProcessDidTerminate={again}
        />
      )}
      {state === "loading" && folderOk && <View pointerEvents="none" style={styles.cover}><ActivityIndicator size="large" color={colors.cream} /></View>}
      {(state === "failed" || !folderOk) && (
        <View style={[styles.cover, styles.failed]}>
          <Text style={styles.text} accessibilityRole="alert">Couldn&apos;t Load This Hole</Text>
          {folderOk && <Button label="Try Again" onPress={again} />}
        </View>
      )}
      <View style={[styles.back, { top: top + 4 }]}><BackButton onPress={() => router.back()} tone="dark" /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#bcd6ea" }, // the 3D sky
  web: { flex: 1, backgroundColor: "transparent" },
  cover: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(15,42,30,0.55)" },
  failed: { backgroundColor: colors.darkBackground, gap: 16, paddingHorizontal: gutter },
  text: { fontFamily: fonts.semibold, fontSize: 18, color: colors.cream },
  back: { position: "absolute", left: gutter },
});
