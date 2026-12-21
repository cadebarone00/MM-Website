/**
 * Hard limits on what Claude's daily write-up may add (design section 4, "Usage caps"). The server enforces them;
 * anything over is rejected. Weekly caps are enforced once the CMO and Sales agents exist (Part 3).
 */
export type AgentKey = "qc" | "cfo" | "cmo" | "support" | "sales";

export const DAILY_DRAFT_CAP: Record<AgentKey, number> = { qc: 0, cfo: 2, cmo: 1, support: 20, sales: 3 };
export const WEEKLY_CAP = { social: 3, leads: 10, blog: 1 } as const;
export const TOP_FIVE_MAX = 5;
