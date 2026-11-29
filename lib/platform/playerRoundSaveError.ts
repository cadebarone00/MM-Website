/** Database codes that indicate that the player-round RPC has not been installed. */
export function playerRoundSaveCode(databaseCode: string | undefined): "not_installed" | "failed" {
  return databaseCode === "PGRST202" || databaseCode === "42883" ? "not_installed" : "failed";
}
export class PlayerRoundSaveError extends Error {
  constructor(message: string, readonly databaseCode?: string) { super(message); this.name = "PlayerRoundSaveError"; }
}
