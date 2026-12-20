// PUT /api/golf-trips/<id>/setup: why a save was refused, and how a caller reads any reply. Plain TypeScript, shared by the app and the website.

export type SetupRefusalCode = "conflict" | "locked" | "forbidden";

/** The reply for a database error from save_golf_trip_setup. Statuses and messages match what the route always sent. */
export function setupDatabaseRefusal(pgCode: string | undefined, message: string): { status: number; body: { error: string; code?: SetupRefusalCode } } {
  if (pgCode === "40001") return { status: 409, body: { error: message, code: "conflict" } };
  if (pgCode === "42501") return { status: 403, body: { error: message, code: "forbidden" } };
  if (pgCode === "22023") return { status: 400, body: { error: message } };
  return { status: 400, body: { error: "Couldn't save trip settings." } };
}

/** How a caller should treat any reply from PUT /setup. */
export type SetupSaveOutcome =
  | { kind: "saved"; revision: number }
  | { kind: "conflict" | "locked" | "refused" | "signed-out" | "failed"; message: string };

const FAILED = "Couldn't save. Check your connection and try again.";

export function readSetupSaveReply(status: number, body: { ok?: boolean; revision?: number; error?: string; code?: string } | null): SetupSaveOutcome {
  if (status === 200 && body?.ok === true && typeof body.revision === "number") return { kind: "saved", revision: body.revision };
  if (status === 401) return { kind: "signed-out", message: "Sign in again to save." };
  const message = body?.error || FAILED;
  if (status === 409 && body?.code === "conflict") return { kind: "conflict", message };
  if (status === 409 && body?.code === "locked") return { kind: "locked", message };
  if (status >= 400 && status < 500 && body?.error) return { kind: "refused", message };
  return { kind: "failed", message: FAILED };
}
