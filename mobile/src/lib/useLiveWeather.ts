import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { useFocusEffect } from "expo-router";
import { apiGet } from "~/lib/api.ts";
import type { Place } from "~/lib/sun.ts";
import { DEFAULT_SCENE, weatherScene, type WeatherScene } from "~/lib/weatherScene.ts";

/** Old app builds don't have the native location module yet: they skip real weather (no crash) and keep the default sky. */
const LOCATION_AVAILABLE = Platform.OS !== "web" && requireOptionalNativeModule("ExpoLocation") != null;
const Location: typeof import("expo-location") | null = LOCATION_AVAILABLE ? require("expo-location") : null;

const REFRESH_MS = 15 * 60000;

/** The server's reply (app/api/app/weather → lib/platform/weather TripWeather). */
type WeatherReply =
  | { status: "ok"; weather: { condition: string | null; windSpeed: string | null; windDirection: string | null } }
  | { status: "no-location" | "not-covered" | "unavailable" };

/** Kept between visits to the Play tab so it doesn't re-ask the server more than every 15 min. */
let last: { at: number; scene: WeatherScene; place: Place | null } | null = null;

/**
 * The real weather where the phone is, for the Play box's live sky (project_specs.md "Live sky + real weather on the Play
 * box", part B, owner 2026-12-08). Asks for location only if the person has never answered (iOS shows its prompt once),
 * uses a rough spot (~10 km), and asks our server's NWS reader. Outside the US, location off, offline or an old build →
 * the default few-clouds sky. `place` (rough) also makes the sun exact; null = fall back to the time-zone guess.
 */
export function useLiveWeather(): { scene: WeatherScene; place: Place | null } {
  const [state, setState] = useState(() => last ?? { at: 0, scene: DEFAULT_SCENE, place: null });
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (!Location || busy.current || (last && Date.now() - last.at < REFRESH_MS)) return;
    busy.current = true;
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (permission.status === "undetermined" && permission.canAskAgain) permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") return;
      const position = (await Location.getLastKnownPositionAsync({ maxAge: 60 * 60000 }))
        ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest }));
      const place = { lat: Math.round(position.coords.latitude * 10) / 10, lon: Math.round(position.coords.longitude * 10) / 10 };
      const reply = await apiGet<WeatherReply>(`/api/app/weather?lat=${place.lat}&lon=${place.lon}`);
      const scene = reply.ok && reply.data.status === "ok"
        ? weatherScene(reply.data.weather.condition, reply.data.weather.windSpeed, reply.data.weather.windDirection)
        : DEFAULT_SCENE;
      last = { at: Date.now(), scene, place };
      setState(last);
    } catch {
      // Location or network trouble: keep whatever sky we already have.
    } finally {
      busy.current = false;
    }
  }, []);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  useEffect(() => {
    const timer = setInterval(() => { void refresh(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);
  return { scene: state.scene, place: state.place };
}
