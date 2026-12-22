/**
 * The app's settings are in app.json; this only changes them for the test build (project_specs.md "Expo app Step 6").
 * APP_VARIANT=development (eas.json "development" profile): "Balata (Dev)" with its own app id, so it installs NEXT
 * TO the TestFlight app instead of replacing it. The production EAS profile selects the Christmas icon and loading theme.
 */
/**
 * Sign in with Google (owner 2026-12-21, docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md): the
 * Google plugin needs this build's iOS URL scheme (the reversed iOS client id; not a secret). The dev build has its own
 * iOS client, so its own scheme. No scheme set = no Google plugin (the app then never shows the Google pill).
 */
function withGoogleSignIn(config) {
  const scheme = process.env.APP_VARIANT === "development" ? process.env.GOOGLE_IOS_URL_SCHEME_DEV : process.env.GOOGLE_IOS_URL_SCHEME;
  if (!scheme) return config;
  return { ...config, plugins: [...(config.plugins ?? []), ["@react-native-google-signin/google-signin", { iosUrlScheme: scheme }]] };
}

module.exports = ({ config: base }) => {
  const config = withGoogleSignIn(base);
  const christmas = process.env.APP_LAUNCH_THEME === "christmas-1";
  const themed = christmas ? {
    ...config,
    icon: "./assets/icon-christmas-green.png",
    android: { ...config.android, adaptiveIcon: { ...config.android?.adaptiveIcon, foregroundImage: "./assets/icon-christmas-green.png" } },
    extra: { ...config.extra, launchTheme: "christmas-1", appTheme: "christmas-1" },
  } : process.env.APP_LAUNCH_THEME === "general" ? { ...config, extra: { ...config.extra, appTheme: "general" } } : config;
  if (process.env.APP_VARIANT !== "development") return themed;
  return {
    ...themed,
    name: "Balata (Dev)",
    ios: { ...themed.ios, bundleIdentifier: `${themed.ios.bundleIdentifier}.dev` },
    android: { ...themed.android, package: `${themed.android.package}.dev` },
  };
};
