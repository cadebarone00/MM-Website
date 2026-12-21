import { useCallback, useEffect, useState } from "react";
import { AppState, Linking } from "react-native";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { liveActivityBuilt, liveActivitySupported } from "~/lib/liveActivity.ts";
import { accessRow, liveActivityRow, type AccessAnswer, type AccessRow } from "~/lib/phoneAccess.ts";
import { liveActivitiesOn, setLiveActivitiesOn } from "~/lib/myLiveActivity.ts";
import { SettingsRow, SettingsToggle } from "./SettingsParts.tsx";

type Kind = "location" | "camera" | "photos";
type Reader = { read: () => Promise<AccessAnswer>; ask: () => Promise<unknown> };

// Loaded only when asked for, as qr-scan.tsx does (the camera's native part).
const camera = (): Reader | null => {
  try {
    const { Camera } = require("expo-camera") as typeof import("expo-camera");
    return { read: () => Camera.getCameraPermissionsAsync(), ask: () => Camera.requestCameraPermissionsAsync() };
  } catch { return null; }
};
const READERS: Record<Kind, () => Reader | null> = {
  location: () => ({ read: () => Location.getForegroundPermissionsAsync(), ask: () => Location.requestForegroundPermissionsAsync() }),
  camera,
  photos: () => ({ read: async () => { const p = await ImagePicker.getMediaLibraryPermissionsAsync(); return { ...p, limited: p.accessPrivileges === "limited" }; },
    ask: () => ImagePicker.requestMediaLibraryPermissionsAsync() }),
};
const LABELS: Record<Kind, string> = { location: "Location", camera: "Camera", photos: "Photos" };

/**
 * App Settings → This Phone (owner 2026-12-21): Live Activities, Location, Camera, Photos, each On / Off. A tap asks
 * when the phone still can, otherwise opens iPhone Settings → Balata. Checks again on coming back from Settings.
 */
export function PhoneAccess() {
  const [rows, setRows] = useState<Partial<Record<Kind, AccessRow | null>>>({});
  const [live, setLive] = useState<AccessRow | null>(null);
  const [liveMine, setLiveMine] = useState(true);
  const refresh = useCallback(async () => {
    setLive(liveActivityRow(liveActivityBuilt, liveActivitySupported()));
    setLiveMine(await liveActivitiesOn());
    const next: Partial<Record<Kind, AccessRow | null>> = {};
    await Promise.all((Object.keys(READERS) as Kind[]).map(async (kind) => {
      const reader = READERS[kind]();
      next[kind] = reader ? accessRow(await reader.read().catch(() => null)) : null;
    }));
    setRows(next);
  }, []);
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const tap = async (kind: Kind, row: AccessRow) => {
    if (row.tap === "settings") { void Linking.openSettings(); return; }
    await READERS[kind]()?.ask().catch(() => undefined);
    void refresh();
  };
  return <>
    {live && (live.detail === "On"
      ? <SettingsToggle label="Live Activities" value={liveMine} onChange={(on) => { setLiveMine(on); void setLiveActivitiesOn(on); }} />
      : <SettingsRow label="Live Activities" detail={live.detail} onPress={() => void Linking.openSettings()} />)}
    {(Object.keys(READERS) as Kind[]).map((kind) => {
      const row = rows[kind];
      return row ? <SettingsRow key={kind} label={LABELS[kind]} detail={row.detail} onPress={() => void tap(kind, row)} /> : null;
    })}
  </>;
}
