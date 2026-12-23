import { useLocalSearchParams } from "expo-router";
import { WatchScreen } from "~/components/live/WatchScreen.tsx";

/** Balata Live → an event (owner 2026-12-22): read only inside the app, by its watch code ("WABC12"). */
export default function WatchEvent() {
  const { code, name } = useLocalSearchParams<{ code: string; name?: string }>();
  return <WatchScreen code={String(code ?? "")} fallbackName={typeof name === "string" ? name : undefined} />;
}
