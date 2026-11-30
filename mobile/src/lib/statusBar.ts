import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";

/*
 * The clock, Wi-Fi and battery are WHITE app-wide (owner 2026-11-30: the app is dark maroon), set in app/_layout.tsx.
 * Only the few cream screens turn them dark while showing (useDarkStatusBar). Maroon screens never set "dark" when they
 * close: that used to land after the next screen's "light" when switching tabs, leaving a black clock on maroon.
 */

/** Maroon screens: white clock and battery (already the default; kept so a screen can say so). */
export function useLightStatusBar() {
  useFocusEffect(useCallback(() => {
    setStatusBarStyle("light", true);
  }, []));
}

/** Cream screens: dark clock and battery while showing, back to white after. */
export function useDarkStatusBar() {
  useFocusEffect(useCallback(() => {
    setStatusBarStyle("dark", true);
    return () => setStatusBarStyle("light", true);
  }, []));
}
