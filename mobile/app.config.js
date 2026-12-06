/**
 * The app's settings are in app.json; this only changes them for the test build (project_specs.md "Expo app Step 6").
 * APP_VARIANT=development (eas.json "development" profile): "Balata (Dev)" with its own app id, so it installs NEXT
 * TO the TestFlight app instead of replacing it. The production EAS profile selects the Christmas icon and loading theme.
 */
module.exports = ({ config }) => {
  const christmas = process.env.APP_LAUNCH_THEME === "christmas-1";
  const themed = christmas ? { ...config, icon: "./assets/icon-christmas.png", extra: { ...config.extra, launchTheme: "christmas-1", appTheme: "christmas-1" } } : config;
  if (process.env.APP_VARIANT !== "development") return themed;
  return {
    ...themed,
    name: "Balata (Dev)",
    ios: { ...themed.ios, bundleIdentifier: `${themed.ios.bundleIdentifier}.dev` },
    android: { ...themed.android, package: `${themed.android.package}.dev` },
  };
};
