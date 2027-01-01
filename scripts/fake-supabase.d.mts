import type { PGlite } from "@electric-sql/pglite";

export const MIGRATIONS: string[];

export type FakeUser = { id: string; token: string; email: string };
export type FakeCall = { at: string; kind: "rpc" | "table" | "auth" | "unsupported"; name: string; ok: boolean; error?: string; user?: string };

export type FakeSupabase = {
  db: PGlite;
  url: string;
  dump(): ReturnType<PGlite["dumpDataDir"]>;
  restoreTokens(): Promise<void>;
  addUser(o: { name: string; platformRole?: string | null; approved?: boolean; isHost?: boolean }): Promise<FakeUser>;
  addToken(token: string, user: { id: string; email: string }): void;
  run(text: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
  recycles: number;
  stats: { recycles: number; refusals: number; served: number; inFlight: number };
  unsupported: string[];
  sessionCookie(user: { token: string }): { name: string; value: string };
  close(): Promise<void>;
};

export function startFakeSupabase(options: {
  port: number;
  root?: string;
  migrations?: string[];
  loadDataDir?: Blob | File;
  onCall?: (call: FakeCall) => void;
  /** Full-trip rehearsal only (scripts/test-players/practice.ts). */
  extensions?: Record<string, unknown>;
  setupSql?: string;
  userClaims?: boolean;
  tableWrites?: boolean;
  recycleAfterErrors?: number;
}): Promise<FakeSupabase>;
