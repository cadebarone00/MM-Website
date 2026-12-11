/** Play's saved source key includes the player id and shared-round id; older keys omit the player id. */
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export function playIdFromSavedKey(sourceKey: string, ownerId: string): string | null {
  const match = new RegExp("^personal:(?:(" + UUID + "):)?(" + UUID + ")$", "i").exec(sourceKey);
  if (!match || (match[1] && match[1].toLowerCase() !== ownerId.toLowerCase())) return null;
  return match[2];
}
export function playSavedKeys(playerId: string, roundId: string): string[] {
  return ["personal:" + playerId + ":" + roundId, "personal:" + roundId];
}
