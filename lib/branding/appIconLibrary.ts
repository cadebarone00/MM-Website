/** Ordered catalog of app icon designs used by the development galleries. */
export const APP_ICON_LIBRARY = [
  { id: "general-1", category: "General", label: "General 1" },
  { id: "christmas-1", category: "Christmas", label: "Christmas 1" },
] as const;
export type AppIconId = (typeof APP_ICON_LIBRARY)[number]["id"];
