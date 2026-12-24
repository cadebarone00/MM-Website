/** My place on the Predict leaderboard, as golf writes it (owner 2026-12-24): "3", or "T10" when others share it. null = not on it. */
export function placeText(rows: { place: number; me: boolean }[]): string | null {
  const mine = rows.find((r) => r.me);
  if (!mine) return null;
  return `${rows.filter((r) => r.place === mine.place).length > 1 ? "T" : ""}${mine.place}`;
}
