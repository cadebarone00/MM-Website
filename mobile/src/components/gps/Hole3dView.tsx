import { useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { locationAllowed } from "~/components/gps/HoleMap.tsx";
import { assetUrl } from "~/lib/api.ts";
import { COURSE_3D_LIST, course3dFolder } from "~/lib/course3d.ts";
import { scoreMessage, scorePagePath, scoreSetScript, type ScoreMessage, type ScoreState } from "~/lib/scoreView.ts";
import { colors } from "~/lib/theme.ts";

/** Dev only (GPS Scoring simulator → Map → Flat): true = every course scores on the flat map. */
let simFlatMap = false;
export function setSimFlatMap(on: boolean): void { simFlatMap = on; }

/** The website's list of courses with 3D holes, fetched once per app session (a failed fetch is tried again next time). */
let list: Promise<unknown> | null = null;
let fetched: { value: unknown } | null = null;
/** The answer without waiting, once the list has been fetched this session (undefined = not fetched yet). */
export function course3dFolderNow(ref: string): string | null | undefined {
  if (simFlatMap) return null;
  return fetched ? course3dFolder(fetched.value, ref) : undefined;
}
/** Weak signal never holds up scoring: after this long the hole is scored on the flat map. */
const LIST_WAIT_MS = 3000;
/** How long a hole's 3D page may take to get ready before the flat map is used for that hole. */
const PAGE_WAIT_MS = 20000;
/** The 3D folder for a course ref, or null (no 3D holes, or the list couldn't be fetched in time). */
export function course3dFolderFor(ref: string): Promise<string | null> {
  if (simFlatMap) return Promise.resolve(null);
  if (!list) {
    list = fetch(assetUrl(COURSE_3D_LIST)).then((reply) => (reply.ok ? reply.json() : Promise.reject(new Error(String(reply.status)))));
    list.then((value) => { fetched = { value }; }, () => { list = null; });
  }
  const found = list.then((value) => course3dFolder(value, ref), () => null);
  return Promise.race([found, new Promise<null>((resolve) => setTimeout(() => resolve(null), LIST_WAIT_MS))]);
}

/** The phone's spot while `on`: only read while the hole screen is open, never leaves the phone. */
export function useMyPoint(on: boolean): GolfCoordinate | null {
  const [me, setMe] = useState<GolfCoordinate | null>(null);
  useEffect(() => {
    if (!on) { setMe(null); return; }
    let stopped = false;
    let watch: Location.LocationSubscription | null = null;
    void (async () => {
      if (!(await locationAllowed()) || stopped) return;
      const started = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 2 }, ({ coords }) => {
        setMe({ lat: coords.latitude, lng: coords.longitude });
      }).catch(() => null);
      if (stopped) started?.remove(); else watch = started;
    })();
    return () => { stopped = true; watch?.remove(); };
  }, [on]);
  return me;
}

/**
 * The hole from straight above (our website's /course-3d/score.html) in a web window filling its box. The page draws
 * the hole, the pin and the dots and reports spots and taps (`onMessage`); this hands it `state` (at most once a frame).
 * `onFailed`: the page can't be shown (load or http error, the page said "failed", or its drawing process died twice).
 */
export function Hole3dView({ folder, hole, state, resend = 0, onMessage, onFailed }: {
  folder: string; hole: number; state: ScoreState;
  /** A new number sends the same state again (a refused dot move snaps back). */
  resend?: number;
  onMessage(m: ScoreMessage): void; onFailed(): void;
}) {
  const web = useRef<WebView<object>>(null);
  // A new hole is a new page: what is known about a page is kept with its key, so nothing carries over to the next.
  const page = `${folder}:${hole}`;
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const [restarted, setRestarted] = useState<string | null>(null); // the page whose drawing process died once
  const ready = readyFor === page;
  const attempt = restarted === page ? 1 : 0;
  // The script for the newest state; a re-render with the same state sends nothing new.
  const script = scoreSetScript(state);
  const latest = useRef(script);
  latest.current = script;
  const frame = useRef<number | null>(null);
  const failedFor = useRef<string | null>(null);
  const fail = () => { if (failedFor.current !== page) { failedFor.current = page; onFailed(); } };
  const died = () => { if (attempt > 0) fail(); else { setReadyFor(null); setRestarted(page); } };

  // Every new state, at most once per frame (the label changes with every frame while the pin is dragged).
  useEffect(() => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      web.current?.injectJavaScript(latest.current);
    });
  }, [script, resend]);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  // Weak signal: a page that never gets ready gives way to the flat map.
  useEffect(() => {
    if (ready) return;
    const wait = setTimeout(fail, PAGE_WAIT_MS);
    return () => clearTimeout(wait);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, attempt, ready]);

  const ours = assetUrl("/course-3d/");
  return (
    <View style={styles.box}>
      <WebView<object>
        key={`${page}:${attempt}`}
        ref={web}
        source={{ uri: assetUrl(scorePagePath(folder, hole)) }}
        style={styles.web}
        scrollEnabled={false}
        bounces={false}
        contentInsetAdjustmentBehavior="never"
        allowsLinkPreview={false}
        // Only our own 3D pages open here, nothing else on the web.
        onShouldStartLoadWithRequest={({ url }) => url.startsWith(ours)}
        onMessage={({ nativeEvent }) => {
          const said = scoreMessage(nativeEvent.data);
          if (!said) return;
          if (said.t === "state") {
            if (said.hole !== hole) return;
            if (said.state === "failed") { fail(); return; }
            setReadyFor(said.state === "ready" ? page : null);
            if (said.state === "ready") web.current?.injectJavaScript(latest.current);
            return;
          }
          onMessage(said);
        }}
        onLoadEnd={() => web.current?.injectJavaScript(latest.current)}
        onError={fail}
        onHttpError={({ nativeEvent }) => { if (nativeEvent.url.includes("/course-3d/score")) fail(); }}
        onContentProcessDidTerminate={died}
        onRenderProcessGone={died}
      />
      {!ready && <View pointerEvents="none" style={styles.cover}><ActivityIndicator size="large" color={colors.cream} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, backgroundColor: "#6f7a4c" }, // the page's plain land color
  web: { flex: 1, backgroundColor: "transparent" },
  cover: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(15,42,30,0.55)" },
});
