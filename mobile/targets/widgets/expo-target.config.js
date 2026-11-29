/**
 * The app's widget extension: the round's Live Activity (lock screen + Dynamic Island) now, the home screen widget later.
 * Spec "Live Activity in Swift" in project_specs.md. Built by @bacons/apple-targets on `npx expo prebuild`.
 * Live Activities only on iOS 17.2+ (owner decision 2026-11-29).
 */
/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: "widget",
  name: "BalataWidgets",
  displayName: "Balata",
  bundleIdentifier: ".widgets",
  deploymentTarget: "17.2",
  frameworks: ["SwiftUI", "WidgetKit", "ActivityKit"],
  colors: { $accent: "#dcc495", $widgetBackground: "#240001" },
};
