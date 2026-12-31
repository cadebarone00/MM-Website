import { Stack } from "expo-router";
import { ToastHost } from "~/components/Toast.tsx";
import { TripCurtainProvider } from "~/components/TripCurtain.tsx";
import { StatusBar } from "expo-status-bar";
import { useFonts, Spectral_400Regular, Spectral_600SemiBold, Spectral_700Bold } from "@expo-google-fonts/spectral";
import { LoadingScreen } from "~/components/LoadingScreen.tsx";
import { sheetOptions } from "~/components/SheetClose.tsx";
import { AuthProvider, useAuth } from "~/lib/auth.tsx";
import { useBuildingBlocks } from "~/lib/devAccess.ts";
import { PlayDataProvider } from "~/lib/playData.tsx";
import { usePush } from "~/lib/push.ts";
import { useMyLiveActivity } from "~/lib/myLiveActivity.ts";
import { TabBadgesProvider } from "~/lib/tabBadges.tsx";
import { colors } from "~/lib/theme.ts";

/**
 * Signed out → Welcome / Sign up / Log in (start/*). Signed in but not finished signing up (the server's onboarding step,
 * project_specs.md "Expo app Step 4") → onboarding/*. Finished → the tabs. Expo Router switches automatically.
 */
function Screens() {
  const { loading, session, step } = useAuth();
  const playing = !!session && step === "play";
  // Phone notifications: keep this phone signed up and open the right screen on a tap (project_specs.md "Expo app Step 6").
  usePush(playing);
  // My trip round on the lock screen + Dynamic Island while the app is open (project_specs.md "Live Activity in Swift" S3).
  useMyLiveActivity(playing);
  const buildingBlocks = useBuildingBlocks(session?.user.id);
  if (loading) {
    return <LoadingScreen />;
  }
  return (
    // Play content is loaded once per signed-in person (a new sign-in starts fresh).
    <PlayDataProvider key={`${session?.user.id ?? "signed-out"}:${playing}`}>
      {/* White clock / Wi-Fi / battery everywhere (dark maroon app); cream screens use useDarkStatusBar (lib/statusBar.ts). */}
      <StatusBar style="light" />
      {/* Maroon Masters curtain load-in / load-out (owner 2026-12-14): one layer above every screen. */}
      <TripCurtainProvider>
      <Stack screenOptions={{ headerShown: false, gestureEnabled: true, fullScreenGestureEnabled: true, contentStyle: { backgroundColor: colors.cream } }}>
        <Stack.Protected guard={playing}>
          {/* The tabs are the bottom of the stack: no swipe back here, so a left-edge swipe opens the menu (owner 2026-12-21). */}
          <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
          {/* Play (project_specs.md "Expo app Step 0 + Step 1", part 1a). */}
          <Stack.Screen name="play" />
          <Stack.Screen name="rounds/join" />
          <Stack.Screen name="rounds/[id]" />
          <Stack.Screen name="rounds/new" />
          <Stack.Screen name="rounds/import" />
          <Stack.Screen name="rounds/edit-stats" />
          <Stack.Screen name="courses/search" options={{ animation: "fade_from_bottom" }} />
          <Stack.Screen name="courses/[ref]" />
          {/* Scout In 3D: dragging turns the hole, so no swipe back. */}
          <Stack.Screen name="courses/scout" options={{ gestureEnabled: false, animation: "fade" }} />
          <Stack.Screen name="range" />
          <Stack.Screen name="invites" />
          <Stack.Screen name="live" />
          <Stack.Screen name="live/[code]" />
          <Stack.Screen name="range/trip" options={sheetOptions} />
          <Stack.Screen name="range/post/[id]" />
          {/* Profile (project_specs.md "Expo app Step 3 — Profile"). */}
          <Stack.Screen name="activity" />
          {/* Drills / mini games library (owner 2026-12-10). */}
          <Stack.Screen name="drills" />
          <Stack.Screen name="drills/[id]" />
          <Stack.Screen name="profile/index" />
          <Stack.Screen name="profile/edit" />
          <Stack.Screen name="profile/search" />
          {/* My Friends page + a friend's live round (spec 2026-12-06 friends live rounds). */}
          <Stack.Screen name="profile/friends" />
          {/* QR Invites (spec 2026-12-08): my friend QR, the scanner, and the card after scanning a friend's code. */}
          <Stack.Screen name="profile/qr" />
          <Stack.Screen name="qr-scan" />
          <Stack.Screen name="friend-qr/[token]" />
          <Stack.Screen name="live-round/[profileId]" />
          <Stack.Screen name="profile/[username]/index" />
          <Stack.Screen name="profile/[username]/friends" />
          <Stack.Screen name="profile/[username]/compare" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="settings/delete-account" />
          {/* Every screen must be listed under a guard (owner report 2026-12-03): an unlisted one is open when signed out,
              and a new tester opened the app straight onto Messages ("Log in first") with no way to the sign-in screen. */}
          <Stack.Screen name="settings/blocked" />
          <Stack.Screen name="messages" />
          <Stack.Screen name="messages/[id]" />
          {/* Golf Trips (project_specs.md "Expo app Step 2", part 2a). */}
          <Stack.Screen name="trips/join" />
          <Stack.Screen name="trips/lobby" />
          <Stack.Screen name="trips/edit-results" />
          <Stack.Screen name="trips/claim" />
          <Stack.Screen name="trips/invite" />
          <Stack.Screen name="trips/[id]" />
          <Stack.Screen name="trips/part" />
          <Stack.Screen name="trips/new" />
          <Stack.Screen name="trips/import" />
          {/* Leagues (project_specs.md "Expo app Step 5"). */}
          <Stack.Screen name="leagues/new" />
          <Stack.Screen name="leagues/join" />
          <Stack.Screen name="leagues/[id]" />
          {/* Join pages (spec "Join pages", 2026-12-16): a tourney code, and a friend's Trip / Tourney / League invite. */}
          <Stack.Screen name="tourneys/join" />
          <Stack.Screen name="join-invite" />
          <Stack.Screen name="destinations/[slug]" />
          {/* Dev build or a developer account: the Building blocks gallery (Profile → Building blocks) and its sample slide-up. */}
          <Stack.Protected guard={buildingBlocks}>
            <Stack.Screen name="dev/blocks" />
            <Stack.Screen name="dev/friends-sim" />
            <Stack.Screen name="dev/sheet" options={sheetOptions} />
            <Stack.Screen name="dev/trip" />
            <Stack.Screen name="dev/trip-onboarding" />
            <Stack.Screen name="dev/round-moments" />
            <Stack.Screen name="dev/depth" />
            <Stack.Screen name="dev/match-selection" />
            <Stack.Screen name="dev/match-selection-animation" />
            <Stack.Screen name="dev/import-round" />
            <Stack.Screen name="dev/play-round" />
            <Stack.Screen name="dev/tourney-round" />
            <Stack.Screen name="dev/gps-scoring" />
            <Stack.Screen name="dev/play-two" />
            <Stack.Screen name="dev/start-round" />
            <Stack.Screen name="dev/join" />
            <Stack.Screen name="dev/scorecard" />
            <Stack.Screen name="dev/live-round" />
            <Stack.Screen name="dev/round-alerts" />
            <Stack.Screen name="dev/player-live-round" />
            <Stack.Screen name="dev/fairway-background" />
            <Stack.Screen name="dev/qr-invites" />
            <Stack.Screen name="dev/play-tab" />
            <Stack.Screen name="dev/leaderboard-sim" />
            <Stack.Screen name="dev/signup-sim" />
            <Stack.Screen name="dev/photo-sim" />
            <Stack.Screen name="dev/testimonial-ask" />
            <Stack.Screen name="dev/live-watch" />
            <Stack.Screen name="dev/live-activity" />
          </Stack.Protected>
        </Stack.Protected>
        {/* Sign up + onboarding (project_specs.md "Expo app Step 4"). */}
        <Stack.Protected guard={!!session && !playing}>
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="onboarding/password" />
          <Stack.Screen name="onboarding/name" />
          <Stack.Screen name="onboarding/birthday" />
          <Stack.Screen name="onboarding/photo" />
          <Stack.Screen name="onboarding/settings" />
          <Stack.Screen name="onboarding/created" options={{ animation: "fade" }} />
          <Stack.Screen name="onboarding/status" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="start" />
          <Stack.Screen name="start/sign-up" />
          <Stack.Screen name="start/verify" />
          <Stack.Screen name="start/log-in" />
          <Stack.Screen name="start/forgot" />
          <Stack.Screen name="start/reset-password" />
        </Stack.Protected>
      </Stack>
      {/* Toasts at the top of every screen (components/Toast.tsx, e.g. "This round is private"). */}
      <ToastHost base />
      </TripCurtainProvider>
    </PlayDataProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Spectral_400Regular, Spectral_600SemiBold, Spectral_700Bold });
  if (!fontsLoaded) return <LoadingScreen />;
  return (
    <AuthProvider>
      <TabBadgesProvider>
        <Screens />
      </TabBadgesProvider>
    </AuthProvider>
  );
}
