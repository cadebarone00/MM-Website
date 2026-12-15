/**
 * A player's @username for display (owner 2026-12-14): only a real one. A player without an account (an imported
 * trip's unclaimed spot, a typed guest) shows just their name, no username. Safe to import anywhere.
 */
export const shownUsername = (_name: string, username?: string | null) => username ? `@${username}` : "";
