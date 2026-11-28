import { Redirect } from "expo-router";

/** The combined settings screen was retired; account controls live in the app menu. */
export default function SettingsRedirect() {
  return <Redirect href="/" />;
}
