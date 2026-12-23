import { useCallback, useRef } from "react";
import { BackHandler } from "react-native";
import { Stack, useFocusEffect } from "expo-router";

/**
 * Inside a trip, tourney or league you can't swipe out (owner 2026-11-26): the only way out is ☰ menu → Exit. Turns off
 * the iPhone edge swipe-back for this screen. On Android, Back opens the ☰ menu (`onBack`, owner 2026-12-22: a Back that
 * did nothing looked frozen). Pop-ups (Modals) on top still close with Back as usual, since they handle it themselves.
 */
export function NoSwipeBack({ onBack }: { onBack?: () => void } = {}) {
  const latest = useRef(onBack);
  latest.current = onBack;
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { latest.current?.(); return true; });
    return () => sub.remove();
  }, []));
  return <Stack.Screen options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />;
}
