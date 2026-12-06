/**
 * The app's settings are in app.json; this only changes them for the test build (project_specs.md "Expo app Step 6").
 * APP_VARIANT=development (eas.json "development" profile): "Balata (Dev)" with its own app id, so it installs NEXT
 * TO the TestFlight app instead of replacing it. The production EAS profile selects the Christmas icon and loading theme.
 */
module.exports = ({ config }) => {
  const christmas = process.env.APP_LAUNCH_THEME === "christmas-1";
  const themed = christmas ? {
    ...config,
    icon: "./assets/icon-christmas-green.png",
    android: { ...config.android, adaptiveIcon: { ...config.android?.adaptiveIcon, foregroundImage: "./assets/icon-christmas-green.png" } },
    plugins: config.plugins?.map((plugin) => Array.isArray(plugin) && plugin[0] === "expo-splash-screen"
      ? [plugin[0], { ...plugin[1], image: "./assets/icon-christmas-green.png", backgroundColor: "#123c2d" }]
      : plugin),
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
