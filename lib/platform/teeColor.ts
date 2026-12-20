/** Tee names are usually colors ("Blue", "Black"). Anything else gets a neutral dot. Pure; shared by HQ and the website trip page. */
export function teeColor(name: string): string {
  const known: Record<string, string> = { black: "#1b1b1b", blue: "#2a5db0", white: "#f4f4f0", red: "#c0392b", gold: "#c9a227", yellow: "#e3c21c", green: "#2f7a4a", silver: "#b4b8bd", orange: "#d9772a", purple: "#6b4fa0" };
  const key = name.trim().toLowerCase();
  return key.startsWith("#") ? key : known[Object.keys(known).find((color) => key.includes(color)) ?? ""] ?? "#9aa39c";
}
